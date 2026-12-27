import { drawBear, drawHidingBear, drawSeat, type BearState } from './bear';
import { clamp, hex, Layer } from './draw';
import { drawFire, drawSparks, flicker } from './fire';
import { paintGround } from './ground';
import { paintHills } from './hills';
import { Land } from './land';
import { BEAR, HORIZON, TENT, type Frame } from './layout';
import { drawLog, drawPile } from './logs';
import { drawMist, drawMonsters } from './monsters';
import { drawParty } from './party';
import {
  drawBirds,
  drawClouds,
  drawMoon,
  drawShootingStar,
  drawStars,
  drawSun,
  paintSky,
} from './sky';
import { DARK } from './palette';
import { paintTent } from './tent';
import { paintTrees } from './trees';
import type { SceneView } from './view';
import { drawVignette } from './vignette';

let land: Land | null = null;
let builtFor: Frame = { w: 0, h: 0, x: 0, y: 0 };
/**
 * The landscape takes a moment to draw, so it's kept while the camera moves over it, like when a
 * phone's keyboard opens.
 */
function getLand(frame: Frame) {
  const { w, h, x, y } = frame;
  const same = land && w === builtFor.w && Math.abs(x - builtFor.x) < 8;
  if (same && x <= land!.ox && w - x <= land!.right && y <= land!.oy && h - y <= land!.bottom)
    return land!;
  const up = Math.max(y, same ? land!.oy : 0) + 24;
  const down = Math.max(h - y, same ? land!.bottom : 0) + 24;
  land = new Land(w + 16, up + down, x + 8, up);
  builtFor = frame;
  paintSky(land);
  paintHills(land);
  paintGround(land);
  paintTrees(land);
  paintTent(land);
  return land;
}

const FIREFLY = hex('#d9ee7a');
function drawFireflies(d: Layer, t: number) {
  for (let i = 0; i < 7; i++) {
    if (Math.sin(t * 1.6 + i * 2.1) < 0.2) continue;
    const x = (i - 3) * 31 + Math.sin(t * 0.5 + i) * 11;
    d.set(x, HORIZON + 22 + ((i * 17) % 70) + Math.sin(t * 0.8 + i * 2) * 6, FIREFLY);
  }
}

const RUN_FROM = 0.45;
const RUN_FOR = 1.25;
/** He drops his marshmallow and runs behind the fire to the tent. */
function drawFleeingBear(d: Layer, state: Omit<BearState, 'pose'>, age: number) {
  const k = clamp((age - RUN_FROM) / RUN_FOR);
  if (k >= 1) return drawHidingBear(d, state.t);
  if (!k) return drawBear(d, BEAR.x, BEAR.y, { ...state, pose: 'watch' });
  const x = BEAR.x + (TENT.x - BEAR.x) * k;
  const y = BEAR.y + (TENT.y - BEAR.y) * k - Math.abs(Math.sin(k * 14)) * 4;
  drawBear(d, x, y, { ...state, pose: 'run' }, { scale: 1 - 0.38 * k });
}

export function renderScene(data: Uint32Array, frame: Frame, view: SceneView) {
  const { t, fire, dawn, danger, ending, flare, toast } = view;
  const land = getLand(frame);
  const d = new Layer(frame.w, frame.h, frame.x, frame.y, data);
  const caught = ending?.kind === 'caught' ? ending.age : null;
  const sunrise = ending?.kind === 'sunrise' ? ending.age : null;

  const reach =
    (18 + 165 * fire ** 1.15) * (0.8 + 0.2 * flicker(t)) + (flare ? flare.left * 26 : 0);
  land.light(data, frame, { reach, dawn, danger });
  drawStars(d, land, t, dawn);
  // Everything after this stands out from the dark: the moon, eyes, monsters and the camp.
  drawVignette(d, { fire: fire + (flare ? flare.left * 0.25 : 0), dawn });
  const high = -Math.min(150, frame.y * 0.74);
  // Short screens only have room for the logo up there.
  if (dawn < 0.6 && frame.y > 118)
    drawMoon(d, land, 16, high + (HORIZON + 8 - high) * view.night ** 1.4);
  else if (dawn >= 0.6) drawSun(d, land, -14, HORIZON + 4 - 66 * clamp((dawn - 0.66) / 0.34));
  drawClouds(d, land, { t, fire, dawn });
  if (dawn < 0.2) drawShootingStar(d, land, t);

  if (sunrise === null) drawMonsters(d, { t, danger, caught, width: frame.w });
  if (dawn < 0.5) drawFireflies(d, t);
  drawMist(d, { t, danger, width: frame.w });
  const dark = Math.round(clamp(1 - fire * 1.6 - dawn) * 4) / 4;
  const shade = { tint: DARK, amount: dark * 0.72 };
  drawPile(d, shade);
  // He sits behind the fire, so it's drawn over him.
  drawSeat(d, BEAR.x, BEAR.y, shade);
  const bear = { t, fire, dawn, danger, toast };
  if (sunrise !== null) {
    const hop = Math.round(Math.abs(Math.sin(t * 5)) * 6);
    const flip = Math.floor((t * 5) / Math.PI / 2) % 2 > 0;
    drawBear(d, BEAR.x, BEAR.y - hop, { ...bear, pose: 'cheer' }, { flip });
  } else if (caught !== null) drawFleeingBear(d, bear, caught);
  else {
    const pose = view.falling.length ? 'look up' : 'watch';
    drawBear(d, BEAR.x, BEAR.y, { ...bear, pose });
  }
  drawFire(d, { t, fire, flare });
  if (sunrise !== null) {
    drawBirds(d, t, sunrise);
    drawParty(d, { t, age: sunrise, width: frame.w });
  }
  for (const log of view.falling) drawLog(d, log.x, log.y, log.angle, log.rarity);
  drawSparks(d, view.sparks);
}
