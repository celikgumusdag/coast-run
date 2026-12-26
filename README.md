# Coast Run

<p align="center">
  <strong>Arcade Sunset Grand Prix</strong>, a retro pseudo-3D racing game for phones and desktops, with no runtime dependencies.
</p>

<p align="center">
  <a href="https://github.com/celikgumusdag/coast-run/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/celikgumusdag/coast-run/test.yml?branch=main&amp;label=CI&amp;logo=githubactions&amp;logoColor=white" alt="CI status"></a>
  <a href="https://github.com/celikgumusdag/coast-run/actions/workflows/deploy.yml"><img src="https://img.shields.io/github/actions/workflow/status/celikgumusdag/coast-run/deploy.yml?branch=main&amp;label=Deploy&amp;logo=githubactions&amp;logoColor=white" alt="Deploy status"></a>
  <a href="https://github.com/celikgumusdag/coast-run/commits/main"><img src="https://img.shields.io/github/package-json/v/celikgumusdag/coast-run?label=version&amp;color=f59e0b" alt="Version"></a>
  <img src="https://img.shields.io/badge/framework-none-success" alt="No UI framework">
  <a href="https://vite.dev"><img src="https://img.shields.io/github/package-json/dependency-version/celikgumusdag/coast-run/dev/vite?label=Vite&amp;logo=vite&amp;logoColor=white&amp;color=646cff" alt="Vite version"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/github/package-json/dependency-version/celikgumusdag/coast-run/dev/typescript?label=TypeScript&amp;logo=typescript&amp;logoColor=white&amp;color=3178c6" alt="TypeScript version"></a>
  <img src="https://img.shields.io/badge/runtime_dependencies-0-35d0a0" alt="No runtime dependencies">
</p>

<p align="center">
  <a href="https://celikgumusdag.github.io/coast-run/"><strong>▶ Play it in your browser</strong></a>
</p>

<p align="center">
  <img src="docs/screenshots/gameplay.png" alt="Racing along the coast road at sunset" width="820">
</p>

## Screenshots

### Mobile

| Garage | Race | Paused |
| :---: | :---: | :---: |
| <img src="docs/screenshots/mobile-menu.png" alt="Welcome screen with car and difficulty pickers" width="260"> | <img src="docs/screenshots/mobile-race.png" alt="Race with frosted glass steering buttons" width="260"> | <img src="docs/screenshots/mobile-pause.png" alt="Pause panel" width="260"> |

| Time is up | Toddler Mode |
| :---: | :---: |
| <img src="docs/screenshots/mobile-time-up.png" alt="Time is up, with the Toddler Mode countdown" width="260"> | <img src="docs/screenshots/mobile-toddler.png" alt="Toddler Mode with two fish steering buttons" width="260"> |

### Desktop

<img src="docs/screenshots/welcome.png" alt="Desktop welcome screen with keyboard guide" width="820">

## Gameplay

- **Time attack**: start with **30 s** and reach the finish at **6 km**. Checkpoints every 1.5 km add `+30 s`.
- **Hourglass bonus**: drive over the hourglass in the middle of the road, halfway between checkpoints, for `+10 s`.
- **Crash penalty**: every collision costs `1 s`.
- **Difficulty**: Easy, Medium and Hard put 9, 14 or 18 cars on the road. On Medium some change lanes; on Hard some also swerve into your path.
- **Ten cars**: muscle car, formula, sports car, dune buggy, pickup, retro beetle, surf van, off-road 4x4, cyber wedge and night patrol. They look and sound different but drive the same.
- **Sound**: each car has its own engine voice (the patrol car has a siren), plus brakes, crashes, applause and a disappointed crowd, all synthesized with the Web Audio API.
- **Records**: the fastest finish is kept for each difficulty.

### Toddler Mode

Offered when time runs out on **Easy**. It starts by itself after 5 seconds without a tap or key press, and carries on from where the race stopped.

- No clock and no crash penalty.
- No brake: two big fish steer the car.
- Traffic is Easy up to 3 km, Medium up to 6 km, then Hard.
- The finish line is at **10 km**. These runs do not count as records.
- Restart and Race Again stay in Toddler Mode; go to the menu to leave it.

## Controls

On touch screens the steering and brake buttons stay until you pass the second checkpoint (3 km), then fade out and keep working in the same places. Toddler Mode always shows its buttons.

