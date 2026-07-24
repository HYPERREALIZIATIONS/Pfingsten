import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { HistoryEntry } from "../types";
import { useLibraryStore } from "../stores/library";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";

export function Library() {
  const { entries, fetchLibrary, deleteEntry, renameEntry, openFolder } = useLibraryStore();
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"list" | "grid">("list");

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
    <div className="flex h-full flex-col overflow-auto p-6">
      <div className="mx-auto w-full max-w-5xl space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Library</h1>
          <div className="flex gap-2">
            <Input
              placeholder="Search library..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64"
            />
            <Button variant="outline" onClick={() => setView(view === "list" ? "grid" : "list")}>
              {view === "list" ? "Grid" : "List"}
            </Button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              No downloads yet. Start by adding a URL on the Home page.
            </CardContent>
          </Card>
        ) : view === "list" ? (
          <div className="space-y-2">
            {filtered.map((entry) => (
              <Card key={entry.id}>
                <CardContent className="flex items-center justify-between p-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{entry.title || entry.url}</p>
                    <p className="text-xs text-muted-foreground">
                      {entry.status} • {entry.size || "?"} • {entry.created_at}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    {entry.output_path && (
                      <Button size="sm" variant="ghost" onClick={() => openFolder(entry.output_path!)}>
                        Open
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => handleRename(entry.id)}>
                      Rename
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => handleDelete(entry.id)}>
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((entry) => (
              <Card key={entry.id} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="aspect-video bg-muted flex items-center justify-center">
                    <span className="text-xs text-muted-foreground">No thumbnail</span>
                  </div>
                  <div className="p-3">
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
