# Atelier Lily Pink — Interactive 3D Floral Care Web App

Production-ready, offline-capable PWA built with vanilla ES modules, Three.js r170, Blender PBR `.glb` botanical assets, Liquid Glass UI, Mode Redup (candlelight night theme), built-in full-track audio player, and optional Vercel Serverless Functions.

## Architecture
- **Frontend SPA (5 Rooms):** `index.html`, `styles.css`, `app.js`, `config.js`
  - **Beranda:** 4K Stargazer Lily hero editorial card, mood check-in, direct 5-letter shortcut, quick-hug counter, and Liquid Glass music dock.
  - **Main:** 3 interactive canvas & WebGL studios (`games.js`, `bouquet-3d.js`, `puzzle.js`).
  - **Chat:** Warm LDR auto-reply companion with timestamps, quick-reply swipe strip, WhatsApp fallback, and interactive Polaroid lightbox.
  - **Hadiah:** Champagne-rose Spin Wheel (`Roda Manja`), Retina DPR scratchable coupons (`Kupon Rahasia`), and 5 love letters + secret unlocked letter.
  - **Manja:** Guided 4-2-6 breathing orb with haptics, long-distance hug pad, Day-1 gentle self-care checklist, and cramp-level WhatsApp care requester.
- **Built-In Full-Track Audio & Night Comfort:**
  - 3 full local MP3 tracks (`assets/young-and-beautiful.mp3`, `assets/salvatore.mp3`, `assets/nothing.mp3`) with smooth fade-in on entry, seek bar, volume slider, Sleep Timer (`15m` / `30m`), and 2-way mutual exclusion with ambient rain sound.
  - **Mode Redup (`body.is-dim`):** Warm candlelight velvet-rose dark theme with auto-night default (`20:00–05:00`) and full canvas/WebGL synchronization.
- **Unified Persistence Store:** `store.js` (versioned `localStorage` schema v2 with automatic migration, persistent chat history, self-care checklist, theme preference, saved custom 3D bouquet drafts, and optional telemetry hook).
- **3 Interactive Game Engines:**
  - `games.js` — *Tangkap Lily* (60fps Canvas 2D arcade with Blender Cycles sprites, 3 waves, shield & fever magnet, and moonlit Mode Redup conservatory backdrop).
  - `bouquet-3d.js` — *Rangkai Buket* (Three.js r170 PBR florist studio with 6 sculpted Blender `.glb` models, 360° orbit, interactive dome placement, HD PNG export, & persistent draft auto-save).
  - `puzzle.js` — *Puzzle Kenangan* (Authentic interlocking cubic-Bezier open-tabletop jigsaw engine, customizable `3×3`–`20×10` / 9–200 pieces including 150 & 200-piece rectangular boards, neighbor-to-neighbor cluster snapping, zoom up to 280%, native mobile scroll passthrough, and offscreen sprite caching).
- **PWA & Offline Caching:** `manifest.webmanifest`, `sw.js` (with HTTP 206 `Range` audio passthrough), `assets/app-icon.svg`.
- **Serverless API (Vercel):** `api/health.js` (`GET`/`HEAD`), `api/care-log.js` (`POST` with payload-size guard & timeout-protected optional `DISCORD_WEBHOOK_URL` / `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`).
- **Deployment Configs:** `vercel.json`, `netlify.toml`, `robots.txt`.

## Local Verification & Preview
```bash
npm run verify
npm run serve
```
Open `http://127.0.0.1:8765` (append `?edit=1` to open the sender personalization modal).
