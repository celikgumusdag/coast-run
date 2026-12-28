import { describe, expect, it } from 'vitest';
import { PLAYER_Z } from '../../src/config/game';
import { LEVELS } from '../../src/config/levels';
import { CutIn } from '../../src/entities/traffic/behaviors/CutIn';
import { Weave } from '../../src/entities/traffic/behaviors/Weave';
import { LANE_GAP, LANES } from '../../src/entities/traffic/lanes';
import { TrafficCar } from '../../src/entities/traffic/TrafficCar';
import { TrafficManager } from '../../src/entities/traffic/TrafficManager';
import { testCar } from './helpers';

const player = () => testCar();

describe('driving behaviours', () => {
  it('cuts into the lane of an approaching player, only once', () => {
    const car = new TrafficCar(0, 0, 1000, '#fff', new CutIn(5000));
    car.steer(1, { gap: 1000, playerX: 0.5, playerSpeed: 2000 });
    expect(car.x).toBe(LANE_GAP);
    car.steer(1, { gap: 1000, playerX: -0.5, playerSpeed: 2000 });
    expect(car.x).toBe(LANE_GAP);
  });

  it('weaves to a neighbouring lane once its wait is over', () => {
    const car = new TrafficCar(0, LANE_GAP, 1000, '#fff', new Weave(1, () => 0));
    car.steer(0.5, { gap: 0, playerX: 0, playerSpeed: 0 });
    expect(car.targetX).toBe(LANE_GAP);
    car.steer(0.6, { gap: 0, playerX: 0, playerSpeed: 0 });
    expect(car.targetX).toBe(0);
  });
});

describe('TrafficManager', () => {
  it('puts as many cars on the road as the level asks for', () => {
    const traffic = new TrafficManager();
    traffic.level = LEVELS.hard;
    traffic.reset();
    expect(traffic.cars).toHaveLength(18);
  });

  it('reports a crash and slows the player', () => {
    const traffic = new TrafficManager(() => 0.5);
    const me = player();
    me.speed = 12000;
    traffic.cars = [new TrafficCar(PLAYER_Z, 0, 3000, '#fff', new CutIn(0))];
    expect(traffic.update(0, me)).toBe(true);
    expect(me.speed).toBeLessThan(6000);
  });

  it('notices when the player squeezes past a car at speed', () => {
    const passes = (x: number, speed: number) => {
      const traffic = new TrafficManager(() => 0.5);
      const me = player();
      Object.assign(me, { pos: 10_000, x: 0, speed });
      traffic.cars = [new TrafficCar(me.pos - 1, x, 4000, '#fff', new CutIn(0))];
      traffic.update(0, me);
      expect(traffic.closePasses).toBe(0); // not before it is certain
      traffic.update(0.5, me);
      return traffic.closePasses;
    };
    expect(passes(0.45, 11_000)).toBe(1);
    expect(passes(0.65, 11_000)).toBe(0);
    expect(passes(0.45, 4500)).toBe(0);
  });

  it('pays nothing for ramming through a group of cars', () => {
    const traffic = new TrafficManager(() => 0.5);
    const me = testCar('patrol'); // hardly slows down in a crash
    Object.assign(me, { pos: 10_000, x: 0, speed: 14_000 });
    const at = me.pos + PLAYER_Z;
    traffic.cars = [
      new TrafficCar(at + 100, -0.45, 3000, '#fff', new CutIn(0)),
      new TrafficCar(at + 900, 0, 3000, '#fff', new CutIn(0)),
      new TrafficCar(at + 1000, 0.45, 3000, '#fff', new CutIn(0)),
    ];
    let [passes, crashes] = [0, 0];
    for (let frame = 0; frame < 60; frame++) {
      me.pos += me.speed / 60;
      if (traffic.update(1 / 60, me)) crashes++;
      passes += traffic.closePasses;
    }
    expect(crashes).toBeGreaterThan(0);
    expect(passes).toBe(0);
  });

  it('lets a passed car overtake a player who stops, without driving through', () => {
    const traffic = new TrafficManager(() => 0.5);
    const me = player();
    me.pos = 10_000;
    traffic.cars = [new TrafficCar(me.pos - 1, 0, 4000, '#fff', new CutIn(0))];
    traffic.update(0, me);
    const [car] = traffic.passed;
    expect(car).toBeDefined();
    expect(traffic.cars[0]).not.toBe(car);

    for (let frame = 0; frame < 120; frame++) {
      expect(traffic.update(1 / 60, me)).toBe(false);
      const gap = (car?.z ?? 0) - me.pos - PLAYER_Z;
      if (Math.abs(gap) < 220) expect(Math.abs((car?.x ?? 0) - me.x)).toBeGreaterThanOrEqual(0.4);
    }
    expect(car?.z).toBeGreaterThan(me.pos + PLAYER_Z);
  });

  it('always leaves a lane open on Hard', () => {
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const traffic = new TrafficManager(random);
    traffic.level = LEVELS.hard;
    traffic.reset();
    const me = player();
    me.x = 9; // off to the side: drives the whole road without crashing
    me.speed = 9000;

    let walls = 0;
    for (let frame = 0; frame < 60 * 300; frame++) {
      me.pos += me.speed / 60;
      traffic.update(1 / 60, me);
      const ahead = [...traffic.cars, ...traffic.passed].filter((car) => {
        const gap = car.z - me.pos - PLAYER_Z;
        return gap > 0 && gap < 20_000;
      });
      // Slightly shorter than the rule, to allow for one frame's movement.
      const blocked = ahead.some((rear) => {
        const stretch = ahead.filter((car) => car.z >= rear.z && car.z - rear.z < 2800);
        return LANES.every((lane) => stretch.some((car) => Math.abs(car.x - lane) < 0.4));
      });
      if (blocked) walls++;
    }
    expect(walls).toBe(0);
  });
});
