import { drawBear, drawHidingBear, type BearState } from './bear';
import { clamp, hex, Layer } from './draw';
import { drawEyes } from './eyes';
import { drawFire, drawSparks, flicker } from './fire';
import { paintGround } from './ground';
import { paintHills } from './hills';
import { Land } from './land';
import { drawLakeLight, paintLake } from './lake';
import { BEAR, HORIZON, TENT, type Frame } from './layout';
import { drawPile } from './logs';
import { drawMist } from './mist';
import { drawParty } from './party';
import {
  drawBirds,
  drawClouds,
  drawFallingStar,
  drawMoon,
  drawStars,
  drawSun,
  paintSky,
} from './sky';
import { DARK } from './palette';
import { drawTitle, TITLE_SEAT } from './title';
import { paintTrees } from './trees';
import type { Opening, SceneView } from './view';
import { drawVignette } from './vignette';

let land: Land | null = null;
let builtFor: Frame = { w: 0, h: 0, x: 0, y: 0 };
/** The most of the screen that's ever below the fire while playing. */
const CAMP_SHARE = 0.45;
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
  // Enough ground for the camera to come down to the camp without stopping to paint it.
  const down = Math.max(h - y, h * CAMP_SHARE, same ? land!.bottom : 0) + 24;
  land = new Land(w + 16, up + Math.ceil(down), x + 8, up);
  builtFor = frame;
  paintSky(land);
  paintHills(land);
  paintLake(land);
  paintGround(land);
  paintTrees(land);
  return land;
}

const FIREFLY = hex('#d9ee7a');
function drawFireflies(d: Layer, t: number) {
  for (let i = 0; i < 5; i++) {
    if (Math.sin(t * 1.6 + i * 2.1) < 0.2) continue;
    const x = (i - 2) * 43 + Math.sin(t * 0.5 + i) * 11;
    d.set(x, HORIZON + 22 + ((i * 17) % 70) + Math.sin(t * 0.8 + i * 2) * 6, FIREFLY);
  }
}

/** Shorter skies than this are full of words. */
const MOON_ROOM = 150;
/** How far its light reaches. */
const MOON_ROUND = 36;

const RUN_FROM = 0.45;
const RUN_FOR = 1.25;
/** He runs behind the fire to the tent. */
function drawFleeingBear(d: Layer, state: Omit<BearState, 'pose'>, age: number) {
  const k = clamp((age - RUN_FROM) / RUN_FOR);
  if (k >= 1) return drawHidingBear(d, state.t);
  if (!k) return drawBear(d, BEAR.x, BEAR.y, { ...state, pose: 'watch' });
  const x = BEAR.x + (TENT.x - BEAR.x) * k;
  const y = BEAR.y + (TENT.y - BEAR.y) * k - Math.abs(Math.sin(k * 14)) * 4;
  drawBear(d, x, y, { ...state, pose: 'run' }, { scale: 1 - 0.38 * k });
}

/** He naps on the title, then jumps off it and lands in his place by the fire. */
function drawOpening(d: Layer, state: Omit<BearState, 'pose'>, { y, drop }: Opening) {
  drawTitle(d, y, drop);
  const from = { x: TITLE_SEAT.x, y: y + TITLE_SEAT.y };
  if (!drop) return drawBear(d, from.x, from.y, { ...state, pose: 'rest' });
  const hop = Math.sin(Math.min(1, drop * 2) * Math.PI) * 10;
  drawBear(d, from.x + (BEAR.x - from.x) * drop, from.y + (BEAR.y - from.y) * drop ** 1.6 - hop, {
    ...state,
    pose: 'run',
  });
}

export function renderScene(
  data: Uint32Array,
  frame: Frame,
  view: SceneView,
  opening: Opening | null = null,
) {
  const { t, fire, dawn, danger, ending, flare } = view;
  const land = getLand(frame);
  const d = new Layer(frame.w, frame.h, frame.x, frame.y, data);
  const caught = ending?.kind === 'caught' ? ending.age : null;
  const sunrise = ending?.kind === 'sunrise' ? ending.age : null;

  const reach =
    (18 + 165 * fire ** 1.15) * (0.8 + 0.2 * flicker(t)) + (flare ? flare.left * 26 : 0);
  land.light(data, frame, { reach, dawn, danger });
  drawStars(d, land, t, dawn);
  // Everything after this stands out from the dark: the moon, the eyes and the camp.
  drawVignette(d, { fire: fire + (flare ? flare.left * 0.25 : 0), dawn });
  const high = -Math.min(150, frame.y * 0.74);
  // To the left of the words at the top, over open water.
  const moonX = -Math.round(Math.min(124, frame.x * 0.6));
  const behindTitle = opening && high - MOON_ROUND < opening.y;
  const moon = dawn < 0.6 && frame.y > MOON_ROOM && !behindTitle;
  const shining = moon || dawn >= 0.6;
  drawLakeLight(d, land, { t, x: !shining ? null : moon ? moonX : -14, dawn, fire });
  if (moon) drawMoon(d, land, moonX, high + (HORIZON + 8 - high) * view.night ** 1.4);
  else if (dawn >= 0.6) drawSun(d, land, -14, HORIZON + 4 - 66 * clamp((dawn - 0.66) / 0.34));
  drawClouds(d, land, { t, fire, dawn });
  if (dawn < 0.2) drawFallingStar(d, land, t);

  if (sunrise === null) drawEyes(d, { t, danger, width: frame.w });
  if (dawn < 0.5) drawFireflies(d, t);
  drawMist(d, { t, danger, width: frame.w });
  const dark = Math.round(clamp(1 - fire * 1.6 - dawn) * 4) / 4;
  const shade = { tint: DARK, amount: dark * 0.72 };
  drawPile(d, shade);
  const bear = { t, fire, dawn, danger };
  if (sunrise !== null) {
    const hop = Math.round(Math.abs(Math.sin(t * 5)) * 2);
    drawBear(d, BEAR.x, BEAR.y - hop, { ...bear, pose: 'cheer' });
  } else if (caught !== null) drawFleeingBear(d, bear, caught);
  else if (!opening) drawBear(d, BEAR.x, BEAR.y, { ...bear, pose: 'watch' });
  drawFire(d, { t, fire, flare });
  if (sunrise !== null) {
    drawBirds(d, t, sunrise);
    drawParty(d, { t, age: sunrise, width: frame.w });
  }
  drawSparks(d, view.sparks);
  if (opening) drawOpening(d, bear, opening);
}
