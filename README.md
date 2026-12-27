<p align="center">
  <img src="icons/favicon.svg" alt="" width="112">
</p>

<h1 align="center">Coast Run</h1>

<p align="center">
  <a href="https://github.com/celikgumusdag/coast-run/blob/main/package.json"><img src="https://img.shields.io/github/package-json/v/celikgumusdag/coast-run?label=Version&amp;color=f59e0b&amp;style=for-the-badge" alt="Version"></a>
  <a href="https://github.com/celikgumusdag/coast-run/blob/main/VERSIONS.md"><img src="https://img.shields.io/badge/Version_notes-8b5bd1?style=for-the-badge" alt="Version notes"></a>
</p>

<p align="center">
  Arcade Sunset Grand Prix: a retro racing game for phones and desktops.<br>
  Dodge the traffic, catch the checkpoints and reach the finish before time runs out.
</p>

<p align="center">
  <a href="https://celikgumusdag.github.io/coast-run/"><img src="docs/play.svg" alt="Play it" width="180"></a>
</p>

<p align="center">
  <br>
  <a href="https://github.com/celikgumusdag/coast-run/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/celikgumusdag/coast-run/test.yml?branch=main&amp;label=CI&amp;logo=githubactions&amp;logoColor=white&amp;style=for-the-badge" alt="CI status"></a>
  <a href="https://github.com/celikgumusdag/coast-run/actions/workflows/deploy.yml"><img src="https://img.shields.io/github/actions/workflow/status/celikgumusdag/coast-run/deploy.yml?branch=main&amp;label=Deploy&amp;logo=githubactions&amp;logoColor=white&amp;style=for-the-badge" alt="Deploy status"></a>
  <br>
</p>

<p align="center">
  <a href="https://vite.dev"><img src="https://img.shields.io/github/package-json/dependency-version/celikgumusdag/coast-run/dev/vite?label=Vite&amp;logo=vite&amp;logoColor=white&amp;color=646cff&amp;style=for-the-badge" alt="Vite version"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/github/package-json/dependency-version/celikgumusdag/coast-run/dev/typescript?label=TypeScript&amp;logo=typescript&amp;logoColor=white&amp;color=3178c6&amp;style=for-the-badge" alt="TypeScript version"></a>
</p>

## Screenshots

<p align="center">
  <img src="docs/screenshots/gameplay.png" alt="Racing along the coast road at sunset" width="820">
</p>

### Mobile

| Garage | Race | Paused |
| :---: | :---: | :---: |
| <img src="docs/screenshots/mobile-menu.png" alt="Welcome screen with car and difficulty pickers" width="260"> | <img src="docs/screenshots/mobile-race.png" alt="Race with frosted glass steering buttons" width="260"> | <img src="docs/screenshots/mobile-pause.png" alt="Pause panel" width="260"> |

| Time is up | Toddler Mode |
| :---: | :---: |
| <img src="docs/screenshots/mobile-time-up.png" alt="Time is up, with the Toddler Mode countdown" width="260"> | <img src="docs/screenshots/mobile-toddler.png" alt="Toddler Mode with two fish steering buttons" width="260"> |

### Tablet

On an iPad held sideways.

| Garage | Race |
| :---: | :---: |
| <img src="docs/screenshots/tablet-menu.png" alt="Welcome screen on an iPad held sideways" width="400"> | <img src="docs/screenshots/tablet-race.png" alt="Race on an iPad with large steering buttons" width="400"> |
| **Toddler Mode** | **End of a Toddler Mode race** |
| <img src="docs/screenshots/tablet-toddler.png" alt="Toddler Mode on an iPad with two large fish" width="400"> | <img src="docs/screenshots/tablet-toddler-win.png" alt="Choosing the next car and the shark button after a Toddler Mode win" width="400"> |

### Desktop

<img src="docs/screenshots/welcome.png" alt="Desktop welcome screen with keyboard guide" width="820">

## The game

