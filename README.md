# Kago Play — 3D Spatial Movie & TV Discovery + Media Player

Kago Play is a dark-mode cinematic Movie & TV Discovery and Media Player built with React, TypeScript, Tailwind CSS, Three.js, and HLS.js.

## Features
- **3D Spatial Hero & Coverflow Stage**: Three.js ambient cinema aperture backdrop (`SpatialCinemaStage`) paired with an interactive 3D perspective poster deck and 3D tilt cards.
- **Live Trending Movies & TV**: Pulls live trending charts, official `.m4v` previews (Apple iTunes RSS), full TV season/episode guides and cast profiles (TVMaze), live Internet Archive public-domain movies, and optional TMDB API integration.
- **Automatic Multi-Mirror Failover**: Streams and offline downloads automatically rotate across backup mirrors if any link fails or times out.
- **Custom HTML5 / HLS.js Player**: Supports 0.5x–2x speed, quality/mirror selector, `.vtt`/`.srt` subtitle upload & styling, and local video files.
- **Zero-Friction Local Storage & Offline Library**: Watchlist (with JSON export/import and shareable link), Continue Watching progress, and IndexedDB offline video downloads.

## Connect to a New GitHub Repository & Build Your Android APK

This project includes a ready-to-run Capacitor Android configuration (`capacitor.config.json`) and a GitHub Actions workflow (`.github/workflows/build-android-apk.yml`) that compiles an installable **`KagoPlay-Android.apk`** automatically on every push to `main`.

### Option A: 1-Click Export from Google AI Studio
1. Click **Save to GitHub** in the top toolbar of AI Studio and create a new repository (for example `kago-play`).
2. Open your new GitHub repository and click the **Actions** tab.
3. Wait ~2–3 minutes for **Build Android APK** to complete (or click **Run workflow**).
4. Open the completed run and download **`KagoPlay-Android-APK`** from the **Artifacts** section.
5. Unzip and transfer `KagoPlay-Android.apk` to your Android phone, tap it, and install (allow "Install unknown apps" if prompted).

### Option B: Push Manually via Git CLI
```bash
git init
git add .
git commit -m "Initial Kago Play 3D app and Android APK workflow"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/kago-play.git
git push -u origin main
```

### Local Development
```bash
npm install
npm run dev
```
