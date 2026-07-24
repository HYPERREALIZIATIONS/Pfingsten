use super::*;
use crate::services::queue_manager::{DownloadRequest, QueueManager};
use crate::services::toolchain;
use tauri::State;

pub async fn start_download(
    request: DownloadRequest,
    queue: State<'_, Arc<QueueManager>>,
    pool: State<'_, DbPool>,
    toolchain: State<'_, Arc<toolchain::ToolchainManager>>,
) -> Result<String, String> {
    queue.add_job(request, pool, toolchain).await.map_err(|e| e.to_string())
}

pub async fn pause_download(
    job_id: String,
    queue: State<'_, Arc<QueueManager>>,
) -> Result<(), String> {
    queue.pause_job(&job_id).await.map_err(|e| e.to_string())
}

pub async fn resume_download(
    job_id: String,
    queue: State<'_, Arc<QueueManager>>,
) -> Result<(), String> {
    queue.resume_job(&job_id).await.map_err(|e| e.to_string())
}

pub async fn cancel_download(
    job_id: String,
    queue: State<'_, Arc<QueueManager>>,
) -> Result<(), String> {
    queue.cancel_job(&job_id).await.map_err(|e| e.to_string())
}
