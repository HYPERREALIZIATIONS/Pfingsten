import { invoke } from "@tauri-apps/api/core";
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
      const entries = await invoke<HistoryEntry[]>("get_library");
      set({ entries });
    } catch (e) {
      console.error("Failed to fetch library", e);
    }
  },
  deleteEntry: async (id) => {
    await invoke("delete_download", { id });
    set((state) => ({ entries: state.entries.filter((e) => e.id !== id) }));
  },
  renameEntry: async (id, newName) => {
    await invoke("rename_download", { id, newName });
    await get().fetchLibrary();
  },
  openFolder: async (path) => {
    await invoke("open_containing_folder", { path });
  },
}));
