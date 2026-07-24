use crate::services::ffmpeg;
use crate::models::settings::{TrimRequest, AudioExtractRequest, ConvertRequest};
use crate::DbPool;
use crate::services::toolchain::ToolchainManager;
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub async fn trim_clip(
    request: TrimRequest,
    _pool: State<'_, Arc<DbPool>>,
    toolchain: State<'_, Arc<ToolchainManager>>,
) -> Result<String, String> {
    let ffmpeg = toolchain.get_ffmpeg().await.map_err(|e| e.to_string())?;
    ffmpeg::trim(&ffmpeg, &request.input_path, &request.output_path, &request.start_time, &request.end_time, request.copy_codec)
        .await
        .map(|_| request.output_path)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn extract_audio(
    request: AudioExtractRequest,
    _pool: State<'_, Arc<DbPool>>,
    toolchain: State<'_, Arc<ToolchainManager>>,
) -> Result<String, String> {
    let ffmpeg = toolchain.get_ffmpeg().await.map_err(|e| e.to_string())?;
    ffmpeg::extract_audio(&ffmpeg, &request.input_path, &request.output_path, &request.format, request.bitrate.as_deref())
        .await
        .map(|_| request.output_path)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn convert_format(
    request: ConvertRequest,
    _pool: State<'_, Arc<DbPool>>,
    toolchain: State<'_, Arc<ToolchainManager>>,
) -> Result<String, String> {
    let ffmpeg = toolchain.get_ffmpeg().await.map_err(|e| e.to_string())?;
    ffmpeg::convert(&ffmpeg, &request.input_path, &request.output_path, &request.format, request.video_codec.as_deref(), request.audio_codec.as_deref(), request.quality.as_deref())
        .await
        .map(|_| request.output_path)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn embed_thumbnail(
    video_path: String,
    thumbnail_path: String,
    _pool: State<'_, Arc<DbPool>>,
    toolchain: State<'_, Arc<ToolchainManager>>,
) -> Result<(), String> {
    let ffmpeg = toolchain.get_ffmpeg().await.map_err(|e| e.to_string())?;
    ffmpeg::embed_thumbnail(&ffmpeg, &video_path, &thumbnail_path)
        .await
        .map_err(|e| e.to_string())
}
