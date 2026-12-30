import type { Night, Rarity } from '../../../shared/api';
import {
  burnTime,
  fireAt,
  NIGHT_SECONDS,
  POINTS,
  SECONDS_ADDED,
  START_SECONDS,
  type Log,
} from '../../../shared/rules';
import { BEES_FOR } from '../art/bees';
import { leapAt } from '../art/fire';
import type { SceneView } from '../art/view';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  full: number;
}
/** An answer the fire took, and how many seconds ago. */
interface Fed {
  id: number;
  name: string;
  rarity: Rarity;
  age: number;
}

/** How many sparks an answer throws up, and how fast the quickest ones go. */
const SPARKS: Record<Rarity, { many: number; fastest: number }> = {
  common: { many: 5, fastest: 140 },
  uncommon: { many: 7, fastest: 140 },
  rare: { many: 12, fastest: 140 },
  legendary: { many: 34, fastest: 260 },
};
/** How long an answer takes to fly from the box into the fire, in seconds. */
const FLIES_FOR = 0.34;
/** Before honey roars, the fire holds its breath this long and sinks by this much. */
const HUSH_FOR = 0.3;
const HUSH = 0.7;
const burstsAt = (rarity: Rarity) => FLIES_FOR + (rarity === 'legendary' ? HUSH_FOR : 0);
/** When the points show once the flames leap, in seconds. Honey lets the fire roar first. */
const showsAt = (rarity: Rarity) => (rarity === 'legendary' ? 0.4 : 0);
/** And for how long. */
const showsFor = (rarity: Rarity) => (rarity === 'legendary' ? 2.6 : 1);
/** How long they then take to fade out. The same as `fade` in style.css. */
const FADE_FOR = 0.25;
/** By now the flames are back to normal and the points are gone, whatever went in. */
const SETTLED = 3.3;
/** With this much fuel left, in seconds, it starts to get dark and cold. */
const DANGER_BELOW = 20;
/** With this much left, in seconds, people who can't see the fire are told. */
const LOW_BELOW = 8;
/** When the sky starts to lighten, in seconds. */
const DAWN_FROM = 54;
/** Once the fire will last until sunrise, the rest of the night goes by in this many seconds. */
const SKIP_FOR = 2.5;
/** Long enough for an ending to have played out, in seconds. */
const LONG_AGO = 20;
/** With this much fuel, in seconds, the fire is as big as it gets. */
const FULL = 30;
/** How big the fire is drawn with this much fuel, in seconds. */
const sizeFor = (fuel: number) => 0.02 + 0.93 * Math.min(1, fuel / FULL);
const spread = (size: number) => (Math.random() - 0.5) * size;

/** The moving parts of one run. Knows nothing about React or the network. */
export class Campfire {
  logs: Log[] = [];
  /** For screen readers: what the last answer was and gave, or that the fire is low. */
  said = '';
  over = false;
  private startedAt: number | null = null;
  private endedAt: number | null = null;
  /** How a night that was played earlier ended. */
  private endedWell: boolean | null = null;
  private sparks: Spark[] = [];
  /** How much of the night has been skipped, and how fast it's being skipped. */
  private skipped = 0;
  private skipping = 0;
  private low = false;
  private size = 1;
  private danger = 0;
  private dawn = 0;
  /** Answers on their way into the fire. They already count, but the fire doesn't show it yet. */
  private coming: Fed[] = [];
  /** Answers the flames are still leaping for, oldest first. */
  private fed: Fed[] = [];
  private hush = 0;
  /** Seconds since the honey the bees came for. */
  private bees: number | null = null;
  private nextId = 1;

