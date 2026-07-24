use crate::services::queue_manager::{DownloadRequest, QueueManager};
use crate::DbPool;
use crate::services::toolchain::ToolchainManager;
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub async fn start_download(
    request: DownloadRequest,
    queue: State<'_, Arc<QueueManager>>,
    pool: State<'_, Arc<DbPool>>,
    toolchain: State<'_, Arc<ToolchainManager>>,
) -> Result<String, String> {
    queue.add_job(request, pool.inner().clone(), toolchain.inner().clone()).await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn pause_download(
    job_id: String,
    queue: State<'_, Arc<QueueManager>>,
) -> Result<(), String> {
    queue.pause_job(&job_id).await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn resume_download(
    job_id: String,
    queue: State<'_, Arc<QueueManager>>,
) -> Result<(), String> {
    queue.resume_job(&job_id).await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn cancel_download(
    job_id: String,
    queue: State<'_, Arc<QueueManager>>,
) -> Result<(), String> {
    queue.cancel_job(&job_id).await.map_err(|e| e.to_string())
}
