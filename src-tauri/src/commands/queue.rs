use crate::services::queue_manager::QueueManager;
use crate::DbPool;
use crate::models::download::{DownloadJob, HistoryEntry};
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub async fn get_queue(
    queue: State<'_, Arc<QueueManager>>,
) -> Result<Vec<DownloadJob>, String> {
    queue.get_active_jobs().await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_history(
    pool: State<'_, Arc<DbPool>>,
) -> Result<Vec<HistoryEntry>, String> {
    pool.query_all(
        "SELECT id, url, title, status, output_path, size, duration, created_at FROM history ORDER BY created_at DESC LIMIT 500",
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
