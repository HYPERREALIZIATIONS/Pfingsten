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
            <div className="flex h-screen w-screen bg-background text-foreground">
              <Sidebar currentPage={page} onNavigate={setPage} onOpenFolder={openFolder} />
              <main className="flex-1 overflow-hidden">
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
