# Work brief for Gemini: GlobeRun Side Story

Read docs/GAME_DESIGN.md first (Korean). It is the source of truth for what the game is. Version 0.2 changed the genre to a 3D arena action game, so ignore anything you remember from the side-scroller plan. This file says how to work.

## Repository rules

- Work on one branch per milestone (r1-structure, r2-action-core, ...). Open a pull request into main when the milestone's checks pass. Never push or upload straight to main: every push to main replaces the public APK and web build.
- Mobile first: landscape only, touch controls, test at 844 x 390 (phone) and 1280 x 720.
- Keep the stack: plain HTML/JS + three.js r128 from vendor/ (no bundler, no framework, no npm runtime dependency, no CDN at runtime). The game must run offline from the app bundle.
- Use native ES modules (`<script type="module">`) for game code. vendor/three.min.js and src/hero.js stay classic scripts that set window.THREE and window.Hero.
- Reuse the hero from src/hero.js (Hero.build()). Do not edit hero.js. Side-story changes to the hero (bigger hands and feet, gear, outline) are applied in code after Hero.build().
- Bosses: port CityBossFactory from reference/globerun_textures_globe_mascots.js and keep the look of each city monster.
- Do not modify vendor/, assets/, reference/, icons/ or the existing workflows. You may add new files under assets/ and a new test workflow.
- Story: never mention or show Antarctica, ice caves or the final boss of the main game (it is a twist there). No explanatory text dumps; short lines only.
- Store policy: no ads, no purchases, no "#1 / Best / Free" text in art.
- Korean text uses 'Black Han Sans'; 'Russo One' is for numbers only. Add `word-break: keep-all` to Korean text blocks. One-line hints must fit one line at 844 px.

## Target structure

The goal is that adding a city, enemy, boss or gimmick means adding data and one module, never editing the engine.

```
index.html                 classic scripts (three, hero) + <script type="module" src="src/main.js">
src/
  main.js                  boot: load data, build systems, start loop
  core/
    loop.js                fixed-step update, render, hitstop and slow-motion time scale
    events.js              small event bus (on, off, emit)
    input.js               stick, buttons, keyboard -> one InputState per frame
    save.js                versioned localStorage save with migration
    i18n.js                t(key) from data/strings/ko.json and en.json
    audio.js               sfx and music (from the current src/audio.js)
    debug.js               URL options, real FPS meter, god mode, teleport
  world/
    level-loader.js        builds a level from data/levels/<id>.json
    collision.js           ground height, box and cylinder blockers
    camera.js              follow camera, encounter and boss framing, shake
    scenery/<theme>.js     background builders per theme (seoul, training, ...)
  player/
    player.js              state machine (idle, run, jump, attack, dash, roll, hurt, down)
    moves.js               move logic driven by data/moves.json
    pose-anim.js           key poses per body part, blended over time
    gear.js                bumper knuckles, nitro boots (attached to the hero model)
  combat/
    hitbox.js              attack hitboxes vs hurtboxes, one place for all hits
    damage.js              damage, knockback, hitstop, combo and rank
    fx.js                  debris, shockwaves, afterimages, popups
  encounters/
    encounter.js           trigger volume -> lock exits -> waves -> unlock
  enemies/
    registry.js            id -> module
    patrol-car.js, hopper-bike.js, drop-drone.js, charger-bus.js, ...
  bosses/
    registry.js
    boss-base.js           weak points, phases, telegraphs, openings
    seoul.js               ported from CityBossFactory
  gimmicks/
    registry.js
    fire-arrows.js         volley (Seoul), later wind.js, blackout.js, fog.js, rain.js
  ui/
    hud.js, menus.js, dialog.js, results.js
data/
  levels/<id>.json         areas, solids, ladders, crates, checkpoints, encounters, cores, hints, dialog triggers
  enemies.json             stats per enemy id (hp, speed, damage, elite variant)
  moves.json               frame timings, damage, hitbox sizes per move
  cities.json              id, names, coordinates, UTC offset, theme, music, gimmick, boss id
  strings/ko.json, en.json
tests/
  smoke.mjs                Playwright: open every level with ?debug, run 10 s, fail on console errors
```