- **Time attack**: start with **30 s** and reach the finish at **6 km**. Checkpoints every 1.5 km add `+30 s`.
- **Hourglass bonus**: drive over the hourglass in the middle of the road, halfway between checkpoints, for `+10 s`.
- **Crash penalty**: every collision costs `1 s`.
- **Difficulty**: Easy, Medium and Hard put 9, 14 or 18 cars on the road. On Medium some change lanes; on Hard some also swerve into your path.
- **Ten cars**: muscle car, formula, sports car, dune buggy, pickup, retro beetle, surf van, off-road 4x4, cyber wedge and night patrol. They look and sound different but drive the same.
- **Sound**: ten different [engines](#engines) (the patrol car also has a siren), plus brakes, crashes, applause and a disappointed crowd, all synthesized with the Web Audio API.
- **Records**: the fastest finish is kept for each difficulty.

### Engines

The engines are not recordings. A small physical model runs on the audio thread: every cylinder sends a pressure pulse into its exhaust pipe at its own moment, the pipe echoes it, and gears, throttle, intake, valves and turbo do the rest.

| Car | Engine | Listen for |
| :--- | :--- | :--- |
| Muscle car | Crossplane V8 | The uneven burble |
| Formula | V10, 18,000 rpm | The scream and split-second gear changes |
| Sports car | Flat-plane V8 | A clean, rising howl, and pops when you lift |
| Dune buggy | 270° parallel twin | A galloping beat |
| Pickup | Inline-six turbo diesel | Clatter, and the turbo's whistle |
| Retro beetle | Air-cooled flat four | The chirp of its tail pipes |
| Surf van | Boxer with unequal headers | An off-beat rumble |
| Off-road 4x4 | Straight six | A deep growl and whining gears |
| Cyber wedge | Electric motor | Motor and gear whine, no gear changes |
| Night patrol | Twin-turbo V6 | A smooth snarl under the siren |

Sources: [Baldan et al., *Physically informed car engine sound synthesis*](https://core.ac.uk/download/53578982.pdf); [Doerfler and Wyse, *Pulse-Train-Resonator model*](https://arxiv.org/abs/2603.09391); [engine-sim](https://github.com/ange-yaghi/engine-sim), whose exhaust recordings were measured for how long and how darkly a pipe rings (none are included); and [measured noise orders of an electric drive](https://saemobilus.sae.org/papers/experimental-analysis-noise-vibration-electric-drive-system-focusing-order-contribution-ratio-2024-01-2339).

### Toddler Mode

Start it from the home screen. It is also offered when time runs out on **Easy**: there it starts by itself after 5 seconds without a tap or key press, and carries on from where the race stopped.

- No clock and no crash penalty.
- No brake: two big fish steer the car, which also speeds up while they are held.
- The car stays in the three lanes and never drives onto the grass.
- Traffic is Easy up to 3 km, Medium up to 6 km, then Hard.
- The finish line is at **10 km**. These runs do not count as records.
- At the finish, big arrows pick the next car and a huge shark button starts the next race. Restart stays in Toddler Mode too; go to the menu to leave it.

### Controls

While a steering key or button is held, the car keeps its speed, except in Toddler Mode.

On tablets the menus, readouts and buttons grow, upright and sideways.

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

## Local development

See [REQUIREMENTS.md](REQUIREMENTS.md) for everything you need.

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

## Architecture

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

### Project structure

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
│   ├── audio/           # Engine model (engine/), siren, brakes, crash, crowd
│   ├── input/           # Keyboard and touch pad
│   ├── ui/              # HUD, menu screens, pickers
│   ├── services/        # Saved records
│   └── config/          # Tuning values and difficulty levels
├── styles/              # One stylesheet per part of the interface
├── tests/               # unit/ and e2e/
└── index.html
```

### Tuning

Race rules are in `src/config/game.ts` (`INITIAL_TIME`, `CHECKPOINT_BONUS`, `MARKER_BONUS`, `CRASH_PENALTY`, `TODDLER_AUTO_START`, `TODDLER_FINISH_KM`); difficulty is in `src/config/levels.ts` (`LEVELS`, `TODDLER_STAGES`).
