use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct FormatInfo {
    pub format_id: String,
    pub ext: String,
    pub resolution: Option<String>,
    pub fps: Option<f64>,
    pub filesize: Option<i64>,
    pub vcodec: Option<String>,
    pub acodec: Option<String>,
    pub tbr: Option<f64>,
    pub abr: Option<f64>,
    pub vbr: Option<f64>,
    pub is_audio_only: bool,
    pub is_video_only: bool,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct SubtitleInfo {
    pub lang: String,
    pub ext: String,
    pub url: String,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct ChapterInfo {
    pub start_time: f64,
    pub end_time: f64,
    pub title: String,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct VideoMetadata {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub duration: Option<f64>,
    pub thumbnail: Option<String>,
    pub uploader: Option<String>,
    pub formats: Vec<FormatInfo>,
    pub subtitles: Vec<SubtitleInfo>,
    pub chapters: Vec<ChapterInfo>,
    pub webpage_url: String,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct PlaylistMetadata {
    pub id: String,
    pub title: String,
    pub entries: Vec<VideoMetadata>,
    pub uploader: Option<String>,
}
