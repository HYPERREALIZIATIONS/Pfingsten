use anyhow::Result;
use rusqlite::{Connection, OptionalExtension, Params};
use std::sync::{Arc, Mutex};
use tauri::State;

#[derive(Debug, Clone)]
pub struct DbPool {
    pub conn: Arc<Mutex<Connection>>,
}

impl DbPool {
    pub fn new(path: &std::path::Path) -> Result<Self> {
        let conn = Connection::open(path)?;
        let pool = Self {
            conn: Arc::new(Mutex::new(conn)),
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

    pub fn query_one<T, P, F>(&self, sql: &str, params: P, mut f: F) -> Result<Option<T>>
    where
        P: Params,
        F: FnMut(&rusqlite::Row) -> rusqlite::Result<T>,
    {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(sql)?;
        let mut rows = stmt.query(params)?;
        if let Some(row) = rows.next()? {
            Ok(Some(f(row)?))
        } else {
            Ok(None)
        }
    }

    pub fn query_all<T, P, F>(&self, sql: &str, params: P, mut f: F) -> Result<Vec<T>>
    where
        P: Params,
        F: FnMut(&rusqlite::Row) -> rusqlite::Result<T>,
    {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(sql)?;
        let mut rows = stmt.query(params)?;
        let mut results = Vec::new();
        while let Some(row) = rows.next()? {
            results.push(f(row)?);
        }
        Ok(results)
    }

    pub fn execute(&self, sql: &str, params: impl rusqlite::Params) -> Result<usize> {
        let conn = self.conn.lock().unwrap();
        Ok(conn.execute(sql, params)?)
    }
}
