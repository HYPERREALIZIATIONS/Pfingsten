use super::*;
use anyhow::{Context, Result};
use std::path::PathBuf;
use std::process::Stdio;
use tokio::process::Command;

pub async fn trim(
    ffmpeg: &PathBuf,
    input: &str,
    output: &str,
    start: &str,
    end: &str,
    copy_codec: bool,
) -> Result<()> {
    let mut cmd = Command::new(ffmpeg);
    cmd.arg("-ss").arg(start)
        .arg("-i").arg(input)
        .arg("-to").arg(end)
        .arg("-y");

    if copy_codec {
        cmd.arg("-c").arg("copy");
    } else {
        cmd.arg("-c:v").arg("libx264")
            .arg("-c:a").arg("aac");
    }

    cmd.arg(output)
        .stdout(Stdio::null())
        .stderr(Stdio::piped());

    let output = cmd.output().await.context("Failed to run ffmpeg trim")?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        anyhow::bail!("ffmpeg trim failed: {}", stderr);
    }
    Ok(())
}

pub async fn extract_audio(
    ffmpeg: &PathBuf,
    input: &str,
    output: &str,
    format: &str,
    bitrate: Option<&str>,
) -> Result<()> {
    let mut cmd = Command::new(ffmpeg);
    cmd.arg("-i").arg(input)
        .arg("-vn")
        .arg("-y");

    match format {
        "mp3" => {
            cmd.arg("-acodec").arg("libmp3lame");
            if let Some(bitrate) = bitrate {
                cmd.arg("-b:a").arg(bitrate);
            } else {
                cmd.arg("-q:a").arg("0");
            }
        }
        "m4a" => {
            cmd.arg("-c:a").arg("aac");
            if let Some(bitrate) = bitrate {
                cmd.arg("-b:a").arg(bitrate);
            }
        }
        "opus" => {
            cmd.arg("-c:a").arg("libopus");
            if let Some(bitrate) = bitrate {
                cmd.arg("-b:a").arg(bitrate);
            }
        }
        "flac" => {
            cmd.arg("-c:a").arg("flac");
        }
        _ => {
            cmd.arg("-acodec").arg("copy");
        }
    }

    cmd.arg(output)
        .stdout(Stdio::null())
        .stderr(Stdio::piped());

    let output = cmd.output().await.context("Failed to run ffmpeg audio extract")?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        anyhow::bail!("ffmpeg audio extract failed: {}", stderr);
    }
    Ok(())
}

pub async fn convert(
    ffmpeg: &PathBuf,
    input: &str,
    output: &str,
    _format: &str,
    video_codec: Option<&str>,
    audio_codec: Option<&str>,
    quality: Option<&str>,
) -> Result<()> {
    let mut cmd = Command::new(ffmpeg);
    cmd.arg("-i").arg(input).arg("-y");

    if let Some(vc) = video_codec {
        cmd.arg("-c:v").arg(vc);
    } else {
        cmd.arg("-c:v").arg("copy");
    }

    if let Some(ac) = audio_codec {
        cmd.arg("-c:a").arg(ac);
    } else {
        cmd.arg("-c:a").arg("copy");
    }

    if let Some(q) = quality {
        cmd.arg("-crf").arg(q);
    }

    cmd.arg(output)
        .stdout(Stdio::null())
        .stderr(Stdio::piped());

    let output = cmd.output().await.context("Failed to run ffmpeg convert")?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        anyhow::bail!("ffmpeg convert failed: {}", stderr);
    }
    Ok(())
}

pub async fn embed_thumbnail(
    ffmpeg: &PathBuf,
    video: &str,
    thumbnail: &str,
) -> Result<()> {
    let mut cmd = Command::new(ffmpeg);
    cmd.arg("-i").arg(video)
        .arg("-i").arg(thumbnail)
        .arg("-map").arg("0")
        .arg("-map").arg("1")
        .arg("-c").arg("copy")
        .arg("-disposition:v:1").arg("attached_pic")
        .arg("-y")
        .arg(video)
        .stdout(Stdio::null())
        .stderr(Stdio::piped());

    let output = cmd.output().await.context("Failed to run ffmpeg embed thumbnail")?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        anyhow::bail!("ffmpeg embed thumbnail failed: {}", stderr);
    }
    Ok(())
}
