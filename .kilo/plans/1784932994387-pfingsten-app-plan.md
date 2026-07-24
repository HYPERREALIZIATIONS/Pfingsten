# Pfingsten — Cross-Platform Desktop Video Downloader

## Goal
Build a fast, clean, native-feeling desktop app for downloading videos from YouTube, TikTok, Instagram, Facebook, Bilibili, and 1700+ supported sites. Bundled AI features for summarization and natural-language post-processing.

## 1. Stack Decision
| Layer | Choice | Rationale |
|-------|--------|-----------|
| Runtime | **Tauri 2.x** | ~10 MB installer, OS WebView, native feel, proven in yt-dlp-tauri & HalalDL |
| Frontend | **React 18 + TypeScript + Vite** | Largest ecosystem, great DX |
| UI | **Tailwind CSS + shadcn/ui** | Rapid polished UI, built-in theme support |
| State | **Zustand** + **React Query** | Lightweight global state + server state for metadata |
| Backend | **Rust (tokio)** | Async process management, file I/O, FFI |
| Storage | **SQLite (rusqlite)** | Download history, presets, settings persistence |
| Download Engine | **yt-dlp** (app-managed toolchain) | Gold standard, 1700+ sites |
| Post-processing | **FFmpeg** (app-managed toolchain) | Merging, trimming, audio extraction, conversion |
| AI | **Cloud API primary (OpenAI-compatible)** + **Local optional (llama.cpp via `llama-cpp` crate)** | Fast cloud inference; local fallback for privacy |
| Browser Bridge | **Native Messaging Host** | Chrome/Edge/Firefox extension → app JSON protocol |

## 2. App-Managed Toolchain
- Bundle `yt-dlp`, `ffmpeg`, `ffprobe`, and `whisper` binaries per platform (win-x64, macos-arm64, macos-x64, linux-x64, linux-arm64).
- On first launch, verify binaries in `<app-data>/tools/<version>/`. If missing, download from GitHub Releases.
- Support "Local mode" where user points to own PATH binaries.
- Implement atomic tool switching: stage → verify SHA256 → activate. Never break existing downloads on failed updates.

## 3. Architecture

### Rust Backend (`src-tauri/src/`)
- **Process Manager**: Spawns `yt-dlp` with explicit argument arrays (no shell). Reads JSON output (`-J`) for metadata and `--dump-json` for progress. Uses `tokio::process::Command`.
- **Queue Engine**: `tokio::mpsc` channels. Configurable concurrency (default 2). State machine: Queued → Downloading → Processing → Complete / Failed / Paused / Cancelled.
- **Event Bus**: Emits `queue://updated` canonical snapshots after every state change to avoid UI flicker (per lessons from HalalDL).
- **FFmpeg Wrapper**: For post-processing: merge, trim (`-ss` input seeking + `-t` duration), audio extraction (`-vn -acodec copy`), subtitle burn-in, format conversion.
- **AI Module**: Cloud provider HTTP calls via `reqwest`. Local inference via `llama-cpp` crate loading GGUF models from user-selected path. Transcript generation via bundled `whisper` binary on extracted audio.
- **Storage**: `rusqlite` for `downloads`, `presets`, `settings`, `history`.
- **Native Messaging**: stdin/stdout JSON protocol with length-prefix framing. Manifests written to platform-standard locations on install.

### React Frontend (`src/`)
- **Pages**: Home (URL input + library), Downloads (queue), Library (browse/manage), AI Tools, Settings.
- **Components**: URL input with paste detection, video preview card, quality selector, format selector, queue item with progress bar, library grid/list, trim editor, AI chat interface.
- **Theme System**: CSS variables in `globals.css` for `background`, `foreground`, `card`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `border`, `ring`. `darkMode: "class"` in Tailwind. Custom `ThemeProvider` (no `next-themes` dependency) handling `light`/`dark`/`system` with localStorage persistence and `matchMedia` listener. Suppress hydration flash via initial class read.
- **State**: `Zustand` stores for `queue`, `library`, `settings`, `theme`. `React Query` for yt-dlp metadata fetching.

## 4. Feature Breakdown

