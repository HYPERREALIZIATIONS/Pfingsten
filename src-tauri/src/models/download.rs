use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct DownloadJob {
    pub id: String,
    pub url: String,
    pub title: Option<String>,
    pub status: String,
    pub progress: f64,
    pub speed: Option<String>,
    pub eta: Option<String>,
    pub size_total: Option<String>,
    pub size_downloaded: Option<String>,
    pub output_path: Option<String>,
    pub format_id: Option<String>,
    pub quality: Option<String>,
    pub audio_only: bool,
    pub thumbnail_path: Option<String>,
    pub subtitles_path: Option<String>,
    pub error: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct HistoryEntry {
    pub id: String,
    pub url: String,
    pub title: Option<String>,
    pub status: String,
    pub output_path: Option<String>,
    pub size: Option<String>,
    pub duration: Option<String>,
    pub created_at: String,
}
