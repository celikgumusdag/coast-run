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