| Action | Keyboard | Touch |
| :--- | :---: | :--- |
| Accelerate | `W` / `↑` | Automatic |
| Brake | `S` / `↓` | BRAKE button |
| Steer | `A` `D` / `←` `→` | Arrow buttons |
| Pause / resume | `P` | Pause, then Resume |
| Mute | `M` | |
| Return to menu | `R` | Pause, then Main Menu |
| Start / race again | `Space` | Start Race / Restart |

The game also pauses when its window loses focus. On touch screens the car is picked by swiping it.

## Under the hood

TypeScript (strict), Canvas 2D and Web Audio, built with Vite. No game engine, no UI framework and no image or audio assets for the game itself: the road, the cars and every sound are generated in code.

```mermaid
flowchart LR
  main["main.ts<br>composition root"] --> game["Game"]
  input["input<br>keyboard, touch"] -- commands --> game
  game --> states["states<br>menu, race, paused"]
  game --> modes["modes<br>classic, toddler"]
  modes --> entities["entities<br>player, track, traffic"]
  game -- read-only Scene --> rendering["rendering<br>layers"]
  game -- events --> feedback["audio and ui"]
  game --> services["services<br>storage, records"]
```

| Pattern | Where | What it buys |
| :--- | :--- | :--- |
| State | `states/` | Each screen decides what a frame and a key press mean |
| Template Method | `modes/GameMode.ts` | One frame order, with hooks where Classic and Toddler differ |
| Strategy | `entities/traffic/behaviors/` | Cruise, weave and cut-in drivers |
| Observer | `app/EventBus.ts` | Sound and menus react to events; the game doesn't call them |
| Dependency injection | `main.ts` | Parts receive what they need, so rules are testable without a browser |

## Development

Needs Node.js 22.12 or newer.

```bash
npm install
npm run dev        # local server with hot reload
npm run build      # production build in dist/
```

| Command | Checks |
| :--- | :--- |
| `npm run lint` | Biome: lint and formatting |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit tests for rules, traffic and records (Vitest) |
| `npm run test:e2e` | The built game in Chromium (Playwright) |

See [CONTRIBUTING.md](CONTRIBUTING.md) before sending a change.

## Tests, deployment and versions

Two separate workflows handle every push to `main`:

| Workflow | What it does |
| :--- | :--- |
| [Test](.github/workflows/test.yml) | Lint, types, unit and browser tests. Also runs on pull requests |
| [Deploy](.github/workflows/deploy.yml) | Starts once Test has passed: raises the patch version, builds and publishes to GitHub Pages |

Nothing is published if a check fails. To publish `main` again without a new version, run Deploy by hand from the Actions tab.

`package.json` holds the version, and the badge at the top reads it from there. Each deployment raises the last number by one (1.0.1, 1.0.2, 1.0.3) in a commit of its own, so run `git pull` before your next push. For a bigger step, run `npm version minor --no-git-tag-version` (or `major`) and commit; the deployment then adds its patch step on top.

## Project layout

```text
coast-run/
├── .github/workflows/   # Test, and deploy to GitHub Pages
├── src/
│   ├── main.ts          # Composition root
│   ├── app/             # Game, loop, events, race session
│   ├── states/          # Menu, race, paused
│   ├── modes/           # Classic and Toddler rules
│   ├── entities/        # Player, track, traffic and driving behaviours
│   ├── rendering/       # Renderer, road layers, one module per car
│   ├── audio/           # Synthesized engine, siren, brakes, crash, crowd
│   ├── input/           # Keyboard and touch pad
│   ├── ui/              # HUD, menu screens, pickers
│   ├── services/        # Saved records
│   └── config/          # Tuning values and difficulty levels
├── styles/              # One stylesheet per part of the interface
├── tests/               # unit/ and e2e/
└── index.html
```

## Tuning

Race rules are in `src/config/game.ts` (`INITIAL_TIME`, `CHECKPOINT_BONUS`, `MARKER_BONUS`, `CRASH_PENALTY`, `TODDLER_AUTO_START`, `TODDLER_FINISH_KM`); difficulty is in `src/config/levels.ts` (`LEVELS`, `TODDLER_STAGES`).

## License

[MIT](LICENSE) © 2026 Çelik Gümüşdağ
