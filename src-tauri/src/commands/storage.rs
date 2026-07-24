use crate::DbPool;
use crate::models::download::HistoryEntry;
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub async fn get_library(
    pool: State<'_, Arc<DbPool>>,
) -> Result<Vec<HistoryEntry>, String> {
    pool.query_all(
        "SELECT id, url, title, status, output_path, size, duration, created_at FROM history ORDER BY created_at DESC",
        (),
        |row| {
            Ok(HistoryEntry {
                id: row.get(0)?,
                url: row.get(1)?,
                title: row.get(2)?,
                status: row.get(3)?,
                output_path: row.get(4)?,
                size: row.get(5)?,
                duration: row.get(6)?,
                created_at: row.get(7)?,
            })
        },
    )
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn open_containing_folder(
    path: String,
) -> Result<(), String> {
    open::that(path).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn delete_download(
    id: String,
    pool: State<'_, Arc<DbPool>>,
) -> Result<(), String> {
    let entry: Option<HistoryEntry> = pool.query_one(
        "SELECT id, url, title, status, output_path, size, duration, created_at FROM history WHERE id = ?1",
        (&id,),
        |row| {
            Ok(HistoryEntry {
                id: row.get(0)?,
                url: row.get(1)?,
                title: row.get(2)?,
                status: row.get(3)?,
                output_path: row.get(4)?,
                size: row.get(5)?,
                duration: row.get(6)?,
                created_at: row.get(7)?,
            })
        },
    ).map_err(|e| e.to_string())?;

    if let Some(entry) = entry {
        if let Some(ref path) = entry.output_path {
            let _ = std::fs::remove_file(path);
        }
    }

    pool.execute("DELETE FROM history WHERE id = ?1", (&id,))
        .map_err(|e| e.to_string())?;
    pool.execute("DELETE FROM downloads WHERE id = ?1", (&id,))
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn rename_download(
    id: String,
    new_name: String,
    pool: State<'_, Arc<DbPool>>,
) -> Result<(), String> {
    let entry: Option<HistoryEntry> = pool.query_one(
        "SELECT id, url, title, status, output_path, size, duration, created_at FROM history WHERE id = ?1",
        (&id,),
        |row| {
            Ok(HistoryEntry {
                id: row.get(0)?,
                url: row.get(1)?,
                title: row.get(2)?,
                status: row.get(3)?,
                output_path: row.get(4)?,
                size: row.get(5)?,
                duration: row.get(6)?,
                created_at: row.get(7)?,
            })
        },
    ).map_err(|e| e.to_string())?;

    if let Some(entry) = entry {
        if let Some(old_path) = entry.output_path {
            let old = std::path::Path::new(&old_path);
            let new_path = old.parent().unwrap_or(std::path::Path::new(".")).join(&new_name);
            if let Err(e) = std::fs::rename(old, &new_path) {
                return Err(format!("Failed to rename file: {}", e));
            }
            pool.execute("UPDATE history SET output_path = ?1 WHERE id = ?2", (&new_path.to_string_lossy(), &id))
                .map_err(|e| e.to_string())?;
        }
    }

    Ok(())
}
