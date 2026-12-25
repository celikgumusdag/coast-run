# Coast Run

<p align="center">
  <strong>Arcade Sunset Grand Prix</strong> — A retro pseudo-3D browser racing game built with zero external runtime dependencies.
</p>

<p align="center">
  <img src="docs/screenshots/gameplay.png" alt="Coast Run gameplay screenshot showing yellow sports car on sunset coastal road" width="820">
</p>

## Overview

**Coast Run** is a lightweight, object-oriented arcade racer inspired by classic 16-bit highway games. You swipe to pick one of ten cars, accelerate down a winding coastal road at dusk, weave through multi-lane traffic, and hit checkpoints every **1.5 km** to earn **+30s** before reaching the **6.00 km** finish line.

Designed as a clean reference project for vanilla web engineering, it pairs native ES modules (`<script type="module">`) and HTML5 2D Canvas rendering with responsive HUD states, `localStorage` persistence, and an interactive keyboard-control guide.

## Screenshots

| Sunset Highway Gameplay | Welcome Screen & Garage |
| :---: | :---: |
| <img src="docs/screenshots/gameplay.png" alt="Gameplay view" width="400"> | <img src="docs/screenshots/welcome.png" alt="Welcome menu and controls" width="400"> |

## Core Gameplay & Mechanics

- **Checkpoint Time Attack**: Start with **30.0s** on the clock. Drive over the hourglass marker halfway to each checkpoint (and the finish) for `+10s`. Passing checkpoints at `1.5 km`, `3.0 km`, and `4.5 km` awards `+30s` and triggers a HUD bonus pulse.
- **Road & Curve Physics**: Segment-based pseudo-3D projection with sinusoidal curves, off-road speed drag, camera shake, and a live vertical mini-map.
- **Difficulty Levels**: Easy, Medium and Hard put 9, 14 or 18 cars on the road. On Medium some cars change lanes; on Hard some also swerve into your path.
- **Crash Penalty**: Every collision takes 1s off the clock, shown as a red `-1 s` effect.
- **Traffic & Collisions**: AI traffic spawns across three lanes (`-0.65`, `0`, `+0.65`) with relative speed checks, glancing lateral bumps, and recycling ahead of the player.
- **Vehicle Presentation**: Real-time steering roll tilt, speed-linked vertical bobbing, twin racing stripes, rear wing, rim shading, exhaust glow above 35% throttle, and brake-light bloom.
- **Sound**: Engine note that revs and shifts with speed, plus a tyre screech under braking an impact thud on collisions applause when you finish and a disappointed crowd when time runs out, synthesized with the Web Audio API.
- **Adaptive Controls**: Full `WASD` and Arrow-key support with live keycap highlighting on the menu, automatic pause on window blur (`P` or tap to resume), and an on-screen touch pad on mobile devices.
- **Local Persistence**: Automatically stores best distance (`coast-best`), fastest finish time (`coast-time-easy`, `-medium`, `-hard`), and chosen car (`coast-car`) in `localStorage`.

## Architecture

The codebase is organized by responsibility so simulation, rendering, input, and UI remain decoupled:

```text
coast-run/
├── .github/workflows/pages.yml   # Automated GitHub Pages deployment
├── docs/screenshots/
│   ├── gameplay.png
│   └── menu.png
├── styles/main.css               # Layout, HUD states, keycap guide, responsive rules
├── src/
│   ├── audio/
│   │   └── SoundController.js    # Synthesized engine, brake and crash sounds
│   ├── core/
│   │   ├── Config.js             # Immutable tuning constants & derived distances
│   │   ├── Game.js               # State machine, fixed/clamped RAF loop, win/loss flow
│   │   ├── InputManager.js       # Keyboard, blur, pointer/touch & keycap state sync
│   │   └── Storage.js            # Safe localStorage wrapper
│   ├── entities/
│   │   ├── Track.js              # Track segment builder & curve lookup
│   │   ├── PlayerCar.js          # Acceleration, steering, off-road drag, roll tilt
│   │   └── TrafficManager.js     # Traffic lifecycle & collision resolution
│   ├── rendering/
│   │   ├── Renderer.js           # Sky, projection, road strips, palm culling, minimap
│   │   └── Sprites.js            # Procedural car & offscreen palm sprite generators
│   ├── ui/
│   │   ├── CarPicker.js          # Swipeable car color preview
│   │   └── HudController.js      # DOM HUD updates, timer warnings, menu states
│   └── main.js                   # Application bootstrap
├── icons/                        # Favicon and home screen icon
├── index.html
└── .gitignore
```

## Controls

| Action | Primary | Alternative | Notes |
| :--- | :---: | :---: | :--- |
| Accelerate | `W` | `↑` | Auto-accelerates on touch devices unless braking |
| Brake | `S` | `↓` | Activates brake-light bloom & deceleration |
| Steer Left | `A` | `←` | Speed-scaled lateral steering with slight speed loss |
| Steer Right | `D` | `→` | Speed-scaled lateral steering with slight speed loss |
| Pause / Resume | `P` | Pause button, then Resume | Also pauses automatically on window blur |
| Mute / Unmute | `M` | — | Toggles all game sounds |
| Return to Menu | `R` | Restart button | Resets active run and clears held keys |
| Start / Race Again | `Space` | Start Race button | Launches from the title/results overlay |

## Running Locally

Because ES modules require HTTP rather than `file://`, serve the project directory with any static web server:

```bash
# Node (run inside coast-run/)
npx serve

# Python (run from parent directory)
python3 -m http.server 8080 --directory coast-run
```

Then open the local URL printed in your terminal (e.g., `http://localhost:3000` or `http://localhost:8080`).

## Configuration & Tuning

Key gameplay parameters live in `src/core/Config.js`:

- `INITIAL_TIME` / `CHECKPOINT_BONUS`: Starting countdown (`30`) and checkpoint reward (`30`).
- `CHECKPOINT_METERS` / `CHECKPOINT_COUNT`: Spacing (`1500`) and total legs (`4`, yielding a `6.00 km` race).
- `MAX_SPEED` / `TRAFFIC_COUNT`: Top simulation speed (`12000`) and active traffic density (`9`).
- `DRAW` / `SEG`: Horizon draw distance (`140` segments) and segment length (`200`).
