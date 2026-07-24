use std::io::{BufRead, BufReader, Write};
use std::process::{ChildStdin, ChildStdout, Command, Stdio};
use tauri::Emitter;

pub async fn handle_native_message(window: tauri::Window) -> Result<(), String> {
    let stdin = std::io::stdin();
    let stdout = std::io::stdout();
    let mut stdout = stdout.lock();
    let mut reader = BufReader::new(stdin.lock());

    loop {
        let mut len_buf = [0u8; 4];
        if reader.read_exact(&mut len_buf).is_err() {
            break;
        }
        let len = u32::from_le_bytes(len_buf) as usize;
        let mut msg_buf = vec![0u8; len];
        reader.read_exact(&mut msg_buf).map_err(|e| e.to_string())?;

        let msg: serde_json::Value = serde_json::from_slice(&msg_buf).map_err(|e| e.to_string())?;
        let url = msg.get("url").and_then(|v| v.as_str()).unwrap_or("");
        if !url.is_empty() {
            let _ = window.emit("native-message", msg);
        }
    }
    Ok(())
}
