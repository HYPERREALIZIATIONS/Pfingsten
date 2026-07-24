use super::*;
use anyhow::{Context, Result};
use reqwest::Client;
use serde_json::Value;
use std::env;
use std::fs;
use std::path::PathBuf;
use std::process::Command;
use std::sync::Arc;
use crate::DbPool;

pub async fn summarize(
    request: crate::models::AiSummaryRequest,
    pool: Arc<DbPool>,
    toolchain: Arc<crate::services::toolchain::ToolchainManager>,
) -> Result<crate::models::AiSummaryResponse> {
    let transcript = if let Some(ref path) = request.transcript_path {
        fs::read_to_string(path)?
    } else {
        let video_path = extract_video_path(&request.video_id, &pool)?;
        let whisper = toolchain.get_whisper().await?;
        let transcript_path = run_whisper(&whisper, &video_path).await?;
        fs::read_to_string(&transcript_path)?
    };

    let client = Client::new();
    let prompt = format!(
        "Summarize the following video transcript in {} words or less. Return JSON with 'summary' and 'key_points' fields:\n\n{}",
        request.max_length.unwrap_or(200),
        transcript
    );

    let response = match request.provider.as_str() {
        "openai" => call_openai(&client, &prompt, request.model.as_deref(), &toolchain).await?,
        "anthropic" => call_anthropic(&client, &prompt, request.model.as_deref(), &toolchain).await?,
        "ollama" => call_ollama(&client, &prompt, request.model.as_deref(), &toolchain).await?,
        _ => anyhow::bail!("Unknown AI provider: {}", request.provider),
    };

    let summary = response
        .get("summary")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    let key_points = response
        .get("key_points")
        .and_then(|v| v.as_array())
        .map(|arr| arr.iter().filter_map(|v| v.as_str().map(|s| s.to_string())).collect())
        .unwrap_or_default();

    Ok(crate::models::AiSummaryResponse {
        summary,
        key_points,
        tokens_used: None,
    })
}

pub async fn parse_command(
    command: &str,
    _pool: Arc<DbPool>,
    toolchain: Arc<crate::services::toolchain::ToolchainManager>,
) -> Result<crate::models::NaturalLanguageCommand> {
    let client = Client::new();
    let prompt = format!(
        "Parse the following video editing command into structured JSON. \
        The JSON should have 'intent' (one of: trim, convert, resize, extract_audio, merge) and 'parameters' (object). \
        Command: {}\n\nReturn ONLY valid JSON.",
        command
    );

    let response = call_openai(&client, &prompt, Some("gpt-4o-mini"), &toolchain).await?;
    let intent = response.get("intent").and_then(|v| v.as_str()).unwrap_or("unknown").to_string();
    let parameters = response.get("parameters").cloned().unwrap_or(Value::Null);

    Ok(crate::models::NaturalLanguageCommand {
        raw: command.to_string(),
        intent,
        parameters,
        confidence: 0.85,
    })
}

async fn call_openai(
    client: &Client,
    prompt: &str,
    model: Option<&str>,
    _toolchain: &Arc<crate::services::toolchain::ToolchainManager>,
) -> Result<Value> {
    let api_key = env::var("OPENAI_API_KEY").or_else(|_| get_stored_api_key("openai"))?;
    let base_url = env::var("OPENAI_BASE_URL").unwrap_or_else(|_| "https://api.openai.com/v1".to_string());
    let model = model.unwrap_or("gpt-4o-mini");

    let body = serde_json::json!({
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "response_format": {"type": "json_object"}
    });

    let resp = client
        .post(format!("{}/chat/completions", base_url))
        .header("Authorization", format!("Bearer {}", api_key))
        .json(&body)
        .send()
        .await?;

    let json: Value = resp.json().await?;
    let content = json
        .get("choices")
        .and_then(|c| c.as_array())
        .and_then(|a| a.first())
        .and_then(|m| m.get("message"))
        .and_then(|m| m.get("content"))
        .and_then(|c| c.as_str())
        .unwrap_or("{}");

    Ok(serde_json::from_str(content)?)
}

