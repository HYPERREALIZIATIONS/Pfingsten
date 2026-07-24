use std::sync::Arc;
use tauri::Manager;

mod commands;
mod db;
mod models;
mod services;

use commands::*;
use db::DbPool;
use services::queue_manager::QueueManager;
use services::toolchain::ToolchainManager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            let app_data_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&app_data_dir)?;
            let db_path = app_data_dir.join("pfingsten.db");
            let pool = DbPool::new(&db_path)?;
            app.manage(pool);

            let toolchain = ToolchainManager::new(app_data_dir.clone());
            app.manage(Arc::new(toolchain));

            let queue = QueueManager::new(app.handle(), pool.clone());
            app.manage(Arc::new(queue));

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            metadata::fetch_metadata,
            metadata::fetch_playlist_metadata,
            download::start_download,
            download::pause_download,
            download::resume_download,
            download::cancel_download,
            queue::get_queue,
            queue::get_history,
            postprocess::trim_clip,
            postprocess::extract_audio,
            postprocess::convert_format,
            postprocess::embed_thumbnail,
            ai::summarize_video,
            ai::parse_natural_language_command,
            storage::get_library,
            storage::open_containing_folder,
            storage::delete_download,
            storage::rename_download,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
