#!/bin/bash
set -e

echo "Building Pfingsten for all platforms..."

# Build for current platform
npm run tauri build

echo ""
echo "Build complete!"
echo "Output: src-tauri/target/release/bundle/"
