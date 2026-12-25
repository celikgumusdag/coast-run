# Coast Run

<p align="center">
  <strong>Arcade Sunset Grand Prix</strong>, a retro pseudo-3D racing game for phones and desktops, with no runtime dependencies.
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

## Controls

| Action | Keyboard | Touch |
| :--- | :---: | :--- |
| Accelerate | `W` / `↑` | Automatic |
| Brake | `S` / `↓` | STOP button |
| Steer | `A` `D` / `←` `→` | Arrow buttons |
| Pause / resume | `P` | Pause, then Resume |
| Mute | `M` | |
| Return to menu | `R` | Pause, then Main Menu |
| Start / race again | `Space` | Start Race / Restart |

The game also pauses when its window loses focus. On touch screens the car is picked by swiping it.

## Running locally

ES modules need HTTP, so serve the folder with any static server:

```bash
python3 -m http.server 8080
# or
npx serve
```

## Project layout

```text
coast-run/
├── .github/workflows/pages.yml   # Deploys to GitHub Pages
├── docs/screenshots/
├── icons/                        # Favicon and home screen icon
├── index.html
├── styles/main.css
└── src/
    ├── main.js
    ├── audio/       SoundController.js, EngineVoices.js
    ├── core/        Config.js, Game.js, InputManager.js, Storage.js
    ├── entities/    Track.js, PlayerCar.js, TrafficManager.js
    ├── rendering/   Renderer.js, Sprites.js, Cars.js
    └── ui/          CarPicker.js, HudController.js
```

## Tuning

The main settings are in `src/core/Config.js`: `INITIAL_TIME`, `CHECKPOINT_BONUS`, `MARKER_BONUS`, `CRASH_PENALTY`, `LEVELS`, `TODDLER_AUTO_START`, `TODDLER_STAGES` and `TODDLER_FINISH_KM`.

## License

[MIT](LICENSE) © 2026 Çelik Gümüşdağ
