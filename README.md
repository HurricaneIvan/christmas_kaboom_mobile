# Christmas Kaboom! Santa's Sack Dash

A Christmas catch-the-falling-items game for iOS, Android and the browser.
Slide Santa's sack left and right to catch the toys raining down from the exploded Toy Factory —
and dodge the coal, ice, naughty lists and bombs.

Built with **Phaser 3 + TypeScript + Vite**, wrapped for mobile with **Capacitor**.

---

## Quick start

```bash
npm install
npm run dev        # play in the browser at http://localhost:5173
npm test           # run the Vitest unit tests
npm run build      # type-check + production build into dist/
```

### Controls
| Platform | Move | Pause |
|---|---|---|
| Phone | Drag anywhere (the sack follows your finger) | Pause button (top right) |
| Desktop | Mouse, ← / →, or A / D | Pause button, `Esc` or `P` |

### Game modes
* **Play** – the regular levels: catch enough gifts before time runs out.
* **Challenge** – survival: last the whole countdown without catching coal. One piece ends the run
  (loose or in a stocking). No score, goal or stars. It has its own levels, saved separately: surviving
  one unlocks the next, a new item joins every `LEVELS_PER_UNLOCK` levels (same order as Play), and
  each level has more coal falling faster. Items keep their normal effects: the Clock adds time, a
  frozen or blown-up sack can't catch coal until it recovers.

* **Hidden ending** – winning regular level 100 (`finalLevel` in `gameConfig.ts`) reveals a secret story
  clip, which then gets its own replay button next to Story. To preview it in dev: DEV: Levels → level
  100 → Play level → press **W**.

### Dev-only cheats (only in `npm run dev`, stripped from production builds)
* **Menu → "DEV: Levels" (top left)**: jump to any level (regular or Challenge), optionally force a *test item* to spawn 50% of the
  time (any item, even before it unlocks), "Unlock all", and "Show intro card + play".
* In-game keys: **W** = complete the level (or challenge) instantly, **F** = catch the forced test item.
* `window.game` is exposed in the browser console.

---

## Project layout

```
src/
  data/
    items.ts          ← ALL item definitions + unlock order + LEVELS_PER_UNLOCK
    gameConfig.ts     ← every other tuning number (timer, speeds, spawn rate, goals, stars, sack size…)
  logic/              ← pure TypeScript, no Phaser → unit-tested
    GameSession.ts    ← one level's simulation: timer, score, goal, sack, catching, all item effects
    EffectsManager.ts ← timed effects, refresh-not-stack, sack clamp, speed/points multipliers
    ItemSpawner.ts    ← weighted random spawns, bomb cap
    ChallengeMode.ts  ← Challenge (survival) levels: difficulty curve, coal share, losing items
    LevelManager.ts   ← goals, difficulty curve, unlock schedule, stars
  systems/
    SaveManager.ts    ← localStorage save (progress, high score, stars, settings)
    AudioManager.ts   ← sound effects + looping music, respects settings
    haptics.ts        ← Capacitor Haptics wrapper (falls back to navigator.vibrate on web)
    layout.ts         ← game size from device aspect ratio + safe-area insets
  scenes/             ← Boot, Preload (splash/title), Story, Ending, Menu, ItemGuide, LevelIntro,
                        Game, Pause, Results, Settings, DevMenu (dev only)
  ui/                 ← buttons/panels, item card, procedural background + particle textures
  assets/sprites/     ← one SVG per item, named by item id (+ sack.svg)
public/audio/         ← placeholder sounds (WAV)
scripts/generate-audio.mjs ← regenerates the placeholder sounds
tests/                ← Vitest unit tests
android/              ← Capacitor Android project
```

The Game scene is a thin renderer: every frame it feeds input + `dt` into `GameSession`, draws
`session.items` / `session.sack`, and plays effects for the events from `session.drainEvents()`.
That keeps all rules testable without a browser.

---

## Tuning items (`src/data/items.ts`)

Each entry has:

