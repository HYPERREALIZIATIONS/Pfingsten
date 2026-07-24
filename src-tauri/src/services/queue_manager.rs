use super::*;
use crate::models::download::{DownloadJob, HistoryEntry};
use crate::DbPool;
use crate::services::toolchain::ToolchainManager;
use anyhow::{Context, Result};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;
use tauri::{async_runtime::spawn, AppHandle, Emitter, Manager};
use tokio::io::AsyncBufReadExt;

#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub enum JobStatus {
    Queued,
    Downloading,
    Processing,
    Paused,
    Cancelled,
    Completed,
    Failed,
}

impl JobStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            JobStatus::Queued => "queued",
            JobStatus::Downloading => "downloading",
            JobStatus::Processing => "processing",
            JobStatus::Paused => "paused",
            JobStatus::Cancelled => "cancelled",
            JobStatus::Completed => "completed",
            JobStatus::Failed => "failed",
        }
    }
}

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct DownloadRequest {
    pub id: String,
    pub url: String,
    pub output_template: String,
    pub format_id: Option<String>,
    pub quality: Option<String>,
    pub audio_only: bool,
    pub subtitles: bool,
    pub subtitle_langs: Option<String>,
    pub cookies: Option<PathBuf>,
}

pub struct QueueManager {
    app: AppHandle,
    jobs: Arc<tokio::sync::Mutex<HashMap<String, DownloadJob>>>,
    concurrency: Arc<tokio::sync::Mutex<u32>>,
    active: Arc<tokio::sync::Mutex<u32>>,
}

impl QueueManager {
    pub fn new(app: AppHandle, _pool: Arc<DbPool>) -> Self {
        Self {
            app,
            jobs: Arc::new(tokio::sync::Mutex::new(HashMap::new())),
            concurrency: Arc::new(tokio::sync::Mutex::new(2)),
            active: Arc::new(tokio::sync::Mutex::new(0)),
        }
    }

    pub async fn add_job(
        &self,
        request: DownloadRequest,
        pool: Arc<DbPool>,
        toolchain: Arc<ToolchainManager>,
    ) -> Result<String> {
        let job = DownloadJob {
            id: request.id.clone(),
            url: request.url.clone(),
            title: None,
            status: JobStatus::Queued.as_str().to_string(),
            progress: 0.0,
            speed: None,
            eta: None,
            size_total: None,
            size_downloaded: None,
            output_path: None,
            format_id: request.format_id.clone(),
            quality: request.quality.clone(),
            audio_only: request.audio_only,
            thumbnail_path: None,
            subtitles_path: None,
            error: None,
            created_at: String::new(),
            updated_at: String::new(),
        };

        self.jobs.lock().await.insert(request.id.clone(), job);
        self.emit_queue_updated().await;

        let job_id = request.id.clone();
        let app = self.app.clone();
        let jobs = self.jobs.clone();
        let concurrency = self.concurrency.clone();
        let active = self.active.clone();

        spawn(async move {
            let job_id = job_id.clone();
            let mut retries = 0;
            loop {
                {
                    let active_count = *active.lock().await;
                    let max_concurrent = *concurrency.lock().await;
                    if active_count < max_concurrent {
                        break;
                    }
                }
                tokio::time::sleep(tokio::time::Duration::from_millis(500)).await;
                retries += 1;
                if retries > 600 {
                    break;
                }
            }

            let job_opt = {
                let mut jobs_map = jobs.lock().await;
                if let Some(j) = jobs_map.get_mut(&job_id) {
                    j.status = JobStatus::Downloading.as_str().to_string();
                }
                jobs_map.get(&job_id).cloned()
            };

            if let Some(mut job) = job_opt {
                {
                    let mut a = active.lock().await;
                    *a += 1;
                }
                Self::run_job(app.clone(), &mut job, pool, toolchain).await;
                {
                    let mut a = active.lock().await;
                    *a -= 1;
                }
            }
        });

        Ok(request.id)
    }

