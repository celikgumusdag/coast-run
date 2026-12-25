import { describe, expect, it } from 'vitest';
import { RaceSession } from '../../src/app/RaceSession';
import { CONFIG, MARKER_OFFSET, PLAYER_Z } from '../../src/config/game';
import { PlayerCar } from '../../src/entities/PlayerCar';
import { Track } from '../../src/entities/Track';
import { TrafficManager } from '../../src/entities/traffic/TrafficManager';
import { ClassicMode } from '../../src/modes/ClassicMode';
import type { World } from '../../src/modes/GameMode';
import { ToddlerMode } from '../../src/modes/ToddlerMode';

function world(position = 0): World {
  const player = new PlayerCar({ id: 'test', name: 'Test', traffic: '#000' });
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

  it('brings in Hard traffic after 6 km', () => {
    const km = CONFIG.METERS_PER_UNIT * 1000;
    const scene = world(7 * km);
    new ToddlerMode().step(0, new RaceSession(), scene);
    expect(scene.traffic.level.cars).toBe(18);
  });
});