Module contract (every enemy, boss and gimmick module exports the same shape):

```js
export default {
  id: 'patrol-car',
  build(ctx, spec) { /* returns { mesh, ...state } */ },
  update(self, dt, ctx) {},
  onHit(self, hit, ctx) {},      // enemies and bosses
  dispose(self, ctx) {}
};
```

`ctx` gives access to the scene, player, collision, fx, audio, events and the random generator. Modules must not reach into other modules' state directly.

Debug URL options (needed for review): `?level=seoul-gwanghwamun&area=2&god=1&fps=1&skip=boss`.

## Milestones and checks

### R1 Structure (next PR)
- Split the current src/game.js, src/entities.js and src/audio.js into the structure above. Behaviour, look and feel stay the same; this is a refactor, not a redesign.
- Move all Korean and English strings into data/strings. Move enemy stats and move timings into data/enemies.json and data/moves.json.
- Move levels to data/levels/ and delete the old levels/ folder (scripts/sync-mobile.js already copies data/ into the app bundle).
- Remove dead code (GLOBERUN_INLINE_LEVELS fallback) and the fake "60 FPS" chip; show the real FPS only with ?fps=1.
- Fix: falling into a pit respawns on the last safe ground, not the checkpoint. The clear time shown on the results screen equals the saved time.
- Add tests/smoke.mjs and .github/workflows/test.yml that runs it on pull requests.
- Check: the test room and Seoul play the same as before; a new dummy enemy added only as enemies/dummy.js + an entry in data/enemies.json + a level entry appears and can be hit, with no other file changed. Show this in the PR, then remove the dummy.

### R2 Action core
- Replace the sword with bumper knuckles (3-hit combo, dive slam) and nitro boots (dash, double-jump flames). Remove the sword-wave projectile.
- Pose animation system with at least: idle, run, jump, double jump, knuckle 1-3, dive slam, dash, roll, hurt, knocked down, victory. Hands and feet 1.3 times bigger, head slightly smaller, thin outline or rim light.
- Moves unlock in order during Seoul (move, jump, attack, dash, roll) with one-line hints.
- Buttons semi-transparent; camera keeps the action above and left of the button cluster.
- Boss openings: the boss is only vulnerable between attacks; dashing during an attack bounces off. Spamming dash must not win.
- Check: a new player beats the Seoul boss within 2-3 tries; dash spam alone fails.

### R3 Seoul complete
- Full city flow from GAME_DESIGN.md 5.2: intro radio lines, street area with 2 encounters, rooftop area with the fire-arrow gimmick and 1 encounter, elite enemy area, boss, results.
- Add the shield truck, turret van and kamikaze scooter enemies and one elite enemy for World 1.
- Check: first clear takes 12-15 minutes; no dead time longer than 20 seconds without action or discovery.

### R4 Systems
- Workshop upgrades, 3 gear-part slots with visible parts, save with migration, settings (sound, language, quality, restart from scratch keeps best times).
- Live local time (day, sunset, night) and live weather from Open-Meteo (https://api.open-meteo.com/v1/forecast?latitude=..&longitude=..&current=temperature_2m,weather_code,is_day&timezone=auto), clear-day fallback offline.

### R5 World 1
- Busan and Tokyo added only through data and new modules (wind and blackout gimmicks, two bosses, two world enemies).

### R6 Worlds 2-5, R7 Polish
- See GAME_DESIGN.md 12.

## Pull request description

Every PR description must include:
- Summary of changed files and structure
- How to run (`npx serve . -l 8080`) and debug URLs to jump to the new content
- The milestone checks as a checklist, each marked as verified or not
- Screenshots or a short GIF at 844 x 390
- Console errors (should be none), known issues, open questions

## Hand-off notes

- City list, coordinates and time zones: GLOBE_CITIES in the main game's src/02_wasm_and_audio.js (hyoungshick/globerun, read only).
- Hero colours: sky blue #38bdf8, cream #fffbeb, brass goggles, orange scarf.
- Fonts: 'Black Han Sans' for titles and buttons, 'Russo One' for numbers (vendor/fonts.css).