  get started() {
    return this.startedAt !== null;
  }
  /**
   * Takes over the backend's clock and logs, when the night starts and after losing touch. Returns
   * a log that landed without us hearing about it, for `addLog`. There's never more than one,
   * because answers are sent one at a time.
   */
  catchUp({ elapsed, logs }: Night, now: number): Rarity | undefined {
    const known = this.started ? this.logs.length : logs.length;
    this.startedAt = now - elapsed;
    this.logs = logs.slice(0, known);
    return logs[known]?.rarity;
  }
  /** The night was played earlier today, and not just now. */
  get isOld() {
    return this.endedWell !== null;
  }
  elapsed(now: number) {
    if (this.startedAt === null) return 0;
    return (this.endedAt ?? now) - this.startedAt + this.skipped;
  }
  /** Known as soon as the fire has enough fuel to last until sunrise. */
  get survived() {
    return this.endedWell ?? burnTime(this.logs) >= NIGHT_SECONDS;
  }
  /** Seconds left until the fire goes out. */
  fuel(now: number) {
    return this.started ? fireAt(this.logs, this.elapsed(now)).fuel : START_SECONDS;
  }
  untilSunrise(now: number) {
    return Math.max(0, NIGHT_SECONDS - this.elapsed(now));
  }
  /** The fire went out, or the sun came up. */
  isDone(now: number) {
    return this.started && this.elapsed(now) >= burnTime(this.logs);
  }
  end(now: number) {
    this.endedAt ??= Math.min(now, this.startedAt! + burnTime(this.logs) - this.skipped);
    this.over = true;
    this.said = '';
  }

  /** For someone who comes back later the same day. Everything has settled down by now. */
  showEnding(seconds: number, now: number) {
    this.endedAt = now - LONG_AGO;
    this.startedAt = this.endedAt - seconds;
    this.over = true;
    this.endedWell = seconds >= NIGHT_SECONDS;
    this.size = this.endedWell ? 0.55 : 0;
    this.danger = this.endedWell ? 0 : 1;
    this.dawn = this.endedWell ? 1 : 0;
  }

  /** The seconds count at once. The fire only shows it when the word has flown in. */
  addLog(name: string, rarity: Rarity, now: number) {
    // The backend took this answer, so it landed in time even if the reply was slow.
    const at = Math.min(this.elapsed(now), burnTime(this.logs) - 0.001);
    this.logs.push({ at, rarity });
    if (this.survived) this.skipping = Math.max(0, this.untilSunrise(now) / SKIP_FOR - 1);
    this.coming.push({ id: this.nextId++, name, rarity, age: 0 });
  }

  /** The flames leap, the sparks fly and the points are on their way. */
  private burst(answer: Fed) {
    const { name, rarity } = answer;
    this.fed.push({ ...answer, age: 0 });
    this.said = `${name} +${POINTS[rarity]}`;
    // Bees that are already up finish their round. They're here for this one too.
    if (rarity === 'legendary') this.bees ??= 0;
    this.throwSparks(rarity);
  }

  private throwSparks(rarity: Rarity) {
    const { many, fastest } = SPARKS[rarity];
    for (let i = 0; i < many; i++) {
      const angle = -Math.PI / 2 + spread(2);
      const speed = 60 + Math.random() * (fastest - 60);
      const life = 0.4 + Math.random() * 0.8;
      this.sparks.push({
        x: spread(16),
        y: -10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        full: life,
      });
    }
  }

  /** Moves the answers along, from the box into the fire until it has settled down again. */
  private feed(dt: number) {
    for (const answer of [...this.coming, ...this.fed]) answer.age += dt;
    if (this.bees !== null && (this.bees += dt) > BEES_FOR) this.bees = null;
    const bursts = ({ rarity, age }: Fed) => age >= burstsAt(rarity);
    this.coming.filter(bursts).forEach((answer) => this.burst(answer));
    this.coming = this.coming.filter((answer) => !bursts(answer));
    this.fed = this.fed.filter(({ age }) => age < SETTLED);
    // Only honey is still coming once its word is in the fire.
    const hush = this.coming.some(({ age }) => age >= FLIES_FOR) ? HUSH : 0;
    this.hush += (hush - this.hush) * Math.min(1, dt * 12);
  }

