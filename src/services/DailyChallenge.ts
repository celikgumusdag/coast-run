import { CHALLENGES, type Challenge, challengeReward, type RaceReport } from '../config/challenges';
import type { StorageService } from './Storage';

/** The number of the day where the player is. */
export const dayNumber = (now: Date): number =>
  Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);

/** A reason to come back tomorrow: one challenge a day, worth more for every day in a row. */
export class DailyChallenge {
  constructor(
    private readonly storage: StorageService,
    private readonly now: () => Date = () => new Date(),
  ) {}

  get challenge(): Challenge {
    const challenge = CHALLENGES[dayNumber(this.now()) % CHALLENGES.length];
    if (!challenge) throw new Error('There are no challenges');
    return challenge;
  }

  get done(): boolean {
    const { day, length } = this.storage.getStreak();
    return length > 0 && day === dayNumber(this.now());
  }

  /** Days in a row, counting today's as if it were done. */
  get streak(): number {
    const { day, length } = this.storage.getStreak();
    const today = dayNumber(this.now());
    if (this.done) return length;
    return length > 0 && day === today - 1 ? length + 1 : 1;
  }

  get reward(): number {
    return challengeReward(this.streak);
  }

  /** Returns the dollars earned: nothing if the race missed it or it was done already. */
  finish(race: RaceReport): number {
    if (this.done || race.toddler || !this.challenge.done(race)) return 0;
    const { reward, streak } = this;
    this.storage.setStreak({ day: dayNumber(this.now()), length: streak });
    return reward;
  }
}
