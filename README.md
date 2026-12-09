# GlobeRun Side Story (working title)

A mobile side-scrolling action platformer starring the hero of [GlobeRun](https://github.com/hyoungshick/globerun) by HERSOFT.

- Game design: [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) (Korean)
- Work brief for Gemini: [docs/GEMINI_BRIEF.md](docs/GEMINI_BRIEF.md)

## Run

```
npx serve . -l 8080      # then open http://localhost:8080 (landscape)
```

The current index.html is a prototype: the GlobeRun hero model running and jumping in a side view with touch buttons.

## Build

- Every push to `main` builds a debug APK with GitHub Actions and publishes it as the `android-latest` pre-release:
  `https://github.com/<owner>/<repo>/releases/download/android-latest/GlobeRunSideStory.apk`
- The web build is deployed to GitHub Pages (enable Pages with "GitHub Actions" as the source).

## Reused from GlobeRun

Hero model (src/hero.js), boss and city-event code for reference (reference/), three.js r128 and fonts (vendor/), music (assets/music), sound effects (assets/sfx, Kenney CC0), reference art (assets/ref).

© HERSOFT (Hyoungshick Kim)
