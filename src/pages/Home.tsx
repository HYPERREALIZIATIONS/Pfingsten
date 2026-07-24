import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Progress } from "../components/ui/Progress";
import { Select } from "../components/ui/Select";
import { VideoMetadata, FormatInfo } from "../types";

interface HomeProps {
  onNavigateDownloads: () => void;
}

const qualityOptions = [
  { value: "best", label: "Best Available" },
  { value: "4k", label: "4K (2160p)" },
  { value: "1080p", label: "Full HD (1080p)" },
  { value: "720p", label: "HD (720p)" },
  { value: "480p", label: "SD (480p)" },
  { value: "audio", label: "Audio Only" },
];

const formatOptions = [
  { value: "mp4", label: "MP4" },
  { value: "mkv", label: "MKV" },
  { value: "webm", label: "WebM" },
  { value: "mp3", label: "MP3" },
  { value: "m4a", label: "M4A" },
  { value: "opus", label: "Opus" },
  { value: "flac", label: "FLAC" },
];

export function Home({ onNavigateDownloads }: HomeProps) {
  const [url, setUrl] = useState("");
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);
  const [loading, setLoading] = useState(false);
  const [quality, setQuality] = useState("best");
  const [format, setFormat] = useState("mp4");
  const [audioOnly, setAudioOnly] = useState(false);
  const [subtitles, setSubtitles] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const fetchMetadata = useQuery({
    queryKey: ["metadata", url],
    queryFn: async () => {
      if (!url) return null;
      const result = await invoke<VideoMetadata>("fetch_metadata", { url });
      return result;
    },
    enabled: false,
  });

  const downloadMutation = useMutation({
    mutationFn: async () => {
      if (!url) return;
      const formatId = quality === "audio" ? undefined : metadata?.formats.find(f => f.is_audio_only)?.format_id;
      await invoke("start_download", {
        request: {
          id: crypto.randomUUID(),
          url,
          output_template: "%(title)s.%(ext)s",
          format_id: formatId,
          quality: quality === "audio" ? undefined : quality,
          audio_only: quality === "audio",
          subtitles,
          subtitle_langs: "en",
          cookies: undefined,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["queue"] });
      onNavigateDownloads();
    },
  });

  const handleFetch = useCallback(async () => {
    if (!url) return;
    setLoading(true);
    setError(null);
    try {
      await fetchMetadata.refetch();
    } catch (e: any) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [url, fetchMetadata]);

  useEffect(() => {
    if (fetchMetadata.data) {
      setMetadata(fetchMetadata.data);
    }
  }, [fetchMetadata.data]);

  return (
    <div className="flex h-full flex-col overflow-auto p-6">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Download Video</h1>
          <p className="mt-1 text-muted-foreground">
            Paste a URL from YouTube, TikTok, Instagram, Facebook, Bilibili, or any supported site.
          </p>
        </div>

        <div className="flex gap-2">
          <Input
            placeholder="https://www.youtube.com/watch?v=..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleFetch()}
            className="flex-1"
          />
          <Button onClick={handleFetch} disabled={loading || !url}>
            {loading ? "Fetching..." : "Fetch Info"}
          </Button>
        </div>

        {error && (
          <Card className="border-destructive">
            <CardContent className="p-4 text-destructive">
              {typeof error === "string" ? error : "An error occurred"}
            </CardContent>
          </Card>
        )}

        {metadata && (
          <Card>
            <CardHeader>
              <CardTitle>{metadata.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {metadata.thumbnail && (
                <img
                  src={metadata.thumbnail}
                  alt={metadata.title}
                  className="w-full max-h-64 rounded-lg object-cover"
                />
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Quality</label>
                  <Select
                    options={qualityOptions}
                    value={quality}
                    onChange={(e) => setQuality(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Format</label>
                  <Select
                    options={formatOptions}
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={audioOnly}
                    onChange={(e) => setAudioOnly(e.target.checked)}
                  />
                  Audio Only
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={subtitles}
                    onChange={(e) => setSubtitles(e.target.checked)}
                  />
                  Download Subtitles
                </label>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => downloadMutation.mutate()}
                  disabled={downloadMutation.isPending}
                  className="flex-1"
                >
                  {downloadMutation.isPending ? "Starting..." : "Download"}
                </Button>
                <Button variant="outline" onClick={() => setMetadata(null)}>
                  Clear
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
