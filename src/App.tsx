import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { openFolder } from "./lib/tauri";
import { ThemeProvider } from "./lib/theme";
import { QueueProvider } from "./stores/queue";
import { LibraryProvider } from "./stores/library";
import { SettingsProvider } from "./stores/settings";
import { Sidebar } from "./components/Sidebar";
import { Home } from "./pages/Home";
import { Downloads } from "./pages/Downloads";
import { Library } from "./pages/Library";
import { AI } from "./pages/AI";
import { SettingsPage } from "./pages/Settings";

type Page = "home" | "downloads" | "library" | "ai" | "settings";

function App() {
  const [page, setPage] = useState<Page>("home");

  useEffect(() => {
    const handleDeepLink = async () => {
      try {
        const url = await window.__TAURI__.window.getCurrent().url();
        if (url.protocol === "pfingsten:") {
          const params = new URLSearchParams(url.search);
          const videoUrl = params.get("url");
          if (videoUrl) {
            setPage("home");
          }
        }
      } catch (e) {
        // Not in Tauri context or deep link not available
      }
    };
    handleDeepLink();

    const unlisten = listen("native-message", (event) => {
      const payload = event.payload as { url?: string };
      if (payload.url) {
        setPage("home");
      }
    });
    return () => {
      unlisten.then((fns) => fns.forEach((fn) => fn()));
    };
  }, []);

  return (
    <ThemeProvider>
      <SettingsProvider>
        <QueueProvider>
          <LibraryProvider>
            <div className="relative flex h-screen w-screen bg-background text-foreground overflow-hidden">
              {/* Animated background orbs */}
              <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-float" />
                <div className="absolute top-1/2 -left-40 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl animate-float delay-200" style={{ animationDelay: "2s" }} />
                <div className="absolute -bottom-40 right-1/4 w-96 h-96 bg-violet-500/20 rounded-full blur-3xl animate-float delay-400" style={{ animationDelay: "4s" }} />
              </div>

              <Sidebar currentPage={page} onNavigate={setPage} onOpenFolder={openFolder} />
              <main className="relative z-10 flex-1 overflow-hidden">
                {page === "home" && <Home onNavigateDownloads={() => setPage("downloads")} />}
                {page === "downloads" && <Downloads />}
                {page === "library" && <Library />}
                {page === "ai" && <AI />}
                {page === "settings" && <SettingsPage />}
              </main>
            </div>
          </LibraryProvider>
        </QueueProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}

export default App;
