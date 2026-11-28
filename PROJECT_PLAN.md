# PROJECT PLAN — EDU TOWER DEFENSE ARENA

## Vision
A fully offline, local desktop educational Tower Defense game for SMP/SMA/SMK classrooms using Interactive Flat Panels (IFP). Built with Electron + Phaser 3 + SQLite, packaged as Windows .exe.

## Guiding Principles
- Offline-first, no internet required at runtime.
- All assets/data stored locally (SQLite + local files).
- Touch-first UX for IFP (1920x1080 / 3840x2160, 16:9).
- Game is fun + strategic; learning is embedded via “answer-to-shoot”.
- Incremental delivery: each stage yields a runnable app.

## Milestones (aligned to master prompt)
### Phase 1 — FOUNDATION (runnable shell)
- Electron app boots, main window, fullscreen/windowed modes.
- Phaser 3 game canvas integrated.
- SQLite init + migrations.
- Base folder structure, settings scaffold.
- Main menu UI (Play, Campaign, Quick Battle, Classroom Battle, Endless, Boss Challenge, Teacher Dashboard, Question Bank, Asset Manager, Analytics, Settings).

Deliverable: App launches, shows main menu, can toggle fullscreen/windowed.

### Phase 2 — CORE GAME LOOP
- One map + path, spawn system.
- 1 tower (Arrow) + 3 enemies (Scout, Soldier, Tank).
- Projectile + hit/miss animation hooks.
- Question modal appears before shot (tactical pause): correct = hit/damage, wrong = miss/no damage.
- Base HP, wave basics, win/lose conditions.

Deliverable: Playable mini loop with questions gating shots.

### Phase 3 — ECONOMY + UPGRADES
- Coins, rewards, buying towers, selling, upgrading (damage/speed/range/etc.).

### Phase 4 — CONTENT EXPANSION
- 8 towers, 10 enemies + bosses, 10 stages, waves, unlocks.

### Phase 5 — EDUCATIONAL SYSTEM
- Subjects/materials/CP/TP/HOTS metadata model.
- Question types: MCQ, Multiple Response, Completion, Matching, Image, Audio, Video.
- Question bank UI + filters + randomization.

### Phase 6 — TEACHER DASHBOARD + IMPORT
- Teacher PIN gate.
- Word (.docx) importer (local parser), preview/edit/confirm.
- Asset manager (upload/replace audio/image/video), settings for gameplay rules.

### Phase 7 — ANALYTICS
- Session/result/answer logs.
- Charts (Chart.js), export CSV/Excel, printable report.

### Phase 8 — POLISH
- Animations, VFX, audio routing, touch optimization, performance tuning.

### Phase 9 — TESTING
- Functional tests across modes, import, touch, offline, persistence.

### Phase 10 — BUILD
- electron-builder -> Windows .exe installer, docs, templates.

## Repo/Folder Layout (target)
```
open35/
  package.json
  electron-builder.yml
  README.md
  PROJECT_PLAN.md
  TECHNICAL_ARCHITECTURE.md
  DATABASE_SCHEMA.md
  GAME_DESIGN_DOCUMENT.md
  docs/
    TEACHER_GUIDE.md
    INSTALL_GUIDE.md
    WORD_TEMPLATE.md
    BACKUP_RESTORE.md
  assets/
    images/
    audio/
    video/
    data/
  src/
    main/        (Electron main process)
    preload/
    renderer/    (UI + Phaser game)
      index.html
      styles/
      app/
      game/
    shared/
  data/          (runtime: sqlite db, user uploads) - gitignored in practice
```

## Risks & Mitigations
- Word parsing complexity: start with a clear template + robust parser; fallback to manual entry.
- Performance on integrated GPUs: limit particles, use sprite sheets, cap FPS if needed.
- Touch drag/drop: use large hit areas and Phaser input handlers tuned for touch.

## Definition of Done (MVP runnable)
- App starts offline, menu works, one playable stage with question-gated shooting, coins/upgrades basic, SQLite saves settings/session.
