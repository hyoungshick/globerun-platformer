# Work brief for Gemini: GlobeRun Side Story

Read docs/GAME_DESIGN.md first. It is the source of truth for what the game is. This file says how to work.

## Repository rules

- Mobile first: landscape only, touch controls, test at 844 x 390 (phone) and 1280 x 720.
- Keep the stack: plain HTML/JS + three.js r128 from vendor/ (no bundler, no framework, no CDN at runtime). The game must run offline from the app bundle.
- Reuse the hero from src/hero.js (Hero.build()). Do not redraw or remodel the hero in code. Animate it through userData parts (armL, armR, footL, footR, hornL, hornR, scarfPivot, goggleGrp) and swap faces with Hero.faces.
- Boss models: port CityBossFactory from reference/globerun_textures_globe_mascots.js into src/ (keep the look; side view).
- Level data lives in JSON under levels/<city-id>.json, not inside code.
- Work on a branch per milestone (m1-controls, m2-seoul, ...). Open a pull request into main when the milestone's acceptance checks pass. Do not push straight to main.
- Every push to main builds an APK automatically (.github/workflows/android.yml) and publishes the web build (pages.yml).
- Story: never mention or show Antarctica, ice caves or the final boss of the main game (it is a twist there). No explanatory text dumps; short lines only.
- Store policy: no ads, no purchases, no "#1 / Best / Free" text in art.

## Milestones and acceptance checks

### M1 Controls (first PR)
- Run, jump, double jump, dash (tap the red button twice fast), dodge roll (tap one arrow twice fast), stomp small enemies.
- Coyote time 0.1 s and jump buffer 0.12 s so jumps never feel eaten.
- Camera: side view, leads the player slightly in the facing direction, follows jumps smoothly.
- Hit stop (60 to 90 ms) and screen shake on a dash hit.
- A test room with platforms, 3 enemy types and a wall of breakable crates.
- Check: on a phone, a first-time player can do every move within one minute without instructions.

### M2 Seoul (three sections)
- Street, rooftop and boss sections built from levels/seoul-gwanghwamun.json.
- Seoul gimmick: fire-arrow rain with red warning circles on the ground before impact.
- Boss: the Seoul monster with 2 or 3 red weak points that move after each hit; only dash hits break them; phase 2 after all break.
- Hearts (4), checkpoints, falling into a pit costs one heart and respawns on the last platform.
- Check: a new player clears Seoul in under 10 minutes.

### M3 Systems
- Stars (3 per city), workshop upgrades, save to localStorage, settings (sound, language KO/EN, restart from scratch keeps best times).
- Live local time (day, sunset, night) and live weather from Open-Meteo (https://api.open-meteo.com/v1/forecast?latitude=..&longitude=..&current=temperature_2m,weather_code,is_day&timezone=auto), with a clear-day fallback offline.
- Small corner chip such as "SEOUL 21:40 🌧".

### M4 All 15 cities
- One level JSON per city, each with its own gimmick (see GAME_DESIGN.md 5.2) and boss.

### M5 Polish
- Voice lines (Echo = Kore, Narrator = Charon, English with Korean subtitles, -14 LUFS, assets/voice/<key>_0.mp3 with a manifest).
- 60 fps on a mid-range Android phone; no console errors.
- Store materials: icon, feature graphic 1024 x 500, 6 screenshots.

## Hand-off notes

- City list, coordinates and time zones: see GLOBE_CITIES in the main game's src/02_wasm_and_audio.js (hyoungshick/globerun).
- Hero colours: sky blue #38bdf8, cream #fffbeb, brass goggles, orange scarf.
- Fonts: 'Black Han Sans' for titles and buttons, 'Russo One' for numbers (vendor/fonts.css).