### Core Download
- **URL Input**: Paste, drag-drop, browser extension, protocol handler (`pfingsten://`).
- **Metadata Fetch**: `yt-dlp -J --no-download`. Parse title, description, duration, thumbnail, formats, subtitles, chapters.
- **Quality Selection**: Best video+audio merged, best video-only, best audio-only, resolution presets (4K/1080p/720p/480p/audio-only).
- **Formats**: MP4 (default), MKV, WebM, MP3, M4A, Opus, FLAC.
- **Subtitles**: Auto-download vtt/srt/ass. Option to burn into video via FFmpeg.
- **Thumbnail**: Embed into MP4/MKV metadata via FFmpeg (`-i thumbnail.jpg -map 0 -c copy -disposition:0 attached_pic`).
- **Output Template**: Customizable filename template (`%(title)s.%(ext)s`, `%(channel)s/%(title)s.%(ext)s`, etc.).

### Queue & Library
- **Concurrent Downloads**: Configurable 1–8 parallel jobs. Pause/resume/cancel per job.
- **Progress**: Real-time speed, ETA, size downloaded/total, percentage.
- **Library View**: Grid (thumbnails) and list views. Sort by date, title, size, duration. Search/filter.
- **File Management**: Open containing folder, reveal in system file manager, rename, delete, open with default player.
- **History**: Persistent record of all downloads with metadata, status, path, size, date.

### Playlists & Batch
- **Playlist Support**: Detect playlist URLs. Show episode list with thumbnails. Select all/none/range. Quality applied to all.
- **Batch URLs**: Paste multiple URLs (one per line or detected from clipboard). Add all to queue.
- **Channels**: Subscribe to channels (store channel ID). Quick-add new videos from subscribed channels.

### Post-Processing
- **Trim Clip**: Start/end time inputs with millisecond precision. Uses FFmpeg input seeking (`-ss` before `-i`) for fast, frame-accurate cuts.
- **Audio Extract**: One-click audio-only download or post-download extraction.
- **Convert**: Transcode to MP4/H.264, MP3, Opus via FFmpeg.
- **Merge**: Combine best video + best audio when site splits them.

### Browser Extension
- **Manifest**: V3 for Chrome/Edge, V2 for Firefox.
- **Content Script**: Detect video URLs on supported pages.
- **Popup**: "Send to Pfingsten" button. Context menu item on links.
- **Native Host**: JSON protocol on stdin/stdout. App auto-focuses on receive.

### AI Features
- **Video Summary**: Extract audio → Whisper transcript → LLM summary. Supports cloud API (OpenAI/Anthropic/Ollama) and local GGUF via `llama-cpp`.
- **Natural Language Editor**: Parse user intent ("cut first 30 seconds", "convert to mp3", "resize to 720p", "extract audio", "remove silence"). Map to FFmpeg command generation. Execute with preview.
- **Providers**: Settings for OpenAI, Anthropic, Groq, Ollama (local). Configurable API keys, base URLs, models.
- **Transcript**: Searchable transcript panel with timestamps. Click to seek (future: custom player).

### Settings
- **General**: Output folder, theme (Light/Dark/System), language, auto-start, minimize to tray.
- **Downloads**: Default quality, format, concurrent limit, speed limit, proxy, cookies (Netscape txt or browser header).
- **Post-Processing**: Auto-merge formats, auto-embed thumbnail, auto-convert subtitle, custom FFmpeg args.
- **AI**: Provider selection, API keys, model choice, local model path, auto-summarize toggle.
- **Browser**: Extension install helper, protocol handler toggle, cookie import helper.
- **Tools**: Update yt-dlp/ffmpeg/whisper individually, view versions, verify checksums, switch local/managed.

## 5. Security & Privacy
- **Local-first**: No account, no telemetry, no cloud sync unless user configures AI API.
- **URL Sanitization**: All URLs logged only after sanitization. Never log secrets.
- **Path Validation**: Download paths restricted to user-selected base directory + subdirectories.
- **Process Isolation**: yt-dlp/FFmpeg spawned with explicit args. No shell injection.
- **Cookie Storage**: Encrypted at rest on Windows (DPAPI) / macOS (Keychain) / Linux (libsecret). Optional plain-text for simplicity.
- **Extension Trust**: Extension ID pinned in native host manifest.

