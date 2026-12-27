import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Frame } from '../art/layout';
import { renderScene } from '../art/render';
import type { Campfire, Label } from '../game/campfire';
import { clock } from '../game/useGame';
import { formatTime } from '../text';

const FRAME_TIME = 1 / 24;
/** Slow phones can't fill more art pixels than this every frame. */
const MOST_PIXELS = 120_000;
/** Extra picture off each side of the screen, so shaking it never shows an edge. */
const SPARE = 4;
/** The panel's border is drawn outside its box. */
const BORDER = 8;
/** How far the moon hangs below the top, and the flames reach above the fire, for the logo. */
const MOON_BOTTOM = 14;
const FLAMES_TOP = 48;
/** Every letter of the pixel font is as wide as it is tall. */
const LETTER = { answer: 12, bonus: 16 };
const LINE = 1.6;

interface Props {
  fire: RefObject<Campfire>;
  step(dt: number): void;
  /** The fire keeps clear of this. */
  panel: RefObject<HTMLElement | null>;
  /** What to show over the scene. */
  over: 'logo' | 'clocks' | null;
}
interface Space {
  width: number;
  height: number;
  /** The part of the screen the panel leaves free. */
  freeWidth: number;
  freeHeight: number;
  /** The panel is beside the fire instead of below it. */
  beside: boolean;
  /** Where the clocks or the logo end. */
  overBottom: number;
}

const between = (low: number, value: number, high: number) => Math.max(low, Math.min(high, value));

/** The size of an art pixel in screen pixels. It has to be whole, or some come out fatter. */
function pixelSize({ width, height }: Space, dpr: number) {
  const smallest = Math.sqrt((width * height * dpr * dpr) / MOST_PIXELS);
  return Math.max(Math.round(2 * dpr), Math.round(smallest));
}

export function Scene({ fire, step, panel, over }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const space = useRef<Space>(null);
  const [shown, setShown] = useState({
    fuel: 0,
    untilSunrise: 0,
    logoTop: 0,
    labels: [] as (Label & { left: number; top: number; maxWidth: number })[],
  });

  useEffect(() => {
    const measure = () => {
      const box = root.current!.getBoundingClientRect();
      const card = panel.current!.getBoundingClientRect();
      const beside = card.left + card.width / 2 > box.left + box.width * 0.6;
      space.current = {
        width: box.width,
        height: box.height,
        freeWidth: beside ? card.left - BORDER - box.left : box.width,
        freeHeight: beside ? box.height : card.top - BORDER - box.top,
        beside,
        overBottom: top.current ? top.current.getBoundingClientRect().bottom - box.top : 0,
      };
    };
    measure();
    const watcher = new ResizeObserver(measure);
    for (const element of [root.current, panel.current, top.current])
      if (element) watcher.observe(element);
    return () => watcher.disconnect();
  }, [panel, over]);

  useEffect(() => {
    const context = canvas.current!.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let image: ImageData | null = null;
    let data = new Uint32Array();
    let fireY: number | null = null;
    let last = clock();
    let due = last;
    let request = requestAnimationFrame(function draw() {
      request = requestAnimationFrame(draw);
      const now = clock();
      if (now < due) return;
      due = Math.max(due + FRAME_TIME, now);
      const dt = Math.min(now - last, 0.1);
      last = now;
      step(dt);

      const room = space.current!;
      if (!room.width || !room.height) return;
      const dpr = window.devicePixelRatio || 1;
      const size = pixelSize(room, dpr) / dpr;
      const w = Math.ceil(room.width / size) + SPARE * 2;
      const h = Math.ceil(room.height / size);
      const free = room.freeHeight / size;
      // The guests at breakfast stand in front of the fire, so leave them some ground.
      const guests = fire.current.over && fire.current.survived;
      const ground = guests ? Math.max(14, Math.min(58, free - 84)) : 14;
      const target = room.beside ? h * 0.72 : Math.min(free * 0.74, free - ground);
      const widthChanged = image?.width !== w;
      if (!image || widthChanged || image.height !== h) {
        const element = canvas.current!;
        element.width = w;
        element.height = h;
        element.style.width = `${w * size}px`;
        element.style.height = `${h * size}px`;
        element.style.left = `${-SPARE * size}px`;
        image = context.createImageData(w, h);
        data = new Uint32Array(image.data.buffer);
      }
      // Only the height eases: moving sideways means drawing the whole landscape again.
      if (fireY === null || widthChanged || Math.abs(target - fireY) < 0.5) fireY = target;
      else fireY += (target - fireY) * Math.min(1, dt * 9);
      const frame: Frame = {
        w,
        h,
        x: Math.round(room.freeWidth / size / 2) + SPARE,
        y: Math.round(fireY),
      };
      renderScene(data, frame, fire.current.view(now));
      context.putImageData(image, 0, 0);
      const shake = calm.matches ? 0 : between(-SPARE, Math.round(fire.current.shake), SPARE);
      canvas.current!.style.transform = shake ? `translateX(${shake * size}px)` : '';

      // Between the moon and the flames if there's room, or else as high as it goes.
      const moon = frame.y * 0.26 + MOON_BOTTOM;
      const flames = frame.y - FLAMES_TOP;
      const logoTop = flames - moon > 40 / size ? ((moon + flames) / 2) * size - 20 : 0;
      setShown({
        fuel: fire.current.fuel(now),
        untilSunrise: fire.current.untilSunrise(now),
        logoTop,
        labels: fire.current.labels().map((label) => {
          const most = room.freeWidth - 16;
          const letter = LETTER[label.kind];
          const wide = label.text.length * letter + 24;
          const tall = Math.ceil(wide / most) * letter * LINE + 12;
          const half = Math.min(wide, most) / 2;
          return {
            ...label,
            maxWidth: most,
            left: between(half + 8, (frame.x - SPARE + label.x) * size, room.freeWidth - half - 8),
            top: Math.max(room.overBottom + tall / 2 + 8, (frame.y + label.y) * size),
          };
        }),
      });
    });
    return () => cancelAnimationFrame(request);
  }, [fire, step]);

  return (
    <div className="scene" ref={root}>
      <canvas ref={canvas} role="img" aria-label="A bear sitting by a campfire" />
      {shown.labels.map((label) => (
        <div
          key={`${label.kind}${label.id}`}
          className={`label ${label.kind} ${label.rarity} ${label.leaving ? 'leaving' : ''}`}
          style={{ left: label.left, top: label.top, maxWidth: label.maxWidth }}
        >
          {label.text}
        </div>
      ))}
      {over === 'logo' && (
        <p className="logo" style={{ top: `max(var(--safe-top) + 14px, ${shown.logoTop}px)` }}>
          Last Fire
        </p>
      )}
      {over === 'clocks' && (
        <div className="clocks" ref={top}>
          <div className={`clock ${shown.fuel < 10 ? 'low' : ''}`}>
            <span>
              Fire<span className="extra"> out in</span>
            </span>{' '}
            <b>{formatTime(Math.ceil(shown.fuel))}</b>
          </div>
          <div className="clock">
            <span>
              Sunrise<span className="extra"> in</span>
            </span>{' '}
            <b>{formatTime(Math.ceil(shown.untilSunrise))}</b>
          </div>
        </div>
      )}
    </div>
  );
}
