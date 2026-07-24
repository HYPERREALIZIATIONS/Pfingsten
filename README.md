# Pfingsten

A fast, beautiful, cross-platform desktop app for downloading videos from YouTube, TikTok, Instagram, Facebook, Bilibili, and 1700+ supported sites.

## Features

- **Multi-site downloads**: YouTube, TikTok, Instagram, Facebook, Bilibili, Twitter/X, and more via yt-dlp
- **Clean library view**: Browse, search, and manage your downloads
- **Concurrent queue**: Download multiple videos at once with pause/resume/cancel
- **Batch & playlists**: Download entire playlists or batch URLs
- **Quality selection**: 4K, 1080p, 720p, 480p, audio-only, and custom formats
- **Post-processing**: Trim clips, extract audio, convert formats, embed thumbnails, merge subtitles via FFmpeg
- **AI features**: Summarize videos and edit with natural language commands
- **Browser extension**: Chrome, Edge, and Firefox extension for one-click link sending
- **Themes**: Light, dark, and system preference
- **Privacy-first**: Local-only, no accounts, no telemetry

## Tech Stack

- **Tauri 2** + **React 18** + **TypeScript** + **Vite**
- **Tailwind CSS** + **shadcn/ui**
- **Rust** backend with **tokio**, **rusqlite**, **reqwest**
- **yt-dlp** + **FFmpeg** + **Whisper** as managed tools

## Getting Started

### Prerequisites

- Node.js 20+
- Rust stable (with platform toolchain)
- Tauri CLI: `npm install -g @tauri-apps/cli`

### Development

```bash
npm install
npm run tauri dev
```

### Build

```bash
npm run tauri build
```

## Project Structure

```
pfingsten/
├── src/
│   ├── components/       # React UI components
│   ├── pages/            # App pages
│   ├── stores/           # Zustand state
│   ├── lib/              # Utilities and theme
│   ├── App.tsx
│   └── main.tsx
├── src-tauri/
│   ├── src/
│   │   ├── commands/     # Tauri IPC handlers
│   │   ├── services/     # yt-dlp, FFmpeg, AI, queue
│   │   ├── models/       # Data structures
│   │   └── main.rs
│   ├── Cargo.toml
│   └── tauri.conf.json
├── browser-extension/    # Chrome/Edge/Firefox extension
└── package.json
```

## License

MIT
