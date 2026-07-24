use anyhow::Result;
use rusqlite::{Connection, OptionalExtension, Params};
use std::sync::Mutex;
use tauri::State;

#[derive(Debug)]
pub struct DbPool {
    pub conn: Mutex<Connection>,
}

impl DbPool {
    pub fn new(path: &std::path::Path) -> Result<Self> {
        let conn = Connection::open(path)?;
        let pool = Self {
            conn: Mutex::new(conn),
        };
        pool.migrate()?;
        Ok(pool)
    }

    fn migrate(&self) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute_batch(
            r#"
            CREATE TABLE IF NOT EXISTS downloads (
                id TEXT PRIMARY KEY,
                url TEXT NOT NULL,
                title TEXT,
                status TEXT NOT NULL DEFAULT 'queued',
                progress REAL DEFAULT 0.0,
                speed TEXT,
                eta TEXT,
                size_total TEXT,
                size_downloaded TEXT,
                output_path TEXT,
                format_id TEXT,
                quality TEXT,
                audio_only INTEGER DEFAULT 0,
                thumbnail_path TEXT,
                subtitles_path TEXT,
                error TEXT,
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
            CREATE TABLE IF NOT EXISTS history (
                id TEXT PRIMARY KEY,
                url TEXT NOT NULL,
                title TEXT,
                status TEXT NOT NULL,
                output_path TEXT,
                size TEXT,
                duration TEXT,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS presets (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                quality TEXT,
                format TEXT,
                audio_only INTEGER DEFAULT 0,
                subtitle_langs TEXT,
                embed_thumbnail INTEGER DEFAULT 1,
                post_process_args TEXT,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
            CREATE INDEX IF NOT EXISTS idx_downloads_status ON downloads(status);
            CREATE INDEX IF NOT EXISTS idx_history_created ON history(created_at);
            "#,
        )?;
        Ok(())
    }

    pub fn query_one<T, P, F>(&self, sql: &str, params: P, f: F) -> Result<Option<T>>
    where
        P: Params,
        F: FnOnce(&rusqlite::Row) -> rusqlite::Result<T>,
    {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(sql)?;
        Ok(stmt.query_row(params, f).optional()?)
    }

    pub fn query_all<T, P, F>(&self, sql: &str, params: P, f: F) -> Result<Vec<T>>
    where
        P: Params,
        F: FnOnce(&rusqlite::Row) -> rusqlite::Result<T>,
    {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(sql)?;
        let iter = stmt.query_map(params, f)?;
        Ok(iter.collect::<rusqlite::Result<Vec<_>>>()?)
    }

    pub fn execute(&self, sql: &str, params: impl rusqlite::Params) -> Result<usize> {
        let conn = self.conn.lock().unwrap();
        Ok(conn.execute(sql, params)?)
    }
}
