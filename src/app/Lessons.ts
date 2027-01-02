import type { InputState } from '../input/InputState';
import type { StorageService } from '../services/Storage';

/** Seconds a hint stays at least, so that it can be read. */
const READ = 1.6;

interface Moment {
  readonly speedKmh: number;
  readonly burning: boolean;
  readonly drifting: boolean;
  readonly input: InputState;
}

interface Lesson {
  readonly keys: string;
  readonly touch: string;
  readonly learned: (now: Moment, seconds: number) => boolean;
}

const LESSONS: readonly Lesson[] = [
  {
    keys: 'Hold W or ↑ to drive',
    touch: 'You drive by yourself. Just steer!',
    learned: ({ speedKmh }) => speedKmh > 90,
  },
  {
    keys: 'Steer with A D or ← →',
    touch: 'Hold the left or right side to steer',
    learned: ({ input: { keys } }) => Boolean(keys.left || keys.right),
  },
  {
    keys: 'Hold S or Shift for NOS',
    touch: 'Hold NOS for a burst of speed',
    learned: ({ burning }) => burning,
  },
  {
    keys: 'Collect $ to buy faster cars',
    touch: 'Collect $ to buy faster cars',
    learned: (_, seconds) => seconds > 3.5,
  },
  {
    keys: 'Hold the wheel into a bend to drift',
    touch: 'Hold a side into a bend to drift',
    learned: ({ drifting }, seconds) => drifting || seconds > 8,
  },
  {
    keys: 'Reach the checkpoint in time!',
    touch: 'Reach the checkpoint in time!',
    learned: (_, seconds) => seconds > 3.5,
  },
];

/** Teaches a new player to drive during the first race, one short hint at a time. */
export class Lessons {
  private index: number;
  private shownFor = 0;
  /** Doing something once while its hint shows is enough. */
  private learned = false;

  constructor(private readonly storage: StorageService) {
    this.index = storage.getLessons();
  }

  /** The hint to show now; empty when there is nothing left to learn. */
  step(dt: number, now: Moment): string {
    const lesson = LESSONS[this.index];
    if (!lesson) return '';
    this.shownFor += dt;
    this.learned ||= lesson.learned(now, this.shownFor);
    if (this.learned && this.shownFor >= READ) {
      this.index++;
      this.shownFor = 0;
      this.learned = false;
      this.storage.setLessons(this.index);
    }
    const current = LESSONS[this.index];
    if (!current) return '';
    return now.input.touch ? current.touch : current.keys;
  }
}
