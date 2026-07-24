import { invoke } from "@tauri-apps/api/core";
import { create } from "zustand";
import { DownloadJob } from "../types";

interface QueueState {
  jobs: DownloadJob[];
  addJob: (job: Omit<DownloadJob, "id"> & { id: string }) => void;
  updateJob: (id: string, updates: Partial<DownloadJob>) => void;
  removeJob: (id: string) => void;
}

export const useQueueStore = create<QueueState>((set) => ({
  jobs: [],
  addJob: (job) => set((state) => ({ jobs: [...state.jobs, job as DownloadJob] })),
  updateJob: (id, updates) =>
    set((state) => ({
      jobs: state.jobs.map((j) => (j.id === id ? { ...j, ...updates } : j)),
    })),
  removeJob: (id) =>
    set((state) => ({
      jobs: state.jobs.filter((j) => j.id !== id),
    })),
}));
