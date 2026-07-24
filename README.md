# Pfingsten

A fast, beautiful, cross-platform desktop app for downloading videos from YouTube, TikTok, Instagram, Facebook, Bilibili, and 1700+ supported sites.

## Portable Desktop Executable

Pfingsten is a **portable desktop application**. You can:

- **Run from USB drive**: Copy the entire app folder to a USB stick and run it anywhere
- **No installation required**: Extract and run - no installer, no admin rights needed
- **Self-contained**: Downloads (yt-dlp, FFmpeg, Whisper) are stored alongside the app in portable mode
- **Cross-platform**: Single codebase, native builds for Windows, macOS, and Linux

### Portable Mode

Enable portable mode by either:
1. Setting the `PORTABLE=1` environment variable before launching
2. Creating an empty file named `portable` in the app data directory

In portable mode:
- Database is stored next to the executable
- Downloaded tools (yt-dlp, FFmpeg, Whisper) are stored in a `tools/` folder relative to the executable
- All data stays with the app - perfect for USB drives

## Releases

GitHub Actions automatically builds and releases Pfingsten for all platforms when you push a version tag.

### Creating a Release

```bash
# Tag a new version
git tag v0.1.0
git push origin v0.1.0

# Or trigger manually from GitHub Actions UI
```

### Downloading Releases

1. Go to the [Releases page](https://github.com/your-username/pfingsten/releases)
2. Download the appropriate file for your platform:

| Platform | File | Description |
|----------|------|-------------|
| **Windows** | `Pfingsten-Setup-0.1.0.exe` | NSIS installer (per-user, no admin required) |
| **Windows** | `Pfingsten-Portable-0.1.0.exe` | Portable executable, no installation |
| **macOS** | `Pfingsten_0.1.0_aarch64.dmg` | Apple Silicon (M1/M2/M3) |
| **macOS** | `Pfingsten_0.1.0_x64.dmg` | Intel Macs |
| **Linux** | `Pfingsten_0.1.0_amd64.AppImage` | Universal Linux binary |
| **Linux** | `Pfingsten_0.1.0_amd64.deb` | Debian/Ubuntu package |
| **Linux** | `Pfingsten_0.1.0_x86_64.rpm` | Fedora/RHEL package |

### Building Locally

```bash
# Install dependencies
npm install

# Development mode
npm run tauri dev

# Build for current platform
npm run tauri build

# Build portable version (Windows)
$env:PORTABLE="1"; npm run tauri build

# Build for all platforms (requires Rust targets)
./scripts/build.sh
```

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
- **Tailwind CSS** + shadcn/ui components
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
├── scripts/              # Build scripts
└── package.json
```

## License

MIT