  step(dt: number, now: number) {
    this.feed(dt);
    if (!this.over) this.skipped += Math.min(dt * this.skipping, this.untilSunrise(now));

    // Without what's still in the air.
    const inAir = this.coming.reduce((sum, { rarity }) => sum + SECONDS_ADDED[rarity], 0);
    const fuel = Math.max(0, this.fuel(now) - inAir);
    const won = this.survived && !inAir;
    const lost = this.over && !this.survived;
    const low = this.started && !this.over && !won && fuel < LOW_BELOW;
    if (low && !this.low) this.said = 'The fire is low.';
    this.low = low;
    let size = 1; // Roaring on the home page
    if (lost) size = 0;
    else if (won) size = 0.55;
    else if (this.started) size = sizeFor(fuel);
    let danger = this.started ? Math.max(0, 1 - fuel / DANGER_BELOW) : 0;
    if (lost) danger = 1;
    else if (won) danger = 0;
    // The sun itself waits until the night is won.
    const late = Math.max(0, this.elapsed(now) - DAWN_FROM) / (NIGHT_SECONDS - DAWN_FROM);
    const dawn = this.over && this.survived ? 1 : 0.7 * late ** 1.5;
    // It grows quickly, but never in one jump. Burning down is slow.
    this.size += (size - this.size) * Math.min(1, dt * (size > this.size ? 10 : 3));
    // The dark is thrown back much faster than it creeps in.
    this.danger += (danger - this.danger) * Math.min(1, dt * (danger < this.danger ? 9 : 3));
    this.dawn += (dawn - this.dawn) * Math.min(1, dt * 1.5);
    if (dawn - this.dawn < 0.002) this.dawn = dawn;
    this.sparks = this.sparks.filter((spark) => {
      spark.life -= dt;
      // They slow down and burn out in the air, so nothing falls back on the fire.
      spark.vx -= spark.vx * 1.6 * dt;
      spark.vy -= spark.vy * 1.6 * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      return spark.life > 0;
    });
  }

  view(now: number): SceneView {
    return {
      t: now,
      fire: this.size * (1 - this.hush),
      leap: Math.max(0, ...this.fed.map(({ rarity, age }) => leapAt(rarity, age))),
      honeys: this.fed.filter(({ rarity }) => rarity === 'legendary').map(({ age }) => age),
      bees: this.bees,
      happy: ['rare', 'legendary'].includes(this.reward?.rarity ?? ''),
      night: Math.min(1, this.elapsed(now) / NIGHT_SECONDS),
      dawn: this.dawn,
      danger: this.danger < 0.01 ? 0 : this.danger,
      ending:
        this.endedAt === null
          ? null
          : { kind: this.survived ? 'sunrise' : 'caught', age: now - this.endedAt },
      sparks: this.sparks.map(({ x, y, life, full }) => ({
        x,
        y,
        left: life / full,
      })),
    };
  }

  /** The words on their way from the box to the fire. */
  get flying() {
    // Without the age. It's new every frame, and the page would be too.
    return this.coming
      .filter(({ age }) => age < FLIES_FOR)
      .map(({ id, name, rarity }) => ({ id, name, rarity }));
  }

  /**
   * What the last answer gave, over the fire. The next one's points take its place. Leaves out the
   * seconds it added, so players have to judge the fire by looking at it.
   */
  get reward() {
    const [last] = this.fed
      .map(({ id, rarity, age }) => ({ id, rarity, up: age - showsAt(rarity) }))
      .filter(({ up }) => up >= 0)
      .sort((a, b) => a.up - b.up);
    if (!last) return null;
    const { id, rarity, up } = last;
    const left = showsFor(rarity) - up;
    return left > -FADE_FOR ? { id, rarity, leaving: left <= 0 } : null;
  }
}