| Field | Meaning |
|---|---|
| `id` | Unique id; also the sprite filename (`src/assets/sprites/<id>.svg`) |
| `name`, `introText`, `shortText` | Shown on the NEW ITEM card, Item Guide and HUD |
| `challengeText` | Optional NEW ITEM card text for Challenge mode (no mention of points) |
| `type` | `good`, `powerup` or `negative` (green vs red border) |
| `points` | Points on catch (negative = lose points). Good-item points get multipliers |
| `effect` | `none`, `slow`, `addTime`, `speedUp`, `star`, `sprinkle`, `chainMail`, `guard`, `shrink`, `reverse`, `freeze`, `bomb` |
| `effectDuration` | Seconds the effect lasts (bomb: seconds the sack is gone) |
| `effectAmount` | Strength (e.g. `0.4` = 40% slower / 40% wider; Clock: seconds added) |
| `pointsMultiplier` | Reindeer 1.5x, Donut 2x |
| `bonusPoints` | Star bonus (+75), Nutcracker smash bonus (+25) |
| `spawnWeight` | Relative spawn chance. Bomb is lowest, Nutcracker slightly higher |
| `speedFactor` | Multiplies fall speed for this item |
| `unlockLevel` | Derived automatically from `STARTING_ITEMS`, `UNLOCK_ORDER` and `LEVELS_PER_UNLOCK` |

* **Change how often items unlock:** edit `LEVELS_PER_UNLOCK` (default 5 → new items at levels 5, 10, 15…).
* **Change the unlock order:** reorder `UNLOCK_ORDER`.
* **Version number** on the menu: `version` in `package.json` (restart `npm run dev` after changing it).
* **Difficulty curve, timer, goals, stars, sack size, catch tolerance:** `src/data/gameConfig.ts`.

* **Challenge mode** (time, `easy` → `hard` difficulty curve, which items end the run): `challenge` in `gameConfig.ts`.

### Rules worth knowing
* Score never drops below 0. Bombs reset the *level* score to 0 but keep goal progress.
* Good items and power-ups count toward the goal (`powerupsCountTowardGoal`), negatives never do.
* Finishing early adds a time bonus (`timeBonusPerSecond`). Stars: 1 = complete, 2/3 by score
  (`star2PerGoal`, `star3PerGoal` × goal).
* Re-catching a timed effect refreshes it (longest remaining time / strongest amount wins) instead of
  stacking. Sack width is clamped to 50%–160%.
* Frozen sack: no movement, everything passes through — **except bombs**, which still hit it
  (the Nutcracker still blocks them while frozen).
* Only one bomb on screen at a time; bombs ignore the Letter and aren't stopped by Star growth.

---

## Art & sound (placeholders, easy to swap)

* **Sprites:** `src/assets/sprites/<item id>.svg` — original, simple cartoon SVGs. Replace any file
  with final art of the same name (SVG; or switch `this.load.svg` to `this.load.image` in
  `PreloadScene.ts` for PNGs). The background and particles are drawn procedurally in `src/ui/art.ts`.
* **Sounds:** all generated from scratch by `scripts/generate-audio.mjs` (`npm run gen:audio`) — no
  third-party audio. Replace any file in `public/audio/` keeping the name, or change paths in
  `src/systems/AudioManager.ts`:

| File | Used for |
|---|---|
| `catch.wav` | Catching a good item |
| `powerup.wav` | Catching a power-up / new good item card |
| `negative.wav` | Coal, naughty list, stocking with coal |
| `freeze.wav` | Ice block freeze / thaw |
| `explosion.wav` | Bomb |
| `smash.wav` | Nutcracker smashing a bomb |
| `level_complete.wav` | Level complete |
| `level_fail.wav` | Level failed |
| `click.wav` | UI buttons |
| `music_loop.wav` | Background music (original tune, loops) |

For smaller app size, convert to `.m4a`/`.ogg` and update the paths.

---

## Building for Android & iOS (Capacitor)

`capacitor.config.ts` uses app id `com.example.christmaskaboom` — change it to your own before publishing.

### Android (Windows, macOS or Linux)
Requires Android Studio (with an SDK) and JDK 21.
```bash
npm run cap:android      # build web → sync → open Android Studio
```
Then press **Run** in Android Studio, or build a release via *Build → Generate Signed Bundle / APK*.
The `android/` project is already created and locked to portrait.

### iOS (macOS only)
Requires Xcode. The iOS project could not be generated on Windows, so create it once on a Mac:
```bash
npm install
npm run build
npx cap add ios
npm run cap:ios          # build web → sync → open Xcode
```
In Xcode: set your signing team, and under *General → Deployment Info* tick **Portrait** only.

After changing web code, `npm run cap:sync` copies the new build into both native projects.

Safe areas (notch / home bar) are handled via `viewport-fit=cover` and CSS `env(safe-area-inset-*)`,
which `src/systems/layout.ts` converts into game units for the HUD and the sack position.
Haptics use `@capacitor/haptics` (light tap on catches, medium on negatives, warning on freeze,
heavy + long buzz on bombs); they can be turned off in Settings.
