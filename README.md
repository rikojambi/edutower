# EDU Tower Defense Arena (Offline, IFP)

Game Tower Defense edukatif offline untuk SMP/SMA/SMK (Electron + Phaser 3 + SQLite).

## Menjalankan (dev)
```bash
npm install
npm start
```

Jika Electron error saat start:
- Hapus `node_modules`, jalankan `npm install` lagi.
- Jika perlu: `npm install electron@30 --save-dev`

## Status fitur (implementasi bertahap)
- Phase 1: menu, fullscreen toggle, Phaser canvas.
- Phase 2: Battle Stage 1 dasar, pertanyaan sebelum tembakan (benar=kena, salah=meleset), simpan sesi/hasil ke SQLite (userData).
- Phase 3 (parsial): koin, pasang tower (klik map), upgrade tower (klik tower), 8 tower dari seed DB, panel pilih tower in-game.
- Phase 4 (parsial): 10 stage data + Quick Battle, Endless Defense (menu utama) dasar.
- Analytics: ringkasan hasil + export CSV. Audio: `EdaAudio` placeholder (`src/renderer/app/audioManager.js`).
- Lanjutan (belum lengkap): import Word parser, Asset Manager upload, audio penuh, mode Classroom detail, polish VFX, uji build installer di Windows.

## Perintah
```bash
npm install
npm start
npm run check
```

## Data
- DB dan upload: folder userData aplikasi (`app.getPath('userData')`), contoh Windows: `%APPDATA%/EDU Tower Defense Arena/data/edu_tda.sqlite`.
- Template Word: `docs/WORD_TEMPLATE.md`.

## Build (Windows)
```bash
npm run build:win
```
Output di folder `dist/` (perlu environment Windows + dependency native build yang sesuai).