async fn call_anthropic(
    client: &Client,
    prompt: &str,
    model: Option<&str>,
    _toolchain: &Arc<crate::services::toolchain::ToolchainManager>,
) -> Result<Value> {
    let api_key = get_stored_api_key("anthropic")?;
    let model = model.unwrap_or("claude-3-5-haiku-20241022");

    let body = serde_json::json!({
        "model": model,
        "max_tokens": 1024,
        "messages": [{"role": "user", "content": prompt}]
    });

    let resp = client
        .post("https://api.anthropic.com/v1/messages")
        .header("x-api-key", api_key)
        .header("anthropic-version", "2023-06-01")
        .json(&body)
        .send()
        .await?;

    let json: Value = resp.json().await?;
    let content = json
        .get("content")
        .and_then(|c| c.as_array())
        .and_then(|a| a.first())
        .and_then(|m| m.get("text"))
        .and_then(|t| t.as_str())
        .unwrap_or("{}");

    Ok(serde_json::from_str(content)?)
}

async fn call_ollama(
    client: &Client,
    prompt: &str,
    model: Option<&str>,
    toolchain: &Arc<crate::services::toolchain::ToolchainManager>,
) -> Result<Value> {
    let base_url = env::var("OLLAMA_BASE_URL").unwrap_or_else(|_| "http://localhost:11434".to_string());
    let model = model.unwrap_or("llama3.2");

    let body = serde_json::json!({
        "model": model,
        "prompt": prompt,
        "stream": false,
        "format": "json"
    });

    let resp = client
        .post(format!("{}/api/generate", base_url))
        .json(&body)
        .send()
        .await?;

    let json: Value = resp.json().await?;
    let content = json.get("response").and_then(|r| r.as_str()).unwrap_or("{}");
    Ok(serde_json::from_str(content)?)
}

fn get_stored_api_key(provider: &str) -> Result<String> {
    let key = env::var(format!("{}_API_KEY", provider.to_uppercase()));
    match key {
        Ok(k) => Ok(k),
        Err(_) => {
            let config_dir = dirs::config_dir().unwrap_or_default();
            let config_path = config_dir.join("pfingsten").join("secrets.json");
            if config_path.exists() {
                let content = fs::read_to_string(config_path)?;
                let json: Value = serde_json::from_str(&content)?;
                json.get(provider).and_then(|v| v.as_str()).map(|s| s.to_string()).ok_or_else(|| anyhow::anyhow!("No API key for {}", provider))
            } else {
                anyhow::bail!("No API key configured for {}", provider)
            }
        }
    }
}

async fn run_whisper(whisper: &PathBuf, input: &str) -> Result<PathBuf> {
    let output_path = input.to_string() + ".txt";
    let mut cmd = Command::new(whisper);
    cmd.arg(input)
        .arg("--output-txt")
        .arg("--output-dir")
        .arg(env::temp_dir())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null());

    let status = cmd.status()?;
    if !status.success() {
        anyhow::bail!("Whisper failed");
    }
    Ok(PathBuf::from(output_path))
}

fn extract_video_path(video_id: &str, pool: &Arc<DbPool>) -> Result<String> {
    let entry: Option<crate::models::download::HistoryEntry> = pool.query_one(
        "SELECT id, url, title, status, output_path, size, duration, created_at FROM history WHERE id = ?1",
        (video_id,),
        |row| {
            Ok(crate::models::download::HistoryEntry {
                id: row.get(0)?,
                url: row.get(1)?,
                title: row.get(2)?,
                status: row.get(3)?,
                output_path: row.get(4)?,
                size: row.get(5)?,
                duration: row.get(6)?,
                created_at: row.get(7)?,
            })
        },
    )?;

    entry.and_then(|e| e.output_path).ok_or_else(|| anyhow::anyhow!("Video not found in history"))
}
