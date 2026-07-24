use super::*;
use crate::services::ffmpeg;
use crate::services::toolchain;
use tauri::State;

pub async fn trim_clip(
    request: TrimRequest,
    pool: State<'_, DbPool>,
    toolchain: State<'_, Arc<toolchain::ToolchainManager>>,
) -> Result<String, String> {
    let ffmpeg = toolchain.get_ffmpeg().await.map_err(|e| e.to_string())?;
    ffmpeg::trim(&ffmpeg, &request.input_path, &request.output_path, &request.start_time, &request.end_time, request.copy_codec)
        .await
        .map(|_| request.output_path)
        .map_err(|e| e.to_string())
}

pub async fn extract_audio(
    request: AudioExtractRequest,
    pool: State<'_, DbPool>,
    toolchain: State<'_, Arc<toolchain::ToolchainManager>>,
) -> Result<String, String> {
    let ffmpeg = toolchain.get_ffmpeg().await.map_err(|e| e.to_string())?;
    ffmpeg::extract_audio(&ffmpeg, &request.input_path, &request.output_path, &request.format, request.bitrate.as_deref())
        .await
        .map(|_| request.output_path)
        .map_err(|e| e.to_string())
}

pub async fn convert_format(
    request: ConvertRequest,
    pool: State<'_, DbPool>,
    toolchain: State<'_, Arc<toolchain::ToolchainManager>>,
) -> Result<String, String> {
    let ffmpeg = toolchain.get_ffmpeg().await.map_err(|e| e.to_string())?;
    ffmpeg::convert(&ffmpeg, &request.input_path, &request.output_path, &request.format, request.video_codec.as_deref(), request.audio_codec.as_deref(), request.quality.as_deref())
        .await
        .map(|_| request.output_path)
        .map_err(|e| e.to_string())
}

pub async fn embed_thumbnail(
    video_path: String,
    thumbnail_path: String,
    pool: State<'_, DbPool>,
    toolchain: State<'_, Arc<toolchain::ToolchainManager>>,
) -> Result<(), String> {
    let ffmpeg = toolchain.get_ffmpeg().await.map_err(|e| e.to_string())?;
    ffmpeg::embed_thumbnail(&ffmpeg, &video_path, &thumbnail_path)
        .await
        .map_err(|e| e.to_string())
}
