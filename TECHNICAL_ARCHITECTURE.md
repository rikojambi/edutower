# TECHNICAL ARCHITECTURE — EDU TOWER DEFENSE ARENA

## Stack
- Desktop runtime: Electron (main + preload + renderer)
- Game engine: Phaser 3 (renderer process)
- UI: HTML5/CSS3/Vanilla JS or TypeScript (renderer)
- DB: SQLite via `better-sqlite3` (main process) with IPC bridge
- Charts: Chart.js
- Audio: Web Audio API / Phaser sound
- Packaging: electron-builder (NSIS .exe)

## Process Model
- **Main (Electron main)**: window lifecycle, fullscreen toggles, file dialogs, asset file ops, SQLite access, backups, IPC handlers.
- **Preload**: exposes a minimal, validated API to renderer via `contextBridge` (e.g., `window.api.db.*`, `window.api.fs.*`, `window.api.dialog.*`).
- **Renderer**: UI screens + Phaser game. No direct Node/Electron APIs. All privileged ops go through preload API.

## High-Level Modules
1. `src/main/`
- `main.js` / `main.ts`: app bootstrap, BrowserWindow config (1920x1080 default, fullscreen toggle), IPC registration.
- `ipc/`: handlers for db, files, dialogs, settings, backups.
- `db/`: SQLite connection, migrations, repositories.
- `services/`: word import parser hooks, asset validation, backup/restore.

2. `src/preload/`
- `preload.js`: `contextBridge.exposeInMainWorld('api', {...})`.

3. `src/renderer/`
- `index.html`: root, loads UI + Phaser.
- `app/`: screen router (menu, teacher dashboard, question bank, asset manager, analytics, settings), shared UI components.
- `game/`: Phaser scenes (Boot, Preload, MenuScene, MapScene, BattleScene, UIScene, ResultScene), systems (waves, towers, enemies, projectiles, question gate, economy).
- `styles/`: global styles, IFP touch-friendly sizing.

4. `assets/`: bundled default assets (images/audio/video/data/templates).
5. `data/` (runtime): `edu_tda.sqlite`, user uploads under `data/uploads/...` (created at runtime).

## Data Flow (Question Gate)
1. Tower targets an enemy in range -> BattleScene pauses tactical flow for that shot.
2. Renderer requests a question: `api.db.getRandomQuestion(filters)`.
3. UI shows Question Modal (renderer). Player answers.
4. Renderer sends result to BattleScene -> if correct: spawn projectile -> apply damage on hit; if wrong: miss/fail feedback.
5. Answer log saved via `api.db.logAnswer(sessionId, payload)`.

## Storage Strategy
- SQLite file: `%APPDATA%/EDU TOWER DEFENSE ARENA/data/edu_tda.sqlite` (or app userData dir) to avoid write issues in Program Files.
- User uploads: `userData/data/uploads/{images,audio,video,docs}`.
- Bundled defaults copied to userData on first run if missing.

## Security & Validation
- Validate file types/sizes on import (images/audio/video/docx).
- Sanitize SVG if supported (or restrict SVG initially).
- IPC: allowlist channels, validate inputs in main.
- No remote code execution from content; treat question media as data.

## Performance Notes
- Use sprite sheets & texture atlases.
- Limit particle emitters; pool projectiles/enemies.
- Cap render FPS option if needed (default 60).
- Avoid large uncompressed audio; prefer ogg/mp3.

## Build/Run
- Dev: `npm run dev` (Electron + renderer dev server or direct load).
- Prod: `electron-builder` -> NSIS installer `.exe` (x64).