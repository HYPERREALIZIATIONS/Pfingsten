import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { DownloadJob } from "../types";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Progress } from "../components/ui/Progress";

export function Downloads() {
  const [jobs, setJobs] = useState<DownloadJob[]>([]);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const result = await invoke<DownloadJob[]>("get_queue");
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
    const unlisten = listen<DownloadJob[]>("queue://updated", (event) => {
      setJobs(event.payload);
    });
    return () => {
      unlisten.then((fns) => fns.forEach((fn) => fn()));
    };
  }, []);

  const pause = async (id: string) => {
    await invoke("pause_download", { jobId: id });
  };

  const resume = async (id: string) => {
    await invoke("resume_download", { jobId: id });
  };

  const cancel = async (id: string) => {
    await invoke("cancel_download", { jobId: id });
  };

  return (
    <div className="flex h-full flex-col overflow-auto p-6">
      <div className="mx-auto w-full max-w-4xl space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">Downloads</h1>
        {jobs.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              No active downloads. Add a URL on the Home page to get started.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {jobs.map((job) => (
              <Card key={job.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-sm">{job.title || job.url}</CardTitle>
                      <p className="text-xs text-muted-foreground mt-1">
                        {job.status} {job.speed && `• ${job.speed}`} {job.eta && `• ${job.eta} left`}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      {job.status === "downloading" && (
                        <Button size="sm" variant="ghost" onClick={() => pause(job.id)}>
                          Pause
                        </Button>
                      )}
                      {job.status === "paused" && (
                        <Button size="sm" variant="ghost" onClick={() => resume(job.id)}>
                          Resume
                        </Button>
                      )}
                      {(job.status === "downloading" || job.status === "paused" || job.status === "queued") && (
                        <Button size="sm" variant="ghost" onClick={() => cancel(job.id)}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Progress value={job.progress} />
                  <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                    <span>{job.size_downloaded || "0"} / {job.size_total || "?"}</span>
                    <span>{job.progress.toFixed(1)}%</span>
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
