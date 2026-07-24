import { open } from "@tauri-apps/plugin-shell";
import { invoke } from "@tauri-apps/api/core";

export async function openFolder(path: string) {
  await invoke("open_containing_folder", { path });
}
