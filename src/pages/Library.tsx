import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { HistoryEntry } from "../types";
import { useLibraryStore } from "../stores/library";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Search, Grid3x3, List, FolderOpen, Trash2, Edit3, Play } from "lucide-react";

export function Library() {
  const { entries, fetchLibrary, deleteEntry, renameEntry, openFolder } = useLibraryStore();
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"list" | "grid">("grid");

  useEffect(() => {
    fetchLibrary();
  }, [fetchLibrary]);

  const filtered = entries.filter((e) =>
    (e.title || e.url).toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (id: string) => {
    if (confirm("Delete this file and remove from library?")) {
      await deleteEntry(id);
    }
  };

  const handleRename = async (id: string) => {
    const newName = prompt("Enter new file name:");
    if (newName) {
      await renameEntry(id, newName);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-auto p-8">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="flex items-center justify-between animate-fade-in">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Library</h1>
            <p className="text-muted-foreground mt-1">Browse and manage your downloads</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search library..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 w-64 h-10"
              />
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setView("list")}
                className={view === "list" ? "bg-white/10" : ""}
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setView("grid")}
                className={view === "grid" ? "bg-white/10" : ""}
              >
                <Grid3x3 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <Card className="glass-card animate-scale-in">
            <CardContent className="p-12 text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/5 border border-white/5">
                <FolderOpen className="h-8 w-8 text-muted-foreground" />
              </div>
              <div>
                <p className="text-lg font-medium text-foreground">No downloads yet</p>
                <p className="text-sm text-muted-foreground mt-1">Start by adding a URL on the Home page.</p>
              </div>
            </CardContent>
          </Card>
        ) : view === "list" ? (
          <div className="space-y-2">
            {filtered.map((entry, index) => (
              <Card
                key={entry.id}
                className="glass-card card-hover animate-slide-up"
                style={{ animationDelay: `${index * 30}ms` }}
              >
                <CardContent className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 shrink-0">
                      <Play className="h-4 w-4 text-purple-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{entry.title || entry.url}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {entry.status} • {entry.size || "?"} • {entry.created_at}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {entry.output_path && (
                      <Button size="sm" variant="ghost" onClick={() => openFolder(entry.output_path!)} className="h-9 w-9 p-0">
                        <FolderOpen className="h-4 w-4" />
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => handleRename(entry.id)} className="h-9 w-9 p-0">
                      <Edit3 className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(entry.id)} className="h-9 w-9 p-0 text-red-400 hover:text-red-300">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((entry, index) => (
              <Card
                key={entry.id}
                className="glass-card card-hover overflow-hidden animate-scale-in group"
                style={{ animationDelay: `${index * 30}ms` }}
              >
                <CardContent className="p-0">
                  <div className="aspect-video bg-gradient-to-br from-purple-500/10 to-indigo-500/10 flex items-center justify-center relative overflow-hidden">
                    <Play className="h-12 w-12 text-purple-400/40 group-hover:scale-110 transition-transform" />
                    <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div className="p-4">
                    <p className="font-medium truncate text-sm">{entry.title || entry.url}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {entry.status} • {entry.size || "?"}
                    </p>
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
