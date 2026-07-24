import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Progress } from "../components/ui/Progress";
import { Select } from "../components/ui/Select";
import { VideoMetadata, FormatInfo } from "../types";
import { invoke } from "@tauri-apps/api/core";
import { Sparkles, Link2, Download, Film, Music, Wand2 } from "lucide-react";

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
    <div className="flex h-full flex-col overflow-auto p-8">
      <div className="mx-auto w-full max-w-3xl space-y-8">
        {/* Hero Section */}
        <div className="text-center space-y-4 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-medium">
            <Sparkles className="h-3.5 w-3.5" />
            Powered by yt-dlp
          </div>
          <h1 className="text-5xl font-bold tracking-tight">
            <span className="bg-gradient-to-r from-purple-400 via-indigo-400 to-violet-400 bg-clip-text text-transparent">
              Download Anything
            </span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-lg mx-auto leading-relaxed">
            Paste a link from YouTube, TikTok, Instagram, Facebook, Bilibili, or any supported site.
            Fast, beautiful, and simple.
          </p>
        </div>

        {/* URL Input Card */}
        <Card className="glass-card animate-slide-up" style={{ animationDelay: "100ms" }}>
          <CardContent className="p-6 space-y-4">
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Link2 className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleFetch()}
                  className="pl-11 h-12 text-base"
                />
              </div>
              <Button onClick={handleFetch} disabled={loading || !url} size="lg" className="px-8">
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Fetching...
                  </div>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Fetch Info
                  </>
                )}
              </Button>
            </div>

            {/* Supported sites badges */}
            <div className="flex flex-wrap gap-2">
              {["YouTube", "TikTok", "Instagram", "Facebook", "Bilibili", "Twitter/X"].map((site) => (
                <span key={site} className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/5 text-[11px] font-medium text-muted-foreground">
                  {site}
                </span>
              ))}
              <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/5 text-[11px] font-medium text-muted-foreground">
                +1000 more
              </span>
            </div>
          </CardContent>
        </Card>

        {error && (
          <Card className="glass-card border-red-500/30 bg-red-500/5 animate-scale-in">
            <CardContent className="p-4 text-red-400 text-sm flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-red-400 animate-pulse" />
              {typeof error === "string" ? error : "An error occurred"}
            </CardContent>
          </Card>
        )}

        {metadata && (
          <Card className="glass-card animate-slide-up overflow-hidden" style={{ animationDelay: "150ms" }}>
            <div className="relative">
              {metadata.thumbnail && (
                <div className="relative h-56 w-full overflow-hidden">
                  <img
                    src={metadata.thumbnail}
                    alt={metadata.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
                </div>
              )}
              <CardHeader className={metadata.thumbnail ? "-mt-16 relative z-10" : ""}>
                <CardTitle className="text-2xl leading-tight">{metadata.title}</CardTitle>
                {metadata.uploader && (
                  <p className="text-sm text-muted-foreground mt-1">by {metadata.uploader}</p>
                )}
              </CardHeader>
            </div>
            <CardContent className="space-y-6">
              {metadata.duration && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Film className="h-4 w-4" />
                  <span>{Math.floor(metadata.duration / 60)}:{(metadata.duration % 60).toString().padStart(2, '0')}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground/90 flex items-center gap-2">
                    <Download className="h-4 w-4 text-purple-400" />
                    Quality
                  </label>
                  <Select
                    options={qualityOptions}
                    value={quality}
                    onChange={(e) => setQuality(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground/90 flex items-center gap-2">
                    <Music className="h-4 w-4 text-indigo-400" />
                    Format
                  </label>
                  <Select
                    options={formatOptions}
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center gap-3 text-sm cursor-pointer group">
                  <div className="relative flex items-center">
                    <input
                      type="checkbox"
                      checked={audioOnly}
                      onChange={(e) => setAudioOnly(e.target.checked)}
                      className="peer sr-only"
                    />
                    <div className="h-5 w-9 rounded-full bg-white/10 peer-checked:bg-purple-500 transition-colors" />
                    <div className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm peer-checked:translate-x-4 transition-transform" />
                  </div>
                  <span className="text-muted-foreground group-hover:text-foreground transition-colors">Audio Only</span>
                </label>
                <label className="flex items-center gap-3 text-sm cursor-pointer group">
                  <div className="relative flex items-center">
                    <input
                      type="checkbox"
                      checked={subtitles}
                      onChange={(e) => setSubtitles(e.target.checked)}
                      className="peer sr-only"
                    />
                    <div className="h-5 w-9 rounded-full bg-white/10 peer-checked:bg-purple-500 transition-colors" />
                    <div className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm peer-checked:translate-x-4 transition-transform" />
                  </div>
                  <span className="text-muted-foreground group-hover:text-foreground transition-colors">Subtitles</span>
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  onClick={() => downloadMutation.mutate()}
                  disabled={downloadMutation.isPending}
                  className="flex-1 h-12 text-base"
                >
                  {downloadMutation.isPending ? (
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Starting...
                    </div>
                  ) : (
                    <>
                      <Wand2 className="h-4 w-4 mr-2" />
                      Download Now
                    </>
                  )}
                </Button>
                <Button variant="outline" onClick={() => setMetadata(null)} className="h-12 px-6">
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
