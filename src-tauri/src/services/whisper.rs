use super::*;
use anyhow::{Context, Result};
use std::process::Stdio;

pub async fn transcribe(whisper: &std::path::PathBuf, audio_path: &str) -> Result<String> {
    let mut cmd = tokio::process::Command::new(whisper);
    cmd.arg(audio_path)
        .arg("--output-txt")
        .arg("--output-dir")
        .arg(std::env::temp_dir())
        .stdout(Stdio::null())
        .stderr(Stdio::piped());

    let output = cmd.output().await.context("Failed to run whisper")?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        anyhow::bail!("Whisper failed: {}", stderr);
    }

    let txt_path = std::path::Path::new(audio_path).with_extension("txt");
    if txt_path.exists() {
        std::fs::read_to_string(&txt_path).map_err(|e| e.into())
    } else {
        anyhow::bail!("Whisper did not produce transcript")
    }
}
