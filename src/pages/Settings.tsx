import { useState } from "react";
import { useSettingsStore } from "../stores/settings";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Label } from "../components/ui/Label";

export function SettingsPage() {
  const { settings, updateSettings } = useSettingsStore();
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    localStorage.setItem("pfingsten-settings", JSON.stringify(settings));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="flex h-full flex-col overflow-auto p-6">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <Button onClick={handleSave}>{saved ? "Saved!" : "Save"}</Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>General</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Output Directory</Label>
              <Input
                value={settings.output_dir || ""}
                onChange={(e) => updateSettings({ output_dir: e.target.value })}
                placeholder="~/Downloads/Pfingsten"
              />
            </div>
            <div className="space-y-2">
              <Label>Default Quality</Label>
              <select
                value={settings.default_quality}
                onChange={(e) => updateSettings({ default_quality: e.target.value })}
                className="flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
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
                className="flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              >
                <option value="mp4">MP4</option>
                <option value="mkv">MKV</option>
                <option value="webm">WebM</option>
                <option value="mp3">MP3</option>
              </select>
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

        <Card>
          <CardHeader>
            <CardTitle>Post-Processing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={settings.embed_thumbnail}
                onChange={(e) => updateSettings({ embed_thumbnail: e.target.checked })}
              />
              Auto-embed thumbnail into downloaded files
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={settings.auto_convert_subtitles}
                onChange={(e) => updateSettings({ auto_convert_subtitles: e.target.checked })}
              />
              Auto-convert subtitles to SRT
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>AI Providers</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>OpenAI API Key</Label>
              <Input
                type="password"
                placeholder="sk-..."
                onChange={(e) => {
                  updateSettings({});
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

        <Card>
          <CardHeader>
            <CardTitle>Tools</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>yt-dlp, FFmpeg, and Whisper are managed automatically.</p>
            <p>They will be downloaded and updated on first launch and when needed.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
