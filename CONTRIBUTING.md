# Contributing

## Setup

```bash
npm install
npx playwright install chromium
npm run dev
```

## Before pushing

```bash
npm run lint && npm run typecheck && npm test && npm run test:e2e
```

`npm run format` fixes most lint findings.

## Where changes go

| To add... | Do this |
| :--- | :--- |
| a car | List it in `src/rendering/cars/index.ts`, shape it in `cars/shapes.ts`, and give it a price in `src/config/money.ts`, stats in `src/config/stats.ts`, a flame in `cars/flames.ts` and an engine in `src/audio/engine/profiles.ts` (the compiler insists on all of them) |
| a daily challenge | `src/config/challenges.ts` |
| something beside the road | `src/rendering/world/stretch.ts`, with plants from `plants.ts` |
| a traffic driving style | Implement `DrivingBehavior` and pick it in `TrafficFactory` |
| a game mode | Extend `GameMode` and override its hooks |
| a reaction to something in the game | Subscribe to the event in `src/app/feedback.ts` |

## Conventions

- Game rules don't touch the DOM, so they can be unit tested.
- Rendering reads the game through the `Scene` interface and never changes it.
- Random numbers and storage are injected where tests need to control them.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/).
- Don't raise the patch version; the Deploy workflow does that and writes the version notes from your commit messages.
- `scripts/badges.mjs` draws the README badges; no outside badge service is used. They follow new versions by themselves.
