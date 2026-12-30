import { cached, clamp, ell, hex, Layer, outline, rect, stamp } from './draw';
import { WORDS_END } from './layout';
import { DARK, HONEY } from './palette';

const MANY = 5;
/** Art pixels a second. */
const SPEED = 135;
/** When the first one gets to the ring, in seconds after the honey. */
const FIRST = 0.85;
/** How long before that they come out of the trees. Going home takes as long. */
const TRIP = 0.65;

/** They circle the points in a wide ring, with its middle this far up, over the flames. */
const RING = { x: 51, y: 24 };
const OVER_FIRE = -71;
/** Room for a bee above the ring. */
const BEE = 8;
/**
 * How high they circle, with this much screen above the foot of the fire. Where that's short, like
 * over a keyboard, the ring is lower and flatter to stay out of the words at the top.
 */
export function ringIn(above: number) {
  const room = above - WORDS_END;
  const flat = clamp(room / 100, 0.5, 1);
  return { y: Math.max(OVER_FIRE, RING.y * flat + BEE - room), flat };
}

/** Points along the ring, one art pixel apart, between two angles counted from the right. */
function walk(from: number, to: number) {
  const points: { x: number; y: number }[] = [];
  for (let a = from; a < to;) {
    points.push({ x: Math.cos(a) * RING.x, y: -Math.sin(a) * RING.y });
    a += 1 / Math.hypot(Math.sin(a) * RING.x, Math.cos(a) * RING.y);
  }
  return points;
}
/** Three quarters of the way round. They join it from the trees on the left, and leave to them. */
const ROAD = walk(-0.72 * Math.PI, 0.8 * Math.PI);
/** Half a gap between bees. Every other one flies the road upside down, so this spaces them evenly. */
const APART = walk(0, 2 * Math.PI).length / MANY / 2;
/** The dotted line behind each one. A dot stays where it was dropped. */
const DOTS = 4;
const DOT_GAP = 8;
/** Until the last one and its dots are out of sight, in seconds. */
export const BEES_FOR = FIRST + (ROAD.length + MANY * APART + DOTS * DOT_GAP) / SPEED + TRIP;

/**
 * Where the road is after `far` art pixels, with `side` of them from the fire to the edge of the
 * screen. Off the ring it runs straight on. On a wide screen they rush there to be in time.
 */
function roadAt(far: number, side: number) {
  const end = far < 0 ? 0 : ROAD.length - 2;
  if (far >= 0 && far <= end) return ROAD[Math.round(far)];
  const { x, y } = ROAD[end];
  const next = ROAD[end + 1];
  const off = far - end;
  const trip = TRIP * SPEED;
  const rush = off * (1 + Math.max(0, side / trip - 1) * (Math.abs(off) / trip));
  return { x: x + (next.x - x) * rush, y: y + (next.y - y) * rush };
}

const WING = hex('#eaf6ff');
const WING_SHADE = hex('#9fc3d8');
const STRIPE = hex('#2a160e');
const SHINE = hex('#ffeccb');
/** Facing right with its wings up or down, or seen from the front while it turns round. */
const beePicture = cached((key) => {
  const [turning, up] = [...key].map(Number);
  const d = new Layer(13, 11, 6, 6);
  const long = turning ? 2 : 4;
  ell(d, 0, 1, long, 2.6, HONEY[1]);
  rect(d, 1 - long, -1, turning ? 2 : 5, 1, HONEY[2]);
  for (const x of turning ? [-1] : [-2, 1]) rect(d, x, -1, 1, 5, STRIPE);
  rect(d, long - 1, 0, 2, 3, STRIPE);
  d.set(long, 0, SHINE);
  if (up) {
    rect(d, -2, -5, 2, 4, WING);
    if (!turning) rect(d, 1, -4, 2, 3, WING);
    d.set(0, -3, WING_SHADE);
  } else {
    rect(d, turning ? -2 : -4, -3, turning ? 3 : 4, 2, WING);
    rect(d, 1, -3, turning ? 1 : 2, 2, WING_SHADE);
  }
  outline(d, DARK);
  return d;
});

/** In from the trees, round the points and home again. `age` is in seconds since the honey. */
export function drawBees(d: Layer, age: number) {
  const ring = ringIn(d.oy);
  for (let i = 0; i < MANY; i++) {
    const way = i % 2 ? -1 : 1;
    const side = way > 0 ? d.ox : d.w - d.ox;
    const spot = (far: number) => {
      const { x, y } = roadAt(far, side);
      return { x: x * way, y: ring.y + (y * way + Math.sin(far * 0.1 + i * 2) * 1.4) * ring.flat };
    };
    const far = (age - FIRST) * SPEED - i * APART;
    for (let n = 1; n <= DOTS; n++) {
      const dot = spot((Math.floor(far / DOT_GAP) - n) * DOT_GAP);
      d.set(dot.x, dot.y + 1, HONEY[n > DOTS / 2 ? 0 : 1]);
    }
    const at = spot(far);
    const across = spot(far + 1).x - at.x;
    const key = `${Math.abs(across) < 0.45 ? 1 : 0}${Math.floor(age * 12.5 + i / 2) % 2}`;
    stamp(d, beePicture(key), at.x, at.y, { flip: across < 0 });
  }
}
