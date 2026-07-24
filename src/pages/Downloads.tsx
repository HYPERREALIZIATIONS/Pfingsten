import { useState, useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { DownloadJob } from "../types";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Progress } from "../components/ui/Progress";
import { Pause, Play, X, HardDrive } from "lucide-react";

export function Downloads() {
  const [jobs, setJobs] = useState<DownloadJob[]>([]);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const result = await (window as any).__TAURI__?.invoke?.("get_queue") || [];
        setJobs(result);
      } catch (e) {
        console.error("Failed to fetch queue", e);
      }
    };
    fetchJobs();
    const interval = setInterval(fetchJobs, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const unlistenPromise = listen<DownloadJob[]>("queue://updated", (event) => {
      setJobs(event.payload);
    });
    return () => {
      unlistenPromise.then((unlisten) => {
        if (Array.isArray(unlisten)) {
          unlisten.forEach((fn) => fn());
        } else {
          unlisten();
        }
      });
    };
  }, []);

  const pause = async (id: string) => {
    await (window as any).__TAURI__?.invoke?.("pause_download", { jobId: id });
  };

  const resume = async (id: string) => {
    await (window as any).__TAURI__?.invoke?.("resume_download", { jobId: id });
  };

  const cancel = async (id: string) => {
    await (window as any).__TAURI__?.invoke?.("cancel_download", { jobId: id });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "downloading": return "text-purple-400";
      case "completed": return "text-emerald-400";
      case "failed": return "text-red-400";
      case "paused": return "text-amber-400";
      default: return "text-muted-foreground";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "downloading": return <div className="h-2 w-2 rounded-full bg-purple-400 animate-pulse" />;
      case "completed": return <div className="h-2 w-2 rounded-full bg-emerald-400" />;
      case "failed": return <div className="h-2 w-2 rounded-full bg-red-400" />;
      case "paused": return <div className="h-2 w-2 rounded-full bg-amber-400" />;
      default: return <div className="h-2 w-2 rounded-full bg-muted-foreground" />;
    }
  };

  return (
    <div className="flex h-full flex-col overflow-auto p-8">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <div className="flex items-center justify-between animate-fade-in">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Downloads</h1>
            <p className="text-muted-foreground mt-1">Manage your active downloads</p>
          </div>
          {jobs.length > 0 && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-500/10 border border-purple-500/20">
              <div className="h-2 w-2 rounded-full bg-purple-400 animate-pulse" />
              <span className="text-sm font-medium text-purple-400">{jobs.length} active</span>
            </div>
          )}
        </div>

        {jobs.length === 0 ? (
          <Card className="glass-card animate-scale-in">
            <CardContent className="p-12 text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/5 border border-white/5">
                <HardDrive className="h-8 w-8 text-muted-foreground" />
              </div>
              <div>
                <p className="text-lg font-medium text-foreground">No active downloads</p>
                <p className="text-sm text-muted-foreground mt-1">Add a URL on the Home page to get started.</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {jobs.map((job, index) => (
              <Card
                key={job.id}
                className="glass-card card-hover animate-slide-up"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      <div className="flex items-center gap-2 pt-1">
                        {getStatusIcon(job.status)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base font-semibold truncate">{job.title || job.url}</CardTitle>
                        <div className="flex items-center gap-3 mt-1.5">
                          <span className={`text-xs font-medium capitalize ${getStatusColor(job.status)}`}>
                            {job.status}
                          </span>
                          {job.speed && (
                            <span className="text-xs text-muted-foreground">
                              {job.speed}
                            </span>
                          )}
                          {job.eta && (
                            <span className="text-xs text-muted-foreground">
                              {job.eta} left
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      {job.status === "downloading" && (
                        <Button size="sm" variant="ghost" onClick={() => pause(job.id)} className="h-8 w-8 p-0">
                          <Pause className="h-4 w-4" />
                        </Button>
                      )}
                      {job.status === "paused" && (
                        <Button size="sm" variant="ghost" onClick={() => resume(job.id)} className="h-8 w-8 p-0">
                          <Play className="h-4 w-4" />
                        </Button>
                      )}
                      {(job.status === "downloading" || job.status === "paused" || job.status === "queued") && (
                        <Button size="sm" variant="ghost" onClick={() => cancel(job.id)} className="h-8 w-8 p-0 text-red-400 hover:text-red-300">
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Progress value={job.progress} />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {job.size_downloaded || "0"} / {job.size_total || "?"}
                    </span>
                    <span className="font-medium tabular-nums">{job.progress.toFixed(1)}%</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
