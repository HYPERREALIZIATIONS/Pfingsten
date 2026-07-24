use crate::models::{VideoMetadata, PlaylistMetadata};
use crate::services::ytdlp;
use crate::DbPool;
use crate::services::toolchain::ToolchainManager;
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub async fn fetch_metadata(
    pool: State<'_, Arc<DbPool>>,
    toolchain: State<'_, Arc<ToolchainManager>>,
    url: String,
) -> Result<VideoMetadata, String> {
    let yt_dlp = toolchain.get_yt_dlp().await.map_err(|e| e.to_string())?;
    let output = ytdlp::fetch_json(&yt_dlp, &url)
        .await
        .map_err(|e| format!("Failed to fetch metadata: {}", e))?;
    parse_video_metadata(&output)
}

#[tauri::command]
pub async fn fetch_playlist_metadata(
    pool: State<'_, Arc<DbPool>>,
    toolchain: State<'_, Arc<ToolchainManager>>,
    url: String,
) -> Result<PlaylistMetadata, String> {
    let yt_dlp = toolchain.get_yt_dlp().await.map_err(|e| e.to_string())?;
    let output = ytdlp::fetch_json(&yt_dlp, &url)
        .await
        .map_err(|e| format!("Failed to fetch playlist metadata: {}", e))?;
    parse_playlist_metadata(&output)
}

fn parse_video_metadata(json: &serde_json::Value) -> Result<VideoMetadata, String> {
    let id = json.get("id").and_then(|v| v.as_str()).unwrap_or("unknown").to_string();
    let title = json.get("title").and_then(|v| v.as_str()).unwrap_or("Untitled").to_string();
    let description = json.get("description").and_then(|v| v.as_str()).map(|s| s.to_string());
    let duration = json.get("duration").and_then(|v| v.as_f64());
    let thumbnail = json.get("thumbnail").and_then(|v| v.as_str()).map(|s| s.to_string());
    let uploader = json.get("uploader").and_then(|v| v.as_str()).map(|s| s.to_string());
    let webpage_url = json.get("webpage_url").and_then(|v| v.as_str()).unwrap_or(&json["id"].to_string()).to_string();

    let formats = json
        .get("formats")
        .and_then(|v| v.as_array())
        .unwrap_or(&vec![])
        .iter()
        .map(|f| {
            let format_id = f.get("format_id").and_then(|v| v.as_str()).unwrap_or("").to_string();
            let ext = f.get("ext").and_then(|v| v.as_str()).unwrap_or("").to_string();
            let resolution = f.get("resolution").and_then(|v| v.as_str()).map(|s| s.to_string());
            let fps = f.get("fps").and_then(|v| v.as_f64());
            let filesize = f.get("filesize").and_then(|v| v.as_i64());
            let vcodec = f.get("vcodec").and_then(|v| v.as_str()).map(|s| s.to_string());
            let acodec = f.get("acodec").and_then(|v| v.as_str()).map(|s| s.to_string());
            let tbr = f.get("tbr").and_then(|v| v.as_f64());
            let abr = f.get("abr").and_then(|v| v.as_f64());
            let vbr = f.get("vbr").and_then(|v| v.as_f64());
            let is_audio_only = vcodec.as_deref() == Some("none") || (vcodec.is_none() && acodec.is_some() && acodec.as_deref() != Some("none"));
            let is_video_only = acodec.as_deref() == Some("none") || (acodec.is_none() && vcodec.is_some() && vcodec.as_deref() != Some("none"));
            crate::models::FormatInfo {
                format_id, ext, resolution, fps, filesize, vcodec, acodec, tbr, abr, vbr, is_audio_only, is_video_only,
            }
        })
        .collect();

    let subtitles = json
        .get("subtitles")
        .and_then(|v| v.as_object())
        .unwrap_or(&serde_json::Map::new())
        .iter()
        .flat_map(|(lang, subs)| {
            let subs_array = subs.as_array().map(|a| a.as_slice()).unwrap_or(&[]);
            subs_array.iter().filter_map(|s| {
                let ext = s.get("ext").and_then(|v| v.as_str()).unwrap_or("vtt").to_string();
                let url = s.get("url").and_then(|v| v.as_str()).unwrap_or("").to_string();
                if url.is_empty() { None } else {
                    Some(crate::models::SubtitleInfo { lang: lang.clone(), ext, url })
                }
            })
        })
        .collect();

    let chapters = json
        .get("chapters")
        .and_then(|v| v.as_array())
        .unwrap_or(&vec![])
        .iter()
        .map(|c| {
            let start_time = c.get("start_time").and_then(|v| v.as_f64()).unwrap_or(0.0);
            let end_time = c.get("end_time").and_then(|v| v.as_f64()).unwrap_or(0.0);
            let title = c.get("title").and_then(|v| v.as_str()).unwrap_or("").to_string();
            crate::models::ChapterInfo { start_time, end_time, title }
        })
        .collect();

    Ok(VideoMetadata {
        id,
        title,
        description,
        duration,
        thumbnail,
        uploader,
        formats,
        subtitles,
        chapters,
        webpage_url,
    })
}

fn parse_playlist_metadata(json: &serde_json::Value) -> Result<PlaylistMetadata, String> {
    let id = json.get("id").and_then(|v| v.as_str()).unwrap_or("unknown").to_string();
    let title = json.get("title").and_then(|v| v.as_str()).unwrap_or("Untitled Playlist").to_string();
    let uploader = json.get("uploader").and_then(|v| v.as_str()).map(|s| s.to_string());

    let entries = json
        .get("entries")
        .and_then(|v| v.as_array())
        .unwrap_or(&vec![])
        .iter()
        .filter_map(|entry| parse_video_metadata(entry).ok())
        .collect();

    Ok(PlaylistMetadata { id, title, entries, uploader })
}
