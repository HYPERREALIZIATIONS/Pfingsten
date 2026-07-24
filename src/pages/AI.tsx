import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";

export function AI() {
  const [videoId, setVideoId] = useState("");
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [command, setCommand] = useState("");
  const [parsedCommand, setParsedCommand] = useState<string | null>(null);

  const handleSummarize = async () => {
    if (!videoId) return;
    setLoading(true);
    try {
      const result = await invoke<any>("summarize_video", {
        request: {
          video_id: videoId,
          transcript_path: null,
          provider: "openai",
          model: "gpt-4o-mini",
          max_length: 200,
        },
      });
      setSummary(result.summary || "No summary generated.");
    } catch (e: any) {
      setSummary(`Error: ${e}`);
    } finally {
      setLoading(false);
    }
  };

  const handleParseCommand = async () => {
    if (!command) return;
    try {
      const result = await invoke<any>("parse_natural_language_command", { command });
      setParsedCommand(JSON.stringify(result, null, 2));
    } catch (e: any) {
      setParsedCommand(`Error: ${e}`);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-auto p-6">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">AI Tools</h1>
          <p className="mt-1 text-muted-foreground">
            Summarize videos and use natural language to edit your downloads.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Video Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Enter video ID or URL"
              value={videoId}
              onChange={(e) => setVideoId(e.target.value)}
            />
            <Button onClick={handleSummarize} disabled={loading || !videoId}>
              {loading ? "Summarizing..." : "Summarize"}
            </Button>
            {summary && (
              <div className="rounded-md border border-border bg-muted/50 p-4 text-sm">
                <p className="font-medium mb-2">Summary</p>
                <p className="text-muted-foreground whitespace-pre-wrap">{summary}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Natural Language Editor</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Describe what you want to do: "cut first 30 seconds", "convert to mp3", "resize to 720p", "extract audio"
            </p>
            <Input
              placeholder='e.g. "cut the first 30 seconds and convert to mp3"'
              value={command}
              onChange={(e) => setCommand(e.target.value)}
            />
            <Button onClick={handleParseCommand} disabled={!command}>
              Parse Command
            </Button>
            {parsedCommand && (
              <div className="rounded-md border border-border bg-muted/50 p-4 text-sm">
                <pre className="whitespace-pre-wrap text-muted-foreground">{parsedCommand}</pre>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
