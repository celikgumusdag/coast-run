import { STATS } from '../../src/config/stats';
import { type CarSpec, PlayerCar } from '../../src/entities/PlayerCar';

export const testCar = (car: keyof typeof STATS = 'pickup'): PlayerCar =>
  new PlayerCar<CarSpec>({ id: 'test', name: 'Test', traffic: '#000', stats: STATS[car] });
