use super::*;
use crate::services::ai;
use crate::services::toolchain;
use tauri::State;

pub async fn summarize_video(
    request: AiSummaryRequest,
    pool: State<'_, DbPool>,
    toolchain: State<'_, Arc<toolchain::ToolchainManager>>,
) -> Result<AiSummaryResponse, String> {
    ai::summarize(request, pool, toolchain).await.map_err(|e| e.to_string())
}

pub async fn parse_natural_language_command(
    command: String,
    pool: State<'_, DbPool>,
    toolchain: State<'_, Arc<toolchain::ToolchainManager>>,
) -> Result<NaturalLanguageCommand, String> {
    ai::parse_command(&command, pool, toolchain).await.map_err(|e| e.to_string())
}
