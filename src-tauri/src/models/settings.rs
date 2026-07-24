use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
    pub output_dir: Option<String>,
    pub default_quality: String,
    pub default_format: String,
    pub concurrent_downloads: u32,
    pub speed_limit: Option<String>,
    pub theme: String,
    pub language: String,
    pub proxy: Option<String>,
    pub cookies_path: Option<String>,
    pub embed_thumbnail: bool,
    pub auto_convert_subtitles: bool,
    pub auto_start: bool,
    pub minimize_to_tray: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolchainInfo {
    pub yt_dlp_version: Option<String>,
    pub ffmpeg_version: Option<String>,
    pub whisper_version: Option<String>,
    pub toolchain_dir: PathBuf,
    pub source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AiProviderConfig {
    pub provider: String,
    pub api_key: Option<String>,
    pub base_url: Option<String>,
    pub model: Option<String>,
    pub local_model_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TrimRequest {
    pub input_path: String,
    pub output_path: String,
    pub start_time: String,
    pub end_time: String,
    pub copy_codec: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AudioExtractRequest {
    pub input_path: String,
    pub output_path: String,
    pub format: String,
    pub bitrate: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConvertRequest {
    pub input_path: String,
    pub output_path: String,
    pub format: String,
    pub video_codec: Option<String>,
    pub audio_codec: Option<String>,
    pub quality: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AiSummaryRequest {
    pub video_id: String,
    pub transcript_path: Option<String>,
    pub provider: String,
    pub model: Option<String>,
    pub max_length: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AiSummaryResponse {
    pub summary: String,
    pub key_points: Vec<String>,
    pub tokens_used: Option<u64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NaturalLanguageCommand {
    pub raw: String,
    pub intent: String,
    pub parameters: serde_json::Value,
    pub confidence: f64,
}
