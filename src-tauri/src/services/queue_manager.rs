use super::*;
use crate::services::ytdlp;
use std::collections::HashMap;
use std::sync::Arc;
use tauri::{AppHandle, Emitter};

#[derive(Debug, Clone)]
pub struct DownloadRequest {
    pub id: String,
    pub url: String,
    pub output_template: String,
    pub format_id: Option<String>,
    pub quality: Option<String>,
    pub audio_only: bool,
    pub subtitles: bool,
    pub subtitle_langs: Option<String>,
    pub cookies: Option<std::path::PathBuf>,
}

#[derive(Debug, Clone, PartialEq)]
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

#[derive(Debug)]
pub struct DownloadJob {
    pub request: DownloadRequest,
    pub status: JobStatus,
    pub progress: f64,
    pub speed: Option<String>,
    pub eta: Option<String>,
    pub size_total: Option<String>,
    pub size_downloaded: Option<String>,
    pub error: Option<String>,
}

pub struct QueueManager {
    app: AppHandle,
    jobs: std::sync::Mutex<HashMap<String, DownloadJob>>,
    concurrency: std::sync::Mutex<u32>,
    active: std::sync::Mutex<u32>,
}

impl QueueManager {
    pub fn new(app: AppHandle, _pool: DbPool) -> Self {
        Self {
            app,
            jobs: std::sync::Mutex::new(HashMap::new()),
            concurrency: std::sync::Mutex::new(2),
            active: std::sync::Mutex::new(0),
        }
    }

    pub async fn add_job(
        &self,
        request: DownloadRequest,
        pool: DbPool,
        toolchain: Arc<crate::services::toolchain::ToolchainManager>,
    ) -> Result<String> {
        let job = DownloadJob {
            request: request.clone(),
            status: JobStatus::Queued,
            progress: 0.0,
            speed: None,
            eta: None,
            size_total: None,
            size_downloaded: None,
            error: None,
        };

        self.jobs.lock().unwrap().insert(request.id.clone(), job);
        self.emit_queue_updated().await;

        let job_id = request.id.clone();
        let app = self.app.clone();
        let jobs = self.jobs.clone();
        let concurrency = self.concurrency.clone();
        let active = self.active.clone();

        tauri::async_runtime::spawn(async move {
            let job_id = job_id.clone();
            let mut retries = 0;
            loop {
                {
                    let active_count = *active.lock().unwrap();
                    let max_concurrent = *concurrency.lock().unwrap();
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
                let mut jobs_map = jobs.lock().unwrap();
                jobs_map.get_mut(&job_id).map(|j| {
                    j.status = JobStatus::Downloading;
                });
                jobs_map.get(&job_id).cloned()
            };

            if let Some(job) = job_opt {
                {
                    let mut a = active.lock().unwrap();
                    *a += 1;
                }
                Self::run_job(app.clone(), job, pool, toolchain).await;
                {
                    let mut a = active.lock().unwrap();
                    *a -= 1;
                }
            }
        });

        Ok(request.id)
    }

    async fn run_job(
        app: AppHandle,
        mut job: DownloadJob,
        pool: DbPool,
        toolchain: Arc<crate::services::toolchain::ToolchainManager>,
    ) {
        let yt_dlp = match toolchain.get_yt_dlp().await {
            Ok(p) => p,
            Err(e) => {
                job.status = JobStatus::Failed;
                job.error = Some(format!("Toolchain error: {}", e));
                Self::update_job(&app, job).await;
                return;
            }
        };

        let mut cmd = match ytdlp::build_download_command(
            &yt_dlp,
            &job.request.url,
            &job.request.output_template,
            job.request.format_id.as_deref(),
            job.request.quality.as_deref(),
            job.request.audio_only,
            job.request.subtitles,
            job.request.subtitle_langs.as_deref(),
            job.request.cookies.as_ref(),
        )
        .await
        {
            Ok(c) => c,
            Err(e) => {
                job.status = JobStatus::Failed;
                job.error = Some(format!("Command build error: {}", e));
                Self::update_job(&app, job).await;
                return;
            }
        };

        let mut child = match cmd.spawn() {
            Ok(c) => c,
            Err(e) => {
                job.status = JobStatus::Failed;
                job.error = Some(format!("Spawn error: {}", e));
                Self::update_job(&app, job).await;
                return;
            }
        };

        let stderr = match child.stderr.take() {
            Some(s) => s,
            None => {
                job.status = JobStatus::Failed;
                job.error = Some("No stderr".to_string());
                Self::update_job(&app, job).await;
                return;
            }
        };

        let reader = tokio::io::BufReader::new(stderr);
        let mut lines = reader.lines();

        loop {
            tokio::select! {
                line = lines.next_line() => {
                    match line {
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
                                Self::update_job(&app, job.clone()).await;
                            }
                        }
                        Ok(None) => break,
                        Err(_) => break,
                    }
                }
                status = child.wait() => {
                    match status {
                        Ok(s) if s.success() => {
                            job.status = JobStatus::Processing;
                            job.progress = 100.0;
                            Self::update_job(&app, job.clone()).await;
                        }
                        Ok(_) => {
                            job.status = JobStatus::Failed;
                            job.error = Some("Download failed".to_string());
                            Self::update_job(&app, job.clone()).await;
                        }
                        Err(e) => {
                            job.status = JobStatus::Failed;
                            job.error = Some(format!("Process error: {}", e));
                            Self::update_job(&app, job.clone()).await;
                        }
                    }
                    break;
                }
            }
        }
    }

    async fn update_job(app: &AppHandle, mut job: DownloadJob) {
        job.request = {
            let jobs_map = app.state::<QueueManager>().jobs.lock().unwrap();
            if let Some(j) = jobs_map.get(&job.request.id) {
                j.request.clone()
            } else {
                job.request.clone()
            }
        };

        let jobs_map = app.state::<QueueManager>().jobs.lock().unwrap();
        if let Some(j) = jobs_map.get(&job.request.id) {
            job.status = j.status.clone();
        }
        drop(jobs_map);

        let _ = app.emit("queue://updated", crate::models::HistoryEntry {
            id: job.request.id.clone(),
            url: job.request.url.clone(),
            title: None,
            status: job.status.as_str().to_string(),
            output_path: None,
            size: None,
            duration: None,
            created_at: String::new(),
        });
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
        let mut jobs = self.jobs.lock().unwrap();
        if let Some(job) = jobs.get_mut(job_id) {
            job.status = JobStatus::Paused;
        }
        self.emit_queue_updated().await;
        Ok(())
    }

    pub async fn resume_job(&self, job_id: &str) -> Result<()> {
        let mut jobs = self.jobs.lock().unwrap();
        if let Some(job) = jobs.get_mut(job_id) {
            job.status = JobStatus::Queued;
        }
        self.emit_queue_updated().await;
        Ok(())
    }

    pub async fn cancel_job(&self, job_id: &str) -> Result<()> {
        let mut jobs = self.jobs.lock().unwrap();
        if let Some(job) = jobs.get_mut(job_id) {
            job.status = JobStatus::Cancelled;
        }
        self.emit_queue_updated().await;
        Ok(())
    }

    pub async fn get_active_jobs(&self) -> Result<Vec<DownloadJob>> {
        let jobs = self.jobs.lock().unwrap();
        Ok(jobs.values().cloned().collect())
    }
}
