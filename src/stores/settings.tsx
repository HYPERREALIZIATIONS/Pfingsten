import { create } from "zustand";
import { AppSettings } from "../types";

interface SettingsState {
  settings: AppSettings;
  updateSettings: (updates: Partial<AppSettings>) => void;
  loadSettings: () => Promise<void>;
}

const defaultSettings: AppSettings = {
  output_dir: undefined,
  default_quality: "best",
  default_format: "mp4",
  concurrent_downloads: 2,
  speed_limit: undefined,
  theme: "system",
  language: "en",
  proxy: undefined,
  cookies_path: undefined,
  embed_thumbnail: true,
  auto_convert_subtitles: false,
  auto_start: false,
  minimize_to_tray: true,
};

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: defaultSettings,
  updateSettings: (updates) =>
    set((state) => ({
      settings: { ...state.settings, ...updates },
    })),
  loadSettings: async () => {
    try {
      const stored = localStorage.getItem("pfingsten-settings");
      if (stored) {
        const parsed = JSON.parse(stored) as AppSettings;
        set({ settings: { ...defaultSettings, ...parsed } });
      }
    } catch (e) {
      console.error("Failed to load settings", e);
    }
  },
}));

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
