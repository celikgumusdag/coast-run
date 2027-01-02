<p align="center">
  <img src="icons/favicon.svg" alt="" width="112">
</p>

<h1 align="center">Coast Run</h1>

<p align="center">
  <a href="https://github.com/celikgumusdag/coast-run/blob/main/package.json"><img src="docs/badges/version.svg" alt="Version"></a>
  <a href="https://github.com/celikgumusdag/coast-run/blob/main/VERSIONS.md"><img src="docs/badges/version-notes.svg" alt="Version notes"></a>
</p>

<p align="center">
  Arcade Sunset Grand Prix: a 3D racing game for phones, tablets and desktops.<br>
  Dodge the traffic, fire the NOS, collect dollars and buy faster cars.
</p>

<p align="center">
  <a href="https://celikgumusdag.github.io/coast-run/"><img src="docs/play.svg" alt="Play it" width="180"></a>
</p>

<p align="center">
  <br>
  <a href="https://github.com/celikgumusdag/coast-run/actions/workflows/test.yml"><img src="https://raw.githubusercontent.com/celikgumusdag/coast-run/badges/ci.svg" alt="CI status"></a>
  <a href="https://github.com/celikgumusdag/coast-run/actions/workflows/deploy.yml"><img src="https://raw.githubusercontent.com/celikgumusdag/coast-run/badges/deploy.svg" alt="Deploy status"></a>
  <br>
</p>

<p align="center">
  <a href="https://threejs.org"><img src="docs/badges/three.svg" alt="Three.js version"></a>
  <a href="https://vite.dev"><img src="docs/badges/vite.svg" alt="Vite version"></a>
  <a href="https://www.typescriptlang.org"><img src="docs/badges/typescript.svg" alt="TypeScript version"></a>
</p>

## Screenshots

<p align="center">
  <img src="docs/screenshots/gameplay.jpg" alt="Racing along the coast road at sunset" width="820">
</p>

### Phone

| Garage | Race | Paused |
| :---: | :---: | :---: |
| <img src="docs/screenshots/mobile-menu.jpg" alt="Welcome screen with car and difficulty pickers" width="260"> | <img src="docs/screenshots/mobile-race.jpg" alt="Race with the frosted glass NOS button" width="260"> | <img src="docs/screenshots/mobile-pause.jpg" alt="Pause panel" width="260"> |

| Time is up |
| :---: |
| <img src="docs/screenshots/mobile-time-up.jpg" alt="Time is up, with the dollars earned" width="260"> |

### Tablet

On an iPad held sideways.

| Garage | Race |
| :---: | :---: |
| <img src="docs/screenshots/tablet-menu.jpg" alt="Welcome screen on an iPad held sideways" width="400"> | <img src="docs/screenshots/tablet-race.jpg" alt="Race on an iPad with a large NOS button" width="400"> |

### Desktop

<img src="docs/screenshots/welcome.jpg" alt="Desktop welcome screen with keyboard guide" width="820">

**All ten cars**

<img src="docs/screenshots/cars.jpg" alt="The ten 3D cars seen from behind" width="820">

## The game

Made for phones and tablets. It works in a desktop browser with a keyboard too.

