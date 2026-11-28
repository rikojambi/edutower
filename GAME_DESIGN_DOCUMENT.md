# GAME DESIGN DOCUMENT — EDU TOWER DEFENSE ARENA

## Core Loop
1. Enemies spawn in waves along a path toward the base.
2. Player places/upgrades towers (spend coins).
3. When a tower is ready to fire at an in-range enemy, the game enters a short tactical pause: a Question Modal appears.
4. Player answers:
   - Correct: projectile fires, hits target, deals damage (scaled by difficulty/settings), feedback +/combo.
   - Wrong: shot misses (no damage), educational feedback, optional retry rules per settings.
5. Enemies die -> coins + score; leaks reduce base HP.
6. Clear all waves -> stage win; base HP <= 0 -> loss.

## Modes
- Campaign (10 stages, unlock progression)
- Quick Battle (pick stage + subjects)
- Mixed Subject Battle
- Boss Challenge
- Endless Defense
- Classroom Battle (teams take turns)
- Practice Mode (no loss, explanations focus)

## Towers (8)
Arrow, Cannon, Ice, Lightning, Laser, Fire, Magic, Plasma — each with damage, attack speed, range, accuracy, upgrade levels, special.

## Enemies (10+) + Bosses
Scout, Soldier, Tank, Shield, Runner, Healer, Flying, Armored, Elite, Boss(es) with unique mechanics.

## Stages (10)
Training Ground, Forest Outpost, Desert Fortress, Frozen Valley, Ancient Ruins, Volcano Defense, Cyber City, Sky Fortress, Dark Kingdom, Ultimate Defense. Each has unique map/path/waves/rewards/unlock.

## Question Integration Rules (anti-friction)
- Default: “question per shot opportunity” can feel slow; provide settings:
  - `questionMode`: `per_shot` | `per_n_shots` | `timer_based`
  - `pauseOnQuestion`: true/false (tactical pause)
  - `timeLimitSec`, `attempts`, `difficultyMix`, `bonusCombo`, `wrongPenalty`
- Show clear, large UI for IFP touch.
- After answer, brief feedback then resume.

## Economy
Coins from kills, wave clear, accuracy/combo bonuses. Spent on build/upgrade/sell (sell returns %).

## Scoring
Separate “game score” and “learning accuracy”. Report both in analytics.

## IFP UX
- 16:9, large buttons (>=60px), no hover dependency, touch drag for placement where used, fullscreen support.