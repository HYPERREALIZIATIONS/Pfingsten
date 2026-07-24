import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Sparkles, Wand2, MessageSquare, ArrowRight, Copy, Check } from "lucide-react";

export function AI() {
  const [videoId, setVideoId] = useState("");
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [command, setCommand] = useState("");
  const [parsedCommand, setParsedCommand] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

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

  const copyToClipboard = () => {
    if (parsedCommand) {
      navigator.clipboard.writeText(parsedCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-auto p-8">
      <div className="mx-auto w-full max-w-3xl space-y-8">
        {/* Header */}
        <div className="text-center space-y-4 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-medium">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Tools
          </div>
          <h1 className="text-4xl font-bold tracking-tight">
            <span className="bg-gradient-to-r from-purple-400 via-indigo-400 to-violet-400 bg-clip-text text-transparent">
              Intelligent Editing
            </span>
          </h1>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Summarize videos and use natural language to edit your downloads with AI.
          </p>
        </div>

        {/* Video Summary */}
        <Card className="glass-card animate-slide-up" style={{ animationDelay: "100ms" }}>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20">
                <MessageSquare className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <CardTitle>Video Summary</CardTitle>
                <p className="text-sm text-muted-foreground mt-0.5">Generate AI-powered summaries of any video</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-3">
              <Input
                placeholder="Enter video ID or URL"
                value={videoId}
                onChange={(e) => setVideoId(e.target.value)}
                className="flex-1"
              />
              <Button onClick={handleSummarize} disabled={loading || !videoId}>
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Summarizing...
                  </div>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Summarize
                  </>
                )}
              </Button>
            </div>
            {summary && (
              <div className="rounded-xl border border-white/5 bg-white/5 p-5 space-y-3 animate-scale-in">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-purple-400 animate-pulse" />
                  <p className="text-sm font-semibold text-purple-400">Summary</p>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{summary}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Natural Language Editor */}
        <Card className="glass-card animate-slide-up" style={{ animationDelay: "200ms" }}>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
                <Wand2 className="h-5 w-5 text-indigo-400" />
              </div>
              <div>
                <CardTitle>Natural Language Editor</CardTitle>
                <p className="text-sm text-muted-foreground mt-0.5">Describe what you want to do in plain English</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-white/5 bg-white/5 p-4">
              <p className="text-xs text-muted-foreground mb-2 font-medium uppercase tracking-wider">Try saying:</p>
              <div className="flex flex-wrap gap-2">
                {["Cut the first 30 seconds", "Convert to mp3", "Resize to 720p", "Extract audio"].map((example) => (
                  <button
                    key={example}
                    onClick={() => setCommand(`"${example}"`)}
                    className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/5 text-xs text-muted-foreground hover:text-foreground hover:border-white/10 transition-all"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-3">
              <Input
                placeholder='e.g. "cut the first 30 seconds and convert to mp3"'
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                className="flex-1"
              />
              <Button onClick={handleParseCommand} disabled={!command}>
                <ArrowRight className="h-4 w-4 mr-2" />
                Parse
              </Button>
            </div>
            {parsedCommand && (
              <div className="rounded-xl border border-white/5 bg-white/5 p-5 relative animate-scale-in">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-indigo-400">Parsed Command</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={copyToClipboard}
                    className="h-8 w-8 p-0"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
                <pre className="text-sm text-muted-foreground whitespace-pre-wrap font-mono">{parsedCommand}</pre>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
