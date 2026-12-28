import { describe, expect, it } from 'vitest';
import { RaceSession } from '../../src/app/RaceSession';
import {
  CHECKPOINT_DIST,
  CONFIG,
  FINISH_DIST,
  MARKER_OFFSET,
  PLAYER_Z,
} from '../../src/config/game';
import { Track } from '../../src/entities/Track';
import { Cruise } from '../../src/entities/traffic/behaviors/Cruise';
import { TrafficCar } from '../../src/entities/traffic/TrafficCar';
import { TrafficManager } from '../../src/entities/traffic/TrafficManager';
import { ClassicMode } from '../../src/modes/ClassicMode';
import type { World } from '../../src/modes/GameMode';
import { ToddlerMode } from '../../src/modes/ToddlerMode';
import { testCar } from './helpers';

function world(position = 0): World {
  const player = testCar();
  player.pos = position;
  const traffic = new TrafficManager(() => 0.5);
  traffic.cars = [];
  return {
    player,
    traffic,
    track: new Track(),
    input: { keys: {}, touch: false },
    onCrash: () => {},
  };
}

describe('ClassicMode', () => {
  it('runs the clock down until the race is lost', () => {
    const session = new RaceSession();
    session.time = 0.5;
    expect(new ClassicMode().step(1, session, world())).toBe('lost');
    expect(session.time).toBe(0);
  });

  it('rewards driving over the marker in the middle', () => {
    const session = new RaceSession();
    new ClassicMode().step(0, session, world(MARKER_OFFSET - PLAYER_Z));
    expect(session.time).toBe(CONFIG.INITIAL_TIME + CONFIG.MARKER_BONUS);
  });

  it('still gives the bonus when a crash knocks the player off the marker', () => {
    const session = new RaceSession();
    const mode = new ClassicMode();
    const scene = world(MARKER_OFFSET - PLAYER_Z - 500);
    scene.player.x = 0.2;
    scene.player.speed = 12000;
    // A slower car right in front, slightly to the left: the bump throws us right.
    scene.traffic.cars = [
      new TrafficCar(scene.player.pos + PLAYER_Z, 0, 3000, '#fff', new Cruise()),
    ];
    mode.step(0, session, scene);
    expect(scene.player.x).toBeGreaterThan(CONFIG.MARKER_HALF_WIDTH);

    scene.player.pos = MARKER_OFFSET - PLAYER_Z;
    scene.traffic.cars = [];
    mode.step(0, session, scene);
    expect(session.time).toBe(CONFIG.INITIAL_TIME - CONFIG.CRASH_PENALTY + CONFIG.MARKER_BONUS);
  });

  it('has four checkpoints before the finish at 15 km', () => {
    expect(FINISH_DIST / CHECKPOINT_DIST - 1).toBe(4);
    expect(FINISH_DIST / CONFIG.METERS_PER_UNIT).toBe(15_000);
  });

  it('is won at the finish line', () => {
    const mode = new ClassicMode();
    expect(mode.step(0, new RaceSession(), world(mode.finish))).toBe('won');
  });
});

describe('ToddlerMode', () => {
  it('never runs out of time', () => {
    const session = new RaceSession();
    session.time = 0.5;
    expect(new ToddlerMode().step(10, session, world())).toBeNull();
    expect(session.time).toBe(0.5);
  });

  it('finishes at 10 km, or at the end of a race that was nearly over', () => {
    const km = CONFIG.METERS_PER_UNIT * 1000;
    const mode = new ToddlerMode();
    mode.startFrom(4 * km);
    expect(mode.finish).toBe(10 * km);
    mode.startFrom(12 * km);
    expect(mode.finish).toBe(FINISH_DIST);
  });

  it('gets going with a finger on the fish', () => {
    const scene = world();
    const steering = { ...scene, input: { keys: { left: true }, touch: true } };
    for (let i = 0; i < 60; i++) {
      new ToddlerMode().step(1 / 60, new RaceSession(), steering);
    }
    expect(scene.player.speed).toBeGreaterThan(3000);
  });

  it.each([
    ['left', -CONFIG.TODDLER_ROAD_LIMIT],
    ['right', CONFIG.TODDLER_ROAD_LIMIT],
  ] as const)('keeps the car on the road with %s held', (side, edge) => {
    const scene = world();
    scene.player.speed = CONFIG.MAX_SPEED;
    const mode = new ToddlerMode();
    const steering = { ...scene, input: { keys: { [side]: true }, touch: true } };
    for (let i = 0; i < 120; i++) mode.step(1 / 60, new RaceSession(), steering);
    expect(scene.player.x).toBe(edge);
  });

  it('keeps the car on the road when another car bumps it', () => {
    const scene = world();
    scene.player.x = CONFIG.TODDLER_ROAD_LIMIT;
    scene.player.speed = CONFIG.MAX_SPEED;
    scene.traffic.cars = [
      new TrafficCar(scene.player.pos + PLAYER_Z, 0.4, 3000, '#fff', new Cruise()),
    ];
    new ToddlerMode().step(0, new RaceSession(), scene);
    expect(scene.player.speed).toBeLessThan(CONFIG.MAX_SPEED / 2);
    expect(scene.player.x).toBe(CONFIG.TODDLER_ROAD_LIMIT);
  });

  it('brings in Hard traffic after 6 km', () => {
    const km = CONFIG.METERS_PER_UNIT * 1000;
    const scene = world(7 * km);
    new ToddlerMode().step(0, new RaceSession(), scene);
    expect(scene.traffic.level.cars).toBe(18);
  });
});
