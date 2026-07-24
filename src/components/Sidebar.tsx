import { cn } from "../lib/utils";
import {
  Home,
  Download,
  Library,
  Sparkles,
  Settings,
  Play,
  FolderOpen,
} from "lucide-react";

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onOpenFolder?: (path: string) => Promise<void>;
}

const navItems = [
  { id: "home", label: "Home", icon: Home },
  { id: "downloads", label: "Downloads", icon: Download },
  { id: "library", label: "Library", icon: Library },
  { id: "ai", label: "AI Tools", icon: Sparkles },
  { id: "settings", label: "Settings", icon: Settings },
];

export function Sidebar({ currentPage, onNavigate, onOpenFolder }: SidebarProps) {
  return (
    <aside className="flex w-64 flex-col border-r border-border bg-card">
      <div className="flex h-14 items-center gap-2 px-4 border-b border-border">
        <Play className="h-6 w-6 fill-primary text-primary" />
        <span className="text-lg font-semibold tracking-tight">Pfingsten</span>
      </div>
      <nav className="flex-1 space-y-1 p-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                currentPage === item.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </nav>
      <div className="border-t border-border p-2">
        <button
          onClick={() => onOpenFolder?.("")}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
        >
          <FolderOpen className="h-4 w-4" />
          Open Output Folder
        </button>
      </div>
    </aside>
  );
}
