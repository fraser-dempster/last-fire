import '@fontsource/press-start-2p/400.css';
import './style.css';
import './privacy.css';
import { savedDevice } from './api';
import { drawBear } from './art/bear';
import { hex, Layer, mix256 } from './art/draw';
import { renderScene } from './art/render';
import { EMAIL, emailLink } from './links';

const PAGE = hex('#050a16');
const W = 280;
/** How far down the picture the fire is: far enough for a sky with nothing but stars at the top. */
const FIRE = 330;
/** The rows at the top of the page, and the rows at the bottom. */
const SKY = { from: 0, to: 104 };
const CAMP = { from: 224, to: 394 };
/** Where Cubby lies, on top of the word Privacy. */
const NAP = 74;
/** How many art pixels the picture takes to fade into the page, and in how many flat steps. */
const FADE = 34;
const STEPS = 5;
const DOTS = [0.2, 0.7, 0.95, 0.45];

/** One picture of the whole night. It never moves, so reading the page costs a phone nothing. */
function drawNight() {
  const frame = { w: W, h: CAMP.to, x: W / 2, y: FIRE };
  const image = new ImageData(frame.w, frame.h);
  const data = new Uint32Array(image.data.buffer);
  renderScene(data, frame, {
    t: 3,
    fire: 0.5,
    leap: 0,
    honeys: [],
    bees: null,
    happy: false,
    night: 0.3,
    dawn: 0,
    danger: 0,
    ending: null,
    sparks: [],
  });
  fadeEdges(data);
  const d = new Layer(frame.w, frame.h, frame.x, frame.y, data);
  drawBear(d, 4, NAP - FIRE, { pose: 'rest', t: 3, fire: 1, dawn: 0, danger: 0 });
  return image;
}

/** Dots, not a smooth blur, at the sides and where the words begin and end. */
function fadeEdges(data: Uint32Array) {
  data.forEach((color, i) => {
    const x = i % W;
    const y = Math.floor(i / W);
    const inside = Math.min(x, W - 1 - x, y < CAMP.from ? SKY.to - y : y - CAMP.from);
    const dot = DOTS[(y % 2) * 2 + (x % 2)];
    const amount = Math.floor(Math.max(0, 1 - inside / FADE) * STEPS + dot) / STEPS;
    data[i] = mix256(color, PAGE, Math.min(256, Math.round(amount * 256)));
  });
}

function show(id: string, night: ImageData, { from, to }: { from: number; to: number }) {
  const canvas = document.querySelector<HTMLCanvasElement>(id)!;
  canvas.width = W;
  canvas.height = to - from;
  canvas.getContext('2d')!.putImageData(night, 0, -from);
}

// First, so nobody misses out on these when their browser can't draw.
const device = savedDevice();
if (device) document.querySelector('#device')!.textContent = device;
if (EMAIL) {
  const link = document.querySelector<HTMLAnchorElement>('#email')!;
  link.href = emailLink(EMAIL)!;
  link.textContent = EMAIL;
}

const night = drawNight();
show('#sky', night, SKY);
show('#camp', night, CAMP);