    async fn run_job(
        app: AppHandle,
        job: &mut DownloadJob,
        pool: Arc<DbPool>,
        toolchain: Arc<ToolchainManager>,
    ) {
        let yt_dlp = match toolchain.get_yt_dlp().await {
            Ok(p) => p,
            Err(e) => {
                job.status = JobStatus::Failed.as_str().to_string();
                job.error = Some(format!("Toolchain error: {}", e));
                Self::update_job(&app, job).await;
                return;
            }
        };

        let mut cmd = match crate::services::ytdlp::build_download_command(
            &yt_dlp,
            &job.url,
            "%(title)s.%(ext)s",
            job.format_id.as_deref(),
            job.quality.as_deref(),
            job.audio_only,
            false,
            None,
            None,
        )
        .await
        {
            Ok(c) => c,
            Err(e) => {
                job.status = JobStatus::Failed.as_str().to_string();
                job.error = Some(format!("Command build error: {}", e));
                Self::update_job(&app, job).await;
                return;
            }
        };

        let mut child = match cmd.spawn() {
            Ok(c) => c,
            Err(e) => {
                job.status = JobStatus::Failed.as_str().to_string();
                job.error = Some(format!("Spawn error: {}", e));
                Self::update_job(&app, job).await;
                return;
            }
        };

        let stderr = match child.stderr.take() {
            Some(s) => s,
            None => {
                job.status = JobStatus::Failed.as_str().to_string();
                job.error = Some("No stderr".to_string());
                Self::update_job(&app, job).await;
                return;
            }
        };

        let reader = tokio::io::BufReader::new(stderr);
        let mut lines = reader.lines();

        loop {
            tokio::select! {
                line_result = async { lines.next_line() } => {
                    match line_result.await {
                        Ok(Some(l)) => {
                            if let Some((key, value)) = Self::parse_progress_line(&l) {
                                match key.as_str() {
                                    "progress" => {
                                        if let Ok(p) = value.parse::<f64>() {
                                            job.progress = p.min(100.0);
                                        }
                                    }
                                    "speed" => job.speed = Some(value),
                                    "eta" => job.eta = Some(value),
                                    "total_bytes" => job.size_total = Some(value),
                                    "downloaded_bytes" => job.size_downloaded = Some(value),
                                    _ => {}
                                }
                                Self::update_job(&app, job).await;
                            }
                        }
                        Ok(None) => break,
                        Err(_) => break,
                    }
                }
                status = child.wait() => {
                    match status {
                        Ok(s) if s.success() => {
                            job.status = JobStatus::Processing.as_str().to_string();
                            job.progress = 100.0;
                            Self::update_job(&app, job).await;
                        }
                        Ok(_) => {
                            job.status = JobStatus::Failed.as_str().to_string();
                            job.error = Some("Download failed".to_string());
                            Self::update_job(&app, job).await;
                        }
                        Err(e) => {
                            job.status = JobStatus::Failed.as_str().to_string();
                            job.error = Some(format!("Process error: {}", e));
                            Self::update_job(&app, job).await;
                        }
                    }
                    break;
                }
            }
        }
    }

    async fn update_job(app: &AppHandle, job: &DownloadJob) {
        let queue_state = app.state::<QueueManager>();
        let jobs_map = queue_state.jobs.lock().await;
        let status = if let Some(j) = jobs_map.get(&job.id) {
            j.status.clone()
        } else {
            job.status.clone()
        };
        drop(jobs_map);
        let mut updated = job.clone();
        updated.status = status;
        let _ = app.emit("queue://updated", updated);
    }

    async fn emit_queue_updated(&self) {
        let jobs = self.get_active_jobs().await.ok();
        if let Some(jobs) = jobs {
            let _ = self.app.emit("queue://updated", jobs);
        }
    }

    fn parse_progress_line(line: &str) -> Option<(String, String)> {
        let parts: Vec<&str> = line.split_whitespace().collect();
        if parts.len() >= 2 {
            let key = parts[0].trim_end_matches(':').to_string();
            let value = parts[1..].join(" ");
            Some((key, value))
        } else {
            None
        }
    }

    pub async fn pause_job(&self, job_id: &str) -> Result<()> {
        let mut jobs = self.jobs.lock().await;
        if let Some(job) = jobs.get_mut(job_id) {
            job.status = JobStatus::Paused.as_str().to_string();
        }
        self.emit_queue_updated().await;
        Ok(())
    }

    pub async fn resume_job(&self, job_id: &str) -> Result<()> {
        let mut jobs = self.jobs.lock().await;
        if let Some(job) = jobs.get_mut(job_id) {
            job.status = JobStatus::Queued.as_str().to_string();
        }
        self.emit_queue_updated().await;
        Ok(())
    }

    pub async fn cancel_job(&self, job_id: &str) -> Result<()> {
        let mut jobs = self.jobs.lock().await;
        if let Some(job) = jobs.get_mut(job_id) {
            job.status = JobStatus::Cancelled.as_str().to_string();
        }
        self.emit_queue_updated().await;
        Ok(())
    }

    pub async fn get_active_jobs(&self) -> Result<Vec<DownloadJob>> {
        let jobs = self.jobs.lock().await;
        Ok(jobs.values().cloned().collect())
    }
}
