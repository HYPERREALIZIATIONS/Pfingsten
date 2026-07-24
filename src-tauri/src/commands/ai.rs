use crate::services::ai;
use crate::models::settings::{AiSummaryRequest, AiSummaryResponse, NaturalLanguageCommand};
use crate::DbPool;
use crate::services::toolchain::ToolchainManager;
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub async fn summarize_video(
    request: AiSummaryRequest,
    pool: State<'_, Arc<DbPool>>,
    toolchain: State<'_, Arc<ToolchainManager>>,
) -> Result<AiSummaryResponse, String> {
    ai::summarize(request, pool.inner().clone(), toolchain.inner().clone()).await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn parse_natural_language_command(
    command: String,
    pool: State<'_, Arc<DbPool>>,
    toolchain: State<'_, Arc<ToolchainManager>>,
) -> Result<NaturalLanguageCommand, String> {
    ai::parse_command(&command, pool.inner().clone(), toolchain.inner().clone()).await.map_err(|e| e.to_string())
}
