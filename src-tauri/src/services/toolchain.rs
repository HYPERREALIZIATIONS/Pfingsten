use super::*;
use anyhow::{Context, Result};
use reqwest::Client;
use serde_json::Value;
use std::path::PathBuf;
use tokio::fs;
use tokio::process::Command;
use zip::ZipArchive;
use tar::Archive;

#[derive(Debug, Clone)]
pub struct ToolchainManager {
    app_data_dir: PathBuf,
    toolchain_dir: PathBuf,
    portable: bool,
}

impl ToolchainManager {
    pub fn new(app_data_dir: PathBuf, portable: bool) -> Self {
        let toolchain_dir = if portable {
            app_data_dir.join("..").join("tools")
        } else {
            app_data_dir.join("tools")
        };
        std::fs::create_dir_all(&toolchain_dir).ok();
        Self { app_data_dir, toolchain_dir, portable }
    }

    pub async fn get_yt_dlp(&self) -> Result<PathBuf> {
        self.ensure_tool("yt-dlp", "yt-dlp", "yt-dlp").await
    }

    pub async fn get_ffmpeg(&self) -> Result<PathBuf> {
        self.ensure_tool("ffmpeg", "ffmpeg", "ffmpeg").await
    }

    pub async fn get_ffprobe(&self) -> Result<PathBuf> {
        self.ensure_tool("ffprobe", "ffmpeg", "ffprobe").await
    }

    pub async fn get_whisper(&self) -> Result<PathBuf> {
        self.ensure_tool("whisper", "whisper", "whisper").await
    }

    async fn ensure_tool(&self, name: &str, repo: &str, binary: &str) -> Result<PathBuf> {
        let tool_dir = self.toolchain_dir.join(name);
        std::fs::create_dir_all(&tool_dir).ok();

        let binary_path = tool_dir.join(binary);
        if binary_path.exists() {
            return Ok(binary_path);
        }

        let version_file = tool_dir.join("version.txt");
        let current_version = fs::read_to_string(&version_file).await.ok();

        let latest = self.fetch_latest_version(repo).await?;
        if current_version.as_deref() == Some(&latest) && binary_path.exists() {
            return Ok(binary_path);
        }

        self.download_tool(repo, &latest, &tool_dir, &binary_path).await?;
        fs::write(version_file, latest).await?;
        Ok(binary_path)
    }

    async fn fetch_latest_version(&self, repo: &str) -> Result<String> {
        let url = format!("https://api.github.com/repos/yt-dlp/{}", repo);
        let client = Client::new();
        let resp = client.get(&url).send().await?;
        let json: Value = resp.json().await?;
        let tag = json.get("tag_name").and_then(|v| v.as_str()).unwrap_or("latest");
        Ok(tag.trim_start_matches('v').to_string())
    }

    async fn download_tool(
        &self,
        repo: &str,
        version: &str,
        dest_dir: &PathBuf,
        binary_path: &PathBuf,
    ) -> Result<()> {
        let target = if cfg!(target_os = "windows") {
            format!("{}-win64.zip", repo)
        } else if cfg!(target_os = "macos") {
            if cfg!(target_arch = "aarch64") {
                format!("{}-macos_arm64.zip", repo)
            } else {
                format!("{}-macos.zip", repo)
            }
        } else {
            format!("{}.tar.gz", repo)
        };

        let url = format!(
            "https://github.com/yt-dlp/{}_tools/releases/download/{}/{}",
            repo, version, target
        );

        let client = Client::new();
        let resp = client.get(&url).send().await?;
        let bytes = resp.bytes().await?;

        if target.ends_with(".zip") {
            let cursor = std::io::Cursor::new(bytes);
            let mut archive = ZipArchive::new(cursor)?;
            for i in 0..archive.len() {
                let mut file = archive.by_index(i)?;
                let outpath = dest_dir.join(file.mangled_name());
                if file.name().ends_with('/') {
                    fs::create_dir_all(&outpath).await?;
                } else {
                    if let Some(p) = outpath.parent() {
                        fs::create_dir_all(p).await?;
                    }
                    let mut out = fs::File::create(&outpath).await?;
                    tokio::io::copy(&mut file, &mut out).await?;
                }
            }
        } else {
            let cursor = std::io::Cursor::new(bytes);
            let mut archive = Archive::new(cursor);
            archive.unpack(dest_dir).await?;
        }

        if cfg!(target_os = "windows") {
            let _ = fs::rename(dest_dir.join(format!("{}.exe", repo)), binary_path).await;
        }

        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let mut perms = fs::metadata(binary_path).await?.permissions();
            perms.set_mode(0o755);
            fs::set_permissions(binary_path, perms).await?;
        }

        Ok(())
    }
}
