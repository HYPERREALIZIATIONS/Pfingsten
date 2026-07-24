import { cn } from "../lib/utils";
import { Home, Download, Library, Sparkles, Settings, FolderOpen } from "lucide-react";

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
    <aside className="relative z-20 flex w-64 flex-col border-r border-white/5 bg-white/[0.02] backdrop-blur-xl">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 px-5 border-b border-white/5">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl blur-sm opacity-75" />
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600">
            <svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        <div>
          <h1 className="text-base font-bold tracking-tight bg-gradient-to-r from-purple-400 to-indigo-400 bg-clip-text text-transparent">
            Pfingsten
          </h1>
          <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Video Downloader</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={cn(
                "nav-item w-full",
                isActive ? "active" : "text-muted-foreground"
              )}
            >
              <div className={cn(
                "flex items-center justify-center rounded-lg transition-colors",
                isActive ? "text-purple-400" : "text-muted-foreground"
              )}>
                <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className={cn(isActive && "text-foreground")}>{item.label}</span>
              {isActive && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(139,92,246,0.5)]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="p-3 border-t border-white/5">
        <button
          onClick={() => onOpenFolder?.("")}
          className="nav-item w-full text-muted-foreground hover:text-foreground"
        >
          <FolderOpen className="h-[18px] w-[18px]" />
          <span>Open Output Folder</span>
        </button>
      </div>
    </aside>
  );
}
