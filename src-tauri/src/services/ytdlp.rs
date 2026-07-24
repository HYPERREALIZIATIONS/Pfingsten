use super::*;
use anyhow::{Context, Result};
use std::path::PathBuf;
use std::process::Stdio;
use tokio::process::Command;
use tokio_util::codec::{BytesCodec, FramedRead};

pub async fn fetch_json(yt_dlp: &PathBuf, url: &str) -> Result<serde_json::Value> {
    let output = Command::new(yt_dlp)
        .args(["-J", "--no-download", "--no-warnings", url])
        .output()
        .await
        .context("Failed to spawn yt-dlp")?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        anyhow::bail!("yt-dlp failed: {}", stderr);
    }

    let stdout = String::from_utf8(output.stdout).context("yt-dlp output not valid UTF-8")?;
    let json: serde_json::Value = serde_json::from_str(&stdout).context("Failed to parse yt-dlp JSON")?;
    Ok(json)
}

pub async fn build_download_command(
    yt_dlp: &PathBuf,
    url: &str,
    output_template: &str,
    format_id: Option<&str>,
    quality: Option<&str>,
    audio_only: bool,
    subtitles: bool,
    subtitle_langs: Option<&str>,
    cookies: Option<&PathBuf>,
) -> Result<Command> {
    let mut cmd = Command::new(yt_dlp);
    cmd.arg(url)
        .arg("-o").arg(output_template)
        .arg("--no-warnings")
        .arg("--newline")
        .arg("--progress")
        .arg("--print").arg("%(progress)s")
        .arg("--print").arg("%(speed)s")
        .arg("--print").arg("%(eta)s")
        .arg("--print").arg("%(total_bytes)s")
        .arg("--print").arg("%(downloaded_bytes)s");

    if let Some(fmt) = format_id {
        cmd.arg("-f").arg(fmt);
    } else if let Some(q) = quality {
        cmd.arg("-f").arg(q);
    }

    if audio_only {
        cmd.arg("-x").arg("--audio-format").arg("mp3").arg("--audio-quality").arg("0");
    }

    if subtitles {
        cmd.arg("--write-subs").arg("--sub-lang").arg(subtitle_langs.unwrap_or("en"));
    }

    if let Some(cookies) = cookies {
        cmd.arg("--cookies").arg(cookies);
    }

    cmd.stdout(Stdio::piped()).stderr(Stdio::piped());
    Ok(cmd)
}

pub async fn stream_progress(
    mut child: tokio::process::Child,
) -> Result<tokio::process::Child> {
    Ok(child)
}