## 6. File Layout
```
pfingsten/
├── src/
│   ├── components/
│   │   ├── ui/                 # shadcn/ui components
│   │   ├── QueueItem.tsx
│   │   ├── VideoPreview.tsx
│   │   ├── QualitySelector.tsx
│   │   ├── LibraryView.tsx
│   │   ├── TrimEditor.tsx
│   │   ├── AIChat.tsx
│   │   └── ThemeToggle.tsx
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── Downloads.tsx
│   │   ├── Library.tsx
│   │   ├── AI.tsx
│   │   └── Settings.tsx
│   ├── stores/
│   │   ├── queue.ts
│   │   ├── library.ts
│   │   └── settings.ts
│   ├── lib/
│   │   ├── utils.ts
│   │   ├── tauri.ts
│   │   └── theme.ts
│   ├── App.tsx
│   └── main.tsx
├── src-tauri/
│   ├── src/
│   │   ├── main.rs
│   │   ├── commands/
│   │   │   ├── download.rs
│   │   │   ├── metadata.rs
│   │   │   ├── queue.rs
│   │   │   ├── postprocess.rs
│   │   │   ├── ai.rs
│   │   │   ├── storage.rs
│   │   │   └── native_host.rs
│   │   ├── models/
│   │   │   ├── download.rs
│   │   │   └── settings.rs
│   │   ├── services/
│   │   │   ├── ytdlp.rs
│   │   │   ├── ffmpeg.rs
│   │   │   ├── queue_manager.rs
│   │   │   ├── toolchain.rs
│   │   │   ├── whisper.rs
│   │   │   └── ai.rs
│   │   └── db.rs
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   ├── capabilities/
│   │   └── default.json
│   └── tools/                  # Bundled binary stubs
├── browser-extension/
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.js
│   └── background.js
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── vite.config.ts
└── README.md
```

## 7. Dependencies
### Frontend
- `react`, `react-dom`, `typescript`, `vite`, `@vitejs/plugin-react`
- `@tauri-apps/api`, `@tauri-apps/plugin-shell`, `@tauri-apps/plugin-dialog`, `@tauri-apps/plugin-notification`, `@tauri-apps/plugin-clipboard-manager`
- `tailwindcss`, `postcss`, `autoprefixer`
- `@shadcn/ui` components via CLI
- `zustand`, `@tanstack/react-query`
- `lucide-react`, `clsx`, `tailwind-merge`

### Rust
- `tauri`, `tauri-plugin-shell`, `tauri-plugin-dialog`, `tauri-plugin-notification`, `tauri-plugin-clipboard-manager`
- `tokio` (full features, macros)
- `serde`, `serde_json`
- `rusqlite`, `thiserror`, `anyhow`
- `reqwest` (JSON + streaming)
- `dirs`, `uuid`, `sha2`, `base64`
- `llama-cpp` (optional, for local AI)
- `zip`, `tar`, `flate2` (for toolchain extraction)

## 8. Implementation Order
1. **Scaffold**: Tauri 2 + React + TypeScript + Vite + Tailwind + shadcn/ui. Verify build on all 3 platforms.
2. **Theme System**: CSS variables, custom provider, toggle, dark/light/system with no hydration flash.
3. **Toolchain Manager**: Download & verify yt-dlp + ffmpeg binaries. Settings UI.
4. **Metadata Fetching**: Rust command calling `yt-dlp -J`. Parse formats, thumbnails, subtitles. Preview UI.
5. **Basic Download**: Single URL, quality selection, progress events, completion.
6. **Queue Engine**: Concurrent downloads, pause/resume/cancel, state machine, canonical snapshots.
7. **Library & History**: SQLite schema, grid/list views, search, file management.
8. **Playlists & Batch**: Playlist parsing, episode selection, bulk add.
9. **Post-Processing**: FFmpeg trim, audio extract, convert, thumbnail embed, subtitle merge.
10. **Browser Extension**: Native messaging host, Chrome manifest, popup, context menu.
11. **AI Features**: Cloud provider abstraction, local llama.cpp integration, whisper transcript, summarization prompt, natural-language command parser.
12. **Polish**: System tray, global shortcuts, auto-start, notifications, installer signing.

## 9. Validation
- **Unit Tests**: Rust `cargo test` for queue state machine, metadata parsing, toolchain verification.
- **Frontend Tests**: Vitest + Testing Library for critical UI flows (add URL, pause download, theme toggle).
- **E2E**: Manual flows on Windows 11, macOS 14+, Ubuntu 22.04+.
- **Lint/Typecheck**: `npm run lint`, `npm run typecheck`, `cargo clippy`, `cargo fmt`.

## 10. Risks
- **yt-dlp site breakage**: Mitigated by app-managed auto-update toolchain.
- **FFmpeg bundle size**: Static binaries add ~30 MB. Acceptable for desktop downloader.
- **Local AI hardware requirements**: Make local models optional; cloud APIs are the default path.
- **Native messaging registry/manifest quirks**: Extension installer helper writes registry keys / JSON manifests per platform.
- **Copyright / ToS**: App is a generic tool; user responsible for compliance. No streaming bypass logic beyond what yt-dlp provides.

---

*Plan ready for implementation. Requires a Tauri-capable agent for source-code execution.*
