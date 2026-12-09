# Work brief for Gemini: GlobeRun Side Story

Read docs/GAME_DESIGN.md first (Korean). It is the source of truth for what the game is. Version 0.3 makes the game a 3D belt-scroll beat 'em up in the tradition of Final Fight and Double Dragon: a side camera tilted slightly down, the player walks right along a narrow street band, screens lock for enemy waves, and the hero punches, grabs, throws and picks up weapons. Use those games only as genre references. Do not copy their characters, names, stage layouts or art. This file says how to work.

## Repository rules

- Work on one branch per milestone (r1-structure, r2-action-core, ...). Open a pull request into main when the milestone's checks pass. Never push or upload straight to main: every push to main replaces the public APK and web build.
- Mobile first: landscape only, touch controls, test at 844 x 390 (phone) and 1280 x 720.
- Keep the stack: plain HTML/JS + three.js r128 from vendor/ (no bundler, no framework, no npm runtime dependency, no CDN at runtime). The game must run offline from the app bundle.
- Use native ES modules (`<script type="module">`) for game code. vendor/three.min.js and src/hero.js stay classic scripts that set window.THREE and window.Hero.
- No local multiplayer. One player.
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
    stage-loader.js        builds a stage from data/stages/<id>.json
    belt.js                street band limits (x range, z depth band), walls, prop heights
    camera.js              side camera tilted 20-25 degrees, horizontal follow, screen lock, shake
    scenery/<theme>.js     background builders per theme (seoul, training, ...)
  player/
    player.js              state machine (idle, walk, run, jump, attack, grab, throw, dash, special, hurt, down, getup)
    moves.js               move logic driven by data/moves.json
    pose-anim.js           key poses per body part, blended over time
    gear.js                bumper knuckles, nitro boots (attached to the hero model)
    grab.js                auto grab on contact with a staggered enemy, knee strikes, forward and back throws
  combat/
    hitbox.js              attack boxes with a depth tolerance vs body cylinders, one place for all hits
    thrown.js              thrown enemies and weapons become projectiles that hit other enemies
    damage.js              damage, knockback, hitstop, combo and rank
    fx.js                  debris, shockwaves, afterimages, popups
  encounters/
    encounter.js           x trigger -> lock screen -> waves (from screen edges, doors, vehicles) -> GO arrow
    director.js            at most 5-6 enemies on screen, at most 2 attacking at once
  items/
    registry.js            breakables, food, weapons, coins, core pieces
    breakable.js, food.js, weapon.js
  enemies/
    registry.js            id -> module
    enemy-base.js          shared brawler AI: approach, line up in depth, wind-up, attack, stagger, knockdown
    puncher.js, kicker.js, grabber.js, thrower.js, brute.js, armed.js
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
  stages/<id>.json         length, depth band, scenery, props, breakables and drops, encounters with waves, gimmick zones, cores, hints, dialog triggers
  enemies.json             stats per enemy id (hp, speed, damage, elite variant)
  moves.json               frame timings, damage, hitbox sizes per move
  cities.json              id, names, coordinates, UTC offset, theme, music, gimmick, boss id
  strings/ko.json, en.json
tests/
  smoke.mjs                Playwright: open every stage with ?debug, run 10 s, fail on console errors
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

Debug URL options (needed for review): `?stage=seoul-gwanghwamun&zone=3&god=1&fps=1&skip=boss`.

## Milestones and checks

### R1 Structure (next PR)
- Split the current src/game.js, src/entities.js and src/audio.js into the structure above. Behaviour, look and feel stay the same; this is a refactor, not a redesign. Create only the modules the current code needs; belt.js, grab.js, thrown.js, director.js and items/ arrive with R2. The camera and movement code will be replaced in R2, so move it as it is without polishing it.
- Move all Korean and English strings into data/strings. Move enemy stats and move timings into data/enemies.json and data/moves.json.
- Move levels to data/stages/ and delete the old levels/ folder (scripts/sync-mobile.js already copies data/ into the app bundle).
- Remove dead code (GLOBERUN_INLINE_LEVELS fallback) and the fake "60 FPS" chip; show the real FPS only with ?fps=1.
- Fix: the clear time shown on the results screen equals the saved time.
- Add the debug URL options (with the current levels, zone means the checkpoint index for now).
- Add tests/smoke.mjs and .github/workflows/test.yml that runs it on pull requests.
- Check: the test room and Seoul play the same as before; a new dummy enemy added only as enemies/dummy.js + an entry in data/enemies.json + a stage entry appears and can be hit, with no other file changed. Show this in the PR, then remove the dummy.

### R2 Belt-scroll conversion
- Side camera tilted 20-25 degrees that follows only horizontally; the street band sits slightly above screen centre so the buttons never cover the fight.
- Movement limited to the street band (x along the street, z depth band about 5-6 m). Attacks only hit enemies within a small depth tolerance.
- Controls: stick (8 directions, double push to run), attack, jump, dash, special. Auto grab on contact with a staggered enemy; attack while holding = knee strikes; stick forward or back + attack = throw. Thrown enemies hit other enemies.
- Knuckle combo jab, jab, hook, uppercut knockdown; jump kick; dash ram (also run + attack); special nitro burst uses the gauge and breaks grabs.
- Replace the sword with bumper knuckles and nitro boots. Remove the sword-wave projectile, roll, ladders, one-way platforms and pits.
- Pose animation system with every pose in GAME_DESIGN.md 7. Hands and feet 1.3 times bigger, head slightly smaller, thin outline or rim light.
- Health bar and 3 lives replace the hearts. Score counter.
- Encounter system with screen lock, waves and a GO arrow; director limits (5-6 on screen, 2 attacking).
- Three basic enemies (puncher, kicker, grabber) built on enemy-base.js; bipedal grunts with vehicle parts on their bodies.
- A training street stage with 3 encounters, breakables with food and one weapon (traffic cone).
- Check: fighting grunt waves in the training street is fun for 3 minutes; every enemy attack has a visible wind-up; no hit comes from off screen.

### R3 Seoul complete
- Full city flow from GAME_DESIGN.md 6.2: intro radio lines, street section with 3-4 encounters, landmark section with the fire-arrow gimmick (it also hurts enemies), elite mid-boss, boss, results screen with score and rank.
- Add the thrower, brute and armed grunts, elite variants, road sign and pipe weapons, Seoul food items.
- Boss: port the Seoul monster from CityBossFactory to the side view. Weak points break only by dash, thrown enemies or thrown weapons. Openings only between attacks; dash spam must not win.
- Check: first clear takes 8-12 minutes; a new player beats the boss within 3 lives; no stretch longer than 20 seconds without a fight or a pickup.

### R4 Systems
- Workshop upgrades, 3 gear-part slots with visible parts, continue rules, save with migration, settings (sound, language, quality, restart from scratch keeps best scores).
- Live local time (day, sunset, night) and live weather from Open-Meteo (https://api.open-meteo.com/v1/forecast?latitude=..&longitude=..&current=temperature_2m,weather_code,is_day&timezone=auto), clear-day fallback offline.

### R5 World 1
- Busan and Tokyo added only through data and new modules (wind and blackout gimmicks, two bosses, two world grunts), then the car-smashing bonus stage.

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
