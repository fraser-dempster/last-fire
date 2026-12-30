import { drawBees, ringIn } from './bees';
import { drawBear } from './bear';
import { drawColdBear, drawFleeingBear, LAMP_ON, SCARF_AT, SCARF_OFF } from './cold';
import { clamp, hex, Layer } from './draw';
import { drawFinale, isAtCamp, risenBy } from './ending';
import { drawFire, drawRing, drawSparks, flicker } from './fire';
import { paintGround } from './ground';
import { paintHills } from './hills';
import { Land } from './land';
import { drawLakeLight, paintLake } from './lake';
import { BEAR, HORIZON, SUN, type Frame } from './layout';
import { drawLeaves } from './leaves';
import { drawPile } from './logs';
import { drawLanding, drawOpening, isAloft, wordsReach } from './opening';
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
import { drawBlownScarf, drawScarfBehind } from './scarf';
import { drawLamp } from './tent';
import { paintTrees } from './trees';
import type { Finale, Opening, SceneView } from './view';
import { drawVignette } from './vignette';
import { drawWind, gust } from './wind';

let land: Land | null = null;
let builtFor: Frame = { w: 0, h: 0, x: 0, y: 0 };
/** The most of the screen that's ever below the fire while playing. */
const CAMP_SHARE = 0.45;
/** How far down the fire goes for the score at the end, on screens too short for the title to have
 * been that high up already. */
const SCORE_SKY = 270;
/**
 * The landscape takes a moment to draw, so it's kept while the camera moves over it, like when a
 * phone's keyboard opens.
 */
function getLand(frame: Frame) {
  const { w, h, x, y } = frame;
  const same = land && w === builtFor.w && Math.abs(x - builtFor.x) < 8;
  if (same && x <= land!.ox && w - x <= land!.right && y <= land!.oy && h - y <= land!.bottom)
    return land!;
  const up = Math.max(y, SCORE_SKY, same ? land!.oy : 0) + 24;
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

/** From the middle of the points for honey down to where the flames may leap. */
const POINTS_HIGH = 9;
/** Shorter skies than this are full of words. */
const MOON_ROOM = 150;
/** How far down the screen the moon has to be to clear them. */
const UNDER_WORDS = 66;
/** On a tall phone it's under the words once the fire is out. A shorter one has no room for it, so
 * there it goes down behind the trees. */
const MOON_LOW = HORIZON - 26;
const MOON_DOWN = HORIZON + 8;
const TALL = 340;
/** Scenes wider than this have it beside the words. */
const WIDE = 300;
/** How far its light reaches. */
const MOON_ROUND = 36;

export function renderScene(
  data: Uint32Array,
  frame: Frame,
  view: SceneView,
  opening: Opening | null = null,
  finale: Finale | null = null,
) {
  const { t, fire, dawn, danger, ending, leap, honeys, happy, calm } = view;
  const risen = finale ? risenBy(finale) : 0;
  const land = getLand(frame);
  const d = new Layer(frame.w, frame.h, frame.x, frame.y, data);
  const caught = ending?.kind === 'caught' ? ending.age : null;
  const sunrise = ending?.kind === 'sunrise' ? ending.age : null;

  const reach = (18 + 165 * fire ** 1.15) * (0.8 + 0.2 * flicker(t)) + leap * 40;
  land.light(data, frame, { reach, dawn, danger });
  drawStars(d, land, t, dawn);
  // Up there it's as light as over the title, even once the fire is out.
  const glow = Math.max(fire, risen);
  // Everything after this stands out from the dark: the moon and the camp.
  drawVignette(d, { fire: glow + leap * 0.3, dawn });
  // Below the words at the top. It slides away as a keyboard takes its room, or it would blink out.
  const under = Math.max(UNDER_WORDS, opening ? wordsReach(opening) : 0);
  const high =
    -Math.min(150, frame.y * 0.74, frame.y - under) - Math.max(0, MOON_ROOM + 6 - frame.y) * 18;
  // To the left of the words at the top, over open water.
  const moonX = -Math.round(Math.min(124, frame.x * 0.6));
  const behindTitle =
    opening && isAloft(opening) && -Math.min(150, opening.up * 0.74) - MOON_ROUND < opening.y;
  const moon = dawn < 0.6 && frame.y > MOON_ROOM && !behindTitle;
  const setting = high + (MOON_DOWN - high) * view.night ** 1.4;
  // Under the score it's down where the sun would be, clear of the words on a small phone.
  const low = finale?.won !== false ? SUN.y + 6 : frame.h > TALL ? MOON_LOW : MOON_DOWN;
  const beside = finale?.won === false && frame.w > WIDE;
  const moonY = beside ? setting : setting + Math.max(0, low - setting) * risen;
  const shining = moon ? moonY < HORIZON : dawn >= 0.6;
  drawLakeLight(d, land, { t, x: !shining ? null : moon ? moonX : SUN.x, dawn, fire });
  if (moon) drawMoon(d, land, moonX, moonY);
  else if (dawn >= 0.6) drawSun(d, land, SUN.x, SUN.y + 66 * (1 - clamp((dawn - 0.66) / 0.34)));
  drawClouds(d, land, { t, fire: glow, dawn });
  if (dawn < 0.2) drawFallingStar(d, land, t);

  if (dawn < 0.5) drawFireflies(d, t);
  if (!calm) for (const age of honeys) drawRing(d, age);
  const dark = Math.round(clamp(1 - fire * 1.6 - dawn) * 4) / 4;
  const shade = { tint: DARK, amount: dark * 0.72 };
  drawPile(d, shade);
  const bear = { t, fire, dawn, danger, happy };
  if (finale?.won && !isAtCamp(finale)) {
    // He's up in the sky, with the score.
  } else if (sunrise !== null) {
    const hop = Math.round(Math.abs(Math.sin(t * 5)) * 2);
    drawBear(d, BEAR.x, BEAR.y - hop, { ...bear, pose: 'cheer' });
  } else if (caught !== null) {
    drawLamp(d, caught - LAMP_ON);
    drawFleeingBear(d, bear, caught);
  } else if (opening) drawLanding(d, opening);
  else drawColdBear(d, bear);
  // Once the score is up, the night calms down.
  const cold = danger * (1 - risen);
  const room = -ringIn(frame.y).y - POINTS_HIGH;
  drawFire(d, { t, fire, leap, honeys, room, wind: gust(t, cold) });
  if (sunrise !== null && !calm) {
    drawBirds(d, t, sunrise);
    drawLeaves(d, { t, age: sunrise, width: frame.w });
  }
  if (!calm) drawWind(d, { t, danger: cold, fire, width: frame.w });
  drawSparks(d, view.sparks);
  if (view.bees !== null && !calm) drawBees(d, view.bees);
  if (opening) drawOpening(d, bear, opening);
  if (caught !== null && finale) drawScarfBehind(d, finale);
  if (finale) drawFinale(d, finale);
  // Without the flight, it's just there on the score.
  if (caught !== null && (finale || !calm))
    drawBlownScarf(d, { t: calm ? 0 : t, age: caught - SCARF_OFF, from: SCARF_AT, finale });
}
