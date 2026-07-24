#!/usr/bin/env pwsh
param(
    [switch]$Portable,
    [switch]$AllPlatforms
)

if ($Portable) {
    $env:PORTABLE = "1"
    Write-Host "Building portable version..." -ForegroundColor Cyan
} else {
    Write-Host "Building installer version..." -ForegroundColor Cyan
}

if ($AllPlatforms) {
    Write-Host "Building for all platforms..." -ForegroundColor Yellow
    npm run tauri build -- --target x86_64-pc-windows-msvc
    npm run tauri build -- --target x86_64-apple-darwin
    npm run tauri build -- --target aarch64-apple-darwin
    npm run tauri build -- --target x86_64-unknown-linux-gnu
} else {
    npm run tauri build
}

Write-Host ""
Write-Host "Build complete!" -ForegroundColor Green
Write-Host "Output: src-tauri/target/release/bundle/"
