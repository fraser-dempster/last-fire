import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { Frame } from '../art/layout';
import { cameraAt, LANDED, OPENING_FOR } from '../art/opening';
import { renderScene } from '../art/render';
import type { Opening } from '../art/view';
import type { Campfire, Label } from '../game/campfire';
import { isDue } from '../game/pace';
import { clock } from '../game/useGame';
import { nightText } from '../text';

/** Slow phones can't fill more art pixels than this every frame. */
const MOST_PIXELS = 120_000;
/** Extra picture off each side of the screen, so shaking it never shows an edge. */
const SPARE = 4;
/** The panel's border is drawn outside its box. */
const BORDER = 8;
/** How far below the screen the fire is while the title shows, in art pixels. */
const BELOW = 47;
/** Room for the title and the bear on top of it, and from there to the words below. */
const TITLE_ROOM = 56;
const UNDER_TITLE = 9;
/** Every letter of the pixel font is as wide as it is tall. */
const LETTER = 12;
const LINE = 1.6;
/** Room for the line and the prompt at the top, in CSS pixels. */
const TOP_WORDS = 116;
const NIGHT_STEPS = 90;

interface Props {
  fire: RefObject<Campfire>;
  step(dt: number): void;
  /** The fire keeps clear of this. */
  panel: RefObject<HTMLElement | null>;
  /** Whether the title is showing, with the camera up over the lake. */
  opening: boolean;
  /** Whether Cubby is on his way down from it. */
  landing: boolean;
  onLanded(): void;
  /** Which night it is, for the line at the top. */
  date?: string;
}
interface Space {
  width: number;
  height: number;
  /** The part of the screen the panel leaves free. */
  freeWidth: number;
  freeHeight: number;
  /** The panel is beside the fire instead of below it. */
  beside: boolean;
}

/** Eases the camera to where it should be, like when a keyboard opens. */
const follow = (y: number, target: number, dt: number) => y + (target - y) * Math.min(1, dt * 9);
const between = (low: number, value: number, high: number) => Math.max(low, Math.min(high, value));

/** The size of an art pixel in screen pixels. It has to be whole, or some come out fatter. */
function pixelSize({ width, height }: Space, dpr: number) {
  const smallest = Math.sqrt((width * height * dpr * dpr) / MOST_PIXELS);
  return Math.max(Math.round(2 * dpr), Math.round(smallest));
}

export function Scene({ fire, step, panel, opening, landing, onLanded, date }: Props) {
  // Slow the first time, so it's done before he jumps instead of as he lands.
  const night = useMemo(() => date && nightText(date), [date]);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const space = useRef<Space>(null);
  const aloft = useRef(opening);
  const jumping = useRef(landing);
  useLayoutEffect(() => {
    aloft.current = opening;
    jumping.current = landing;
  }, [opening, landing]);
  const [shown, setShown] = useState({
    /** Where the words under the title go, while it's in sight. */
    tagline: null as number | null,
    night: 0,
    labels: [] as (Label & { left: number; top: number; highest: number; maxWidth: number })[],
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
      };
    };
    measure();
    const watcher = new ResizeObserver(measure);
    for (const element of [root.current, panel.current]) if (element) watcher.observe(element);
    return () => watcher.disconnect();
  }, [panel]);

  useEffect(() => {
    const context = canvas.current!.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let image: ImageData | null = null;
    let data = new Uint32Array();
    let fireY: number | null = null;
    /** Where the camera came down from, when it set off, and where the title is in the sky. */
    let drop: { from: number; at: number | null; title: number } | null = null;
    let landed = false;
    let last = clock();
    let drawn = -Infinity;
    let request = requestAnimationFrame(function draw(refreshed) {
      request = requestAnimationFrame(draw);
      if (!isDue(refreshed, drawn)) return;
      drawn = refreshed;
      const now = clock();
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
      let title: Opening | null = null;
      if (aloft.current) {
        fireY = h + BELOW;
        const foot = Math.round(Math.max(TITLE_ROOM, free * 0.42 + 20));
        drop = { from: fireY, at: null, title: foot - fireY };
        landed = false;
        title = { y: drop.title, age: 0, up: fireY, down: target };
      } else if (drop && (jumping.current || landed)) {
        drop.at ??= now;
        const age = calm.matches ? OPENING_FOR : now - drop.at;
        if (age < LANDED) fireY = cameraAt(age, drop.from, target);
        else if (landed) fireY = follow(fireY!, target, dt);
        else {
          fireY = target;
          landed = true;
          onLanded();
        }
        if (age < OPENING_FOR) title = { y: drop.title, age, up: drop.from, down: target };
        else drop = null;
      } else if (fireY === null || widthChanged || Math.abs(target - fireY) < 0.5) fireY = target;
      else fireY = follow(fireY, target, dt);
      const frame: Frame = {
        w,
        h,
        x: Math.round(room.freeWidth / size / 2) + SPARE,
        y: Math.round(fireY),
      };
      renderScene(data, frame, fire.current.view(now), title);
      context.putImageData(image, 0, 0);
      const shake = calm.matches ? 0 : between(-SPARE, Math.round(fire.current.shake), SPARE);
      canvas.current!.style.transform = shake ? `translateX(${shake * size}px)` : '';

      const under = title && !title.age ? frame.y + title.y + UNDER_TITLE : null;
      setShown({
        tagline: under !== null && under + 8 < free ? under * size : null,
        // In whole steps, so it grows by a pixel at a time like everything else.
        night: Math.round(fire.current.view(now).night * NIGHT_STEPS) / NIGHT_STEPS,
        labels: fire.current.labels().map((label) => {
          const most = room.freeWidth - 16;
          const wide = label.text.length * LETTER + 24;
          const tall = Math.ceil(wide / most) * LETTER * LINE + 12;
          const half = Math.min(wide, most) / 2;
          return {
            ...label,
            maxWidth: most,
            left: between(half + 8, (frame.x - SPARE) * size, room.freeWidth - half - 8),
            top: (frame.y + label.y) * size,
            highest: tall / 2 + TOP_WORDS,
          };
        }),
      });
    });
    return () => cancelAnimationFrame(request);
  }, [fire, step, onLanded]);

  return (
    <div className="scene" ref={root}>
      <canvas
        ref={canvas}
        role="img"
        aria-label="A bear in a red scarf, by a campfire next to a lake"
      />
      {shown.labels.map((label) => (
        <div
          key={label.id}
          className={`label ${label.rarity} ${label.leaving ? 'leaving' : ''}`}
          style={{
            left: label.left,
            top: `max(var(--safe-top) + ${label.highest}px, ${label.top}px)`,
            maxWidth: label.maxWidth,
          }}
        >
          {label.text}
        </div>
      ))}
      {!opening && !landing && (
        <div className="night">
          <span>Cubby</span>
          {night && <span>{night}</span>}
          <div
            className="line"
            role="progressbar"
            aria-label="Night passed"
            aria-valuenow={Math.round(shown.night * 100)}
          >
            <i style={{ width: `${shown.night * 100}%` }} />
          </div>
        </div>
      )}
      {shown.tagline !== null && (
        <p className="tagline" style={{ top: shown.tagline }}>
          The daily fire
        </p>
      )}
    </div>
  );
}
