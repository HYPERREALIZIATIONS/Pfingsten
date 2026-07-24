import { useState } from "react";
import { useSettingsStore } from "../stores/settings";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Label } from "../components/ui/Label";
import { Settings as SettingsIcon, Download, Wand2, Tool, Shield } from "lucide-react";

export function SettingsPage() {
  const { settings, updateSettings } = useSettingsStore();
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    localStorage.setItem("pfingsten-settings", JSON.stringify(settings));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const settingsSections = [
    {
      id: "general",
      title: "General",
      description: "App preferences and behavior",
      icon: SettingsIcon,
      color: "purple",
    },
    {
      id: "downloads",
      title: "Downloads",
      description: "Default download options",
      icon: Download,
      color: "indigo",
    },
    {
      id: "postprocess",
      title: "Post-Processing",
      description: "Automatic processing rules",
      icon: Wand2,
      color: "violet",
    },
    {
      id: "ai",
      title: "AI Providers",
      description: "Configure AI services",
      icon: Sparkles,
      color: "pink",
    },
    {
      id: "tools",
      title: "Tools",
      description: "Manage bundled tools",
      icon: Tool,
      color: "blue",
    },
  ];

  return (
    <div className="flex h-full flex-col overflow-auto p-8">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between animate-fade-in">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
            <p className="text-muted-foreground mt-1">Customize your Pfingsten experience</p>
          </div>
          <Button onClick={handleSave} className="px-6">
            {saved ? (
              <>
                <Check className="h-4 w-4 mr-2" />
                Saved!
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>

        {/* Settings sections */}
        <div className="space-y-4">
          {/* General */}
          <Card className="glass-card animate-slide-up" style={{ animationDelay: "50ms" }}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20">
                  <SettingsIcon className="h-5 w-5 text-purple-400" />
                </div>
                <div>
                  <CardTitle>General</CardTitle>
                  <p className="text-sm text-muted-foreground mt-0.5">App preferences and behavior</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label>Output Directory</Label>
                <Input
                  value={settings.output_dir || ""}
                  onChange={(e) => updateSettings({ output_dir: e.target.value })}
                  placeholder="~/Downloads/Pfingsten"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Default Quality</Label>
                  <select
                    value={settings.default_quality}
                    onChange={(e) => updateSettings({ default_quality: e.target.value })}
                    className="input-field"
                  >
                    <option value="best">Best Available</option>
                    <option value="1080p">1080p</option>
                    <option value="720p">720p</option>
                    <option value="480p">480p</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Default Format</Label>
                  <select
                    value={settings.default_format}
                    onChange={(e) => updateSettings({ default_format: e.target.value })}
                    className="input-field"
                  >
                    <option value="mp4">MP4</option>
                    <option value="mkv">MKV</option>
                    <option value="webm">WebM</option>
                    <option value="mp3">MP3</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Concurrent Downloads</Label>
                <Input
                  type="number"
                  min={1}
                  max={8}
                  value={settings.concurrent_downloads}
                  onChange={(e) => updateSettings({ concurrent_downloads: parseInt(e.target.value) || 2 })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Post-Processing */}
          <Card className="glass-card animate-slide-up" style={{ animationDelay: "150ms" }}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
                  <Wand2 className="h-5 w-5 text-indigo-400" />
                </div>
                <div>
                  <CardTitle>Post-Processing</CardTitle>
                  <p className="text-sm text-muted-foreground mt-0.5">Automatic processing rules</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="flex items-center gap-3 text-sm cursor-pointer group">
                <input
                  type="checkbox"
                  checked={settings.embed_thumbnail}
                  onChange={(e) => updateSettings({ embed_thumbnail: e.target.checked })}
                  className="h-4 w-4 rounded border-border bg-white/5 text-purple-500 focus:ring-purple-500"
                />
                <span className="text-muted-foreground group-hover:text-foreground transition-colors">Auto-embed thumbnail into downloaded files</span>
              </label>
              <label className="flex items-center gap-3 text-sm cursor-pointer group">
                <input
                  type="checkbox"
                  checked={settings.auto_convert_subtitles}
                  onChange={(e) => updateSettings({ auto_convert_subtitles: e.target.checked })}
                  className="h-4 w-4 rounded border-border bg-white/5 text-purple-500 focus:ring-purple-500"
                />
                <span className="text-muted-foreground group-hover:text-foreground transition-colors">Auto-convert subtitles to SRT</span>
              </label>
            </CardContent>
          </Card>

          {/* AI Providers */}
          <Card className="glass-card animate-slide-up" style={{ animationDelay: "250ms" }}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/20">
                  <Sparkles className="h-5 w-5 text-pink-400" />
                </div>
                <div>
                  <CardTitle>AI Providers</CardTitle>
                  <p className="text-sm text-muted-foreground mt-0.5">Configure AI services for summarization</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>OpenAI API Key</Label>
                <Input
                  type="password"
                  placeholder="sk-..."
                  onChange={(e) => {
                    if (e.target.value) {
                      localStorage.setItem("openai_api_key", e.target.value);
                    }
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label>Anthropic API Key</Label>
                <Input
                  type="password"
                  placeholder="sk-ant-..."
                  onChange={(e) => {
                    if (e.target.value) {
                      localStorage.setItem("anthropic_api_key", e.target.value);
                    }
                  }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Keys are stored locally in your browser storage and never sent anywhere except the respective AI providers.
              </p>
            </CardContent>
          </Card>

          {/* Tools */}
          <Card className="glass-card animate-slide-up" style={{ animationDelay: "350ms" }}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20">
                  <Tool className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <CardTitle>Tools</CardTitle>
                  <p className="text-sm text-muted-foreground mt-0.5">Manage bundled tools</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between py-3 border-b border-white/5">
                <div className="flex items-center gap-3">
                  <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <div>
                    <p className="text-sm font-medium">yt-dlp</p>
                    <p className="text-xs text-muted-foreground">Video download engine</p>
                  </div>
                </div>
                <span className="text-xs text-emerald-400 font-medium">Managed</span>
              </div>
              <div className="flex items-center justify-between py-3 border-b border-white/5">
                <div className="flex items-center gap-3">
                  <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <div>
                    <p className="text-sm font-medium">FFmpeg</p>
                    <p className="text-xs text-muted-foreground">Video processing</p>
                  </div>
                </div>
                <span className="text-xs text-emerald-400 font-medium">Managed</span>
              </div>
              <div className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <div>
                    <p className="text-sm font-medium">Whisper</p>
                    <p className="text-xs text-muted-foreground">Speech recognition</p>
                  </div>
                </div>
                <span className="text-xs text-emerald-400 font-medium">Managed</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
