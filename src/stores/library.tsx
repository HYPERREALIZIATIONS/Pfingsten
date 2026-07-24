import { create } from "zustand";
import { HistoryEntry } from "../types";

interface LibraryState {
  entries: HistoryEntry[];
  fetchLibrary: () => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  renameEntry: (id: string, newName: string) => Promise<void>;
  openFolder: (path: string) => Promise<void>;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  entries: [],
  fetchLibrary: async () => {
    try {
      const entries = await (window as any).__TAURI__?.invoke?.("get_library") || [];
      set({ entries });
    } catch (e) {
      console.error("Failed to fetch library", e);
    }
  },
  deleteEntry: async (id) => {
    await (window as any).__TAURI__?.invoke?.("delete_download", { id });
    set((state) => ({ entries: state.entries.filter((e) => e.id !== id) }));
  },
  renameEntry: async (id, newName) => {
    await (window as any).__TAURI__?.invoke?.("rename_download", { id, newName });
    await get().fetchLibrary();
  },
  openFolder: async (path) => {
    await (window as any).__TAURI__?.invoke?.("open_containing_folder", { path });
  },
}));

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