- **Time attack**: start with **70 s** and reach the finish at **15 km**. Four checkpoints, one every 3 km, add `+60 s` each on Easy and `+70 s` on Medium and Hard.
- **Hourglass bonus**: drive over the hourglass in the middle of the road, halfway between checkpoints, for `+10 s`.
- **Dollars**: every coin on the road is worth `$5`, a drift of at least 0.8 seconds `$10` and squeezing past a car at speed `$15`, as long as you don't crash. The finish pays `$100`, `$200` or `$300` on Easy, Medium or Hard, and `$3` for every second left on the clock. The money goes to the garage at every checkpoint and at the end of the race.
- **Drifting**: hold the wheel into a fast bend and the tail swings out, with smoke and screeching tyres. The car covers the road 1.5 times as fast while it drifts, and it fills the NOS three times as fast.
- **Ten cars**: you start with the muscle car and buy the others for `$250` to `$7,000`. Look at every car, its name and its strong points before you pay. Each has its own speed limit, boost, grip, strength and NOS.
- **NOS**: goes past the speed limit until the bottle is empty; it fills up again by itself, or at once when you drive over one of the fuel cans on the road. Every car burns in its own way, from fire and shock rings to hearts, bubbles and lightning.
- **Crash penalty**: every collision costs `1 s` and speed. The first car all but stops; the last one keeps 70% of its speed. With the NOS burning you lose no speed, only the second.
- **Challenge of the day**: a new one every day, for `$200` and up to `$500` for a week in a row.
- **Learn by driving**: the first race explains the controls, one short hint at a time.
- **Difficulty**: Easy, Medium and Hard put 9, 14 or 18 cars on the road. On Medium some change lanes; on Hard some also swerve into your path.
- **The coast**: a sea that mirrors the sunset, a lighthouse, sailing boats, palms, meadows full of flowers and villages on the hills, all in 3D.
- **Sound**: ten different [engines](#engines) (the patrol car also has a siren), plus NOS, tyres, coins, crashes, applause and a disappointed crowd, all synthesized with the Web Audio API.
- **On CrazyGames**: progress is saved with the player's account there, and the site's sound button mutes the game. Elsewhere it is kept in the browser.
- **Combos**: drifts and close passes within 3 seconds of each other. Every next one pays 10% more, up to double, and a combo of 3, 5 or 10 a bonus of `$10`, `$30` or `$100`. A close pass during a drift pays double. A crash ends the combo.
- **Results**: the end of a race shows one to three stars for the time left, where the money came from and how close the next car is.
- **Records**: the most time left at the finish is kept for each difficulty. Speed alone is not enough: every crash costs a second.

### Cars

| Car | Price | Speed limit | Speed left after a crash | NOS |
| :--- | ---: | ---: | ---: | :--- |
| Muscle car | free | 240 km/h | 9% | Fire |
| Formula | $250 | 250 km/h | 16% | Shock rings |
| Sports car | $500 | 260 km/h | 22% | Blue jets |
| Dune buggy | $900 | 270 km/h | 29% | Stars |
| Pickup truck | $1,400 | 280 km/h | 36% | Mint sparks |
| Bubble car | $2,000 | 290 km/h | 43% | Hearts |
| Surf van | $2,800 | 300 km/h | 50% | Bubbles |
| Off-road 4x4 | $3,800 | 310 km/h | 56% | Jungle |
| Cyber wedge | $5,200 | 325 km/h | 63% | Lightning |
| Night patrol | $7,000 | 340 km/h | 70% | Red and blue |

### Engines

The engines are not recordings. A small physical model runs on the audio thread: every cylinder sends a pressure pulse into its exhaust pipe at its own moment, the pipe echoes it, and gears, throttle, intake, valves and turbo do the rest.

| Car | Engine | Listen for |
| :--- | :--- | :--- |
| Muscle car | Crossplane V8 | The uneven burble |
| Formula | V10, 18,000 rpm | The scream and split-second gear changes |
| Sports car | Flat-plane V8 | A clean, rising howl, and pops when you lift |
| Dune buggy | 270° parallel twin | A galloping beat |
| Pickup | Inline-six turbo diesel | Clatter, and the turbo's whistle |
| Bubble car | Air-cooled flat four | The chirp of its tail pipes |
| Surf van | Boxer with unequal headers | An off-beat rumble |
| Off-road 4x4 | Straight six | A deep growl and whining gears |
| Cyber wedge | Electric motor | Motor and gear whine, no gear changes |
| Night patrol | Twin-turbo V6 | A smooth snarl under the siren |

Sources: [Baldan et al., *Physically informed car engine sound synthesis*](https://core.ac.uk/download/53578982.pdf); [Doerfler and Wyse, *Pulse-Train-Resonator model*](https://arxiv.org/abs/2603.09391); [engine-sim](https://github.com/ange-yaghi/engine-sim), whose exhaust recordings were measured for how long and how darkly a pipe rings (none are included); and [measured noise orders of an electric drive](https://saemobilus.sae.org/papers/experimental-analysis-noise-vibration-electric-drive-system-focusing-order-contribution-ratio-2024-01-2339).

### Controls

While a steering key or button is held, the car keeps its speed.

On tablets the menus, readouts and buttons grow, upright and sideways.

On touch screens, hold the left or right half of the screen to steer. NOS is the only button and it is always there. The first seconds of a race show which side steers where.

| Action | Keyboard | Touch |
| :--- | :---: | :--- |
| Accelerate | `W` / `↑` | Automatic |
| NOS | `S` / `↓` / `Shift` | NOS button |
| Steer | `A` `D` / `←` `→` | Left or right half of the screen |
| Pause / resume | `P` or Pause | Pause, then Resume |
| Mute | `M` | |
| Return to menu | `R`, or Pause, then Main Menu | Pause, then Main Menu |
| Start / race again | `Space` | Start Race / Restart |

The game also pauses when its window loses focus. On touch screens the car is picked by swiping it.

## Local development

See [REQUIREMENTS.md](REQUIREMENTS.md) for everything you need.

You need Node.js 22.12 or newer.

```bash
git clone https://github.com/celikgumusdag/coast-run.git
cd coast-run
npm ci
npm run dev
```

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Development server with instant reload |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serves the production build |
| `npm run lint` / `npm run format` | Check or fix style with Biome |
| `npm run typecheck` | TypeScript in strict mode |
| `npm test` | Unit tests for rules, traffic, records and engines (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright; run `npx playwright install chromium` once) |

## Architecture

TypeScript (strict), Three.js and Web Audio, built with Vite. No game engine, no UI framework, and no model, image or audio files for the game itself: the coast, the cars and every sound are generated in code.

```mermaid
flowchart LR
  main["main.ts<br>composition root"] --> game["Game"]
  input["input<br>keyboard, touch"] -- commands --> game
  game --> states["states<br>menu, race, paused"]
  game --> modes["modes<br>race rules"]
  modes --> entities["entities<br>player, track, traffic"]
  game -- read-only Scene --> rendering["rendering<br>3D world, map"]
  game -- events --> feedback["audio and ui"]
  game --> services["services<br>storage, records,<br>garage, daily challenge"]
```

| Pattern | Where | What it buys |
| :--- | :--- | :--- |
| State | `states/` | Each screen decides what a frame and a key press mean |
| Template Method | `modes/GameMode.ts` | One frame order, with hooks for the rules of a race |
| Strategy | `entities/traffic/behaviors/` | Cruise, weave and cut-in drivers |
| Observer | `app/EventBus.ts` | Sound and menus react to events; the game doesn't call them |
| Dependency injection | `main.ts` | Parts receive what they need, so rules are testable without a browser |

### Project structure

```text
src/
├── app/          # Game, loop, events, race session
├── states/       # Menu, race, paused
├── modes/        # Race rules
├── entities/     # Player, track, traffic and driving behaviours
├── rendering/    # 3D world (world/), cars (cars/), map and messages (layers/)
├── audio/        # Engine model (engine/), siren, NOS, coins, crash, crowd
├── input/        # Keyboard and touch pad
├── ui/           # HUD, menu screens, pickers
├── services/     # Saved records, garage and daily challenge
├── config/       # Tuning values and difficulty levels
├── utils/        # Seedable random numbers
└── main.ts       # Composition root
styles/           # One stylesheet per part of the interface
tests/unit/       # Vitest
tests/e2e/        # Playwright
```

### The 3D world

Drawn with [Three.js](https://threejs.org) on WebGL 2. There are no models or pictures to download: the cars, the plants, the village, the sea and the sky are all made in code when the game starts.

| Technique | Where | What it does |
| :--- | :--- | :--- |
| Bent world | `world/bend.ts` | The coast is built along a straight road and the graphics card bends it, so everything beside the road, shadows included, follows each curve |
| Endless road | `world/Coast.ts` | Eight stretches of 50 m take turns: what falls behind the camera is put back in front |
| One mesh per stretch | `world/mesh.ts` | Hundreds of plants and houses are merged with vertex colours into a handful of draw calls |
| Lofted bodywork | `cars/CarBuilder.ts` | A smooth skin over a few cross-sections; the shader cuts out windows and wheel arches |
| Baked sky | `world/sky.ts` | The clouds are painted once, and the same sky lights the paint and glass of the cars |
| Sea | `world/sea.ts` | Two layers of ripples reflect the dusk and the path of the sun |
| Adaptive quality | `Quality.ts` | Starts with bloom, soft shadows and full sharpness, and gives them up step by step on a device that cannot keep up |

### Tuning

Race rules are in `src/config/game.ts` (`INITIAL_TIME`, `MARKER_BONUS`, `CRASH_PENALTY`, `NOS_BOOST`, `NOS_REFILL`); difficulty is in `src/config/levels.ts` (`LEVELS`), prices and rewards in `src/config/money.ts`, the cars' strong points in `src/config/stats.ts`, and the daily challenges in `src/config/challenges.ts`.

## Support

<p align="center">Enjoying the game? You can support its development.</p>

<p align="center">
  <a href="https://github.com/sponsors/celikgumusdag"><img src="docs/sponsor.svg" alt="Sponsor me" width="180"></a>
</p>
