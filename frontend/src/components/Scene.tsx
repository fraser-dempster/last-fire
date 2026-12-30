import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { FinishResponse } from '../../../shared/api';
import type { Frame } from '../art/layout';
import { signAt } from '../art/opening';
import { renderScene } from '../art/render';
import type { Campfire } from '../game/campfire';
import { clock, isDue, spotChanges } from '../game/pace';
import { fitScene, measureSpace, pointsUp, UNDER_FEET, UNDER_SCORE, type Space } from './place';
import { SceneCamera } from './sceneCamera';
import { NOTHING, SceneOverlay, type Shown } from './SceneOverlay';

/** From the title to the words below. */
const UNDER_TITLE = 9;
/** How far up the flames a word goes in. */
const INTO_FIRE = 8;
const NIGHT_STEPS = 90;

interface Props {
  fire: RefObject<Campfire>;
  step(dt: number): void;
  /** The fire keeps clear of this. */
  panel: RefObject<HTMLElement | null>;
  /** Whether the title is showing, with the camera up over the lake. */
  opening: boolean;
  /** Whether How to play is open. */
  learning: boolean;
  /** Whether Cubby is on his way down from it. */
  landing: boolean;
  onLanded(): void;
  /** Which night it is, for the line at the top. */
  date?: string;
  /** Once it's here, the score comes up. */
  result: FinishResponse | null;
}

export function Scene({
  fire,
  step,
  panel,
  opening,
  learning,
  landing,
  onLanded,
  date,
  result,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const rules = useRef<HTMLOListElement>(null);
  const space = useRef<Space>(null);
  const aloft = useRef(opening);
  const reading = useRef(learning);
  const jumping = useRef(landing);
  const ended = useRef(result);
  useLayoutEffect(() => {
    aloft.current = opening;
    reading.current = learning;
    jumping.current = landing;
    ended.current = result;
  }, [opening, learning, landing, result]);
  const [shown, setShown] = useState(NOTHING);

  useEffect(() => {
    const measure = () => {
      space.current = measureSpace(
        root.current!.getBoundingClientRect(),
        panel.current!.getBoundingClientRect(),
        rules.current?.offsetHeight ?? 0,
        space.current,
      );
    };
    measure();
    const watcher = new ResizeObserver(measure);
    for (const element of [root.current, panel.current, rules.current])
      if (element) watcher.observe(element);
    return () => watcher.disconnect();
  }, [panel]);

  useEffect(() => {
    const context = canvas.current!.getContext('2d');
    // Here it reaches the crash screen. An error in the drawing below wouldn't.
    if (!context) throw new Error('This browser can’t draw the game.');
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let image: ImageData | null = null;
    let data = new Uint32Array();
    const camera = new SceneCamera();
    const isNew = spotChanges();
    let last = clock();
    /** The time for everything that only moves to look alive. */
    let alive = last;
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
      const fit = fitScene(room, window.devicePixelRatio || 1);
      const { size, w, h, free } = fit;
      if (!image || image.width !== w || image.height !== h) {
        const element = canvas.current!;
        element.width = w;
        element.height = h;
        element.style.width = `${w * size}px`;
        element.style.height = `${h * size}px`;
        image = context.createImageData(w, h);
        data = new Uint32Array(image.data.buffer);
      }
      const isAloft = aloft.current;
      const result = ended.current;
      const { y, title, finale, justLanded } = camera.step({
        now,
        dt,
        room,
        fit,
        calm: calm.matches,
        aloft: isAloft,
        reading: reading.current,
        jumping: jumping.current,
        result,
        isOld: fire.current.isOld,
      });
      if (justLanded) onLanded();
      const frame: Frame = { w, h, x: Math.round(room.freeWidth / size / 2), y: Math.round(y) };
      // The fire has to burn while you play. On the other pages nothing needs to move.
      if (!calm.matches || !(isAloft || result)) alive += dt;
      const view = { ...fire.current.view(now), t: alive, calm: calm.matches };
      renderScene(data, frame, view, title, finale);
      context.putImageData(image, 0, 0);

      const under = title && !title.age && !title.guide ? frame.y + title.y + UNDER_TITLE : null;
      const sign = title && reading.current ? signAt(now, title) : null;
      const { reward, flying, said } = fire.current;
      const [left, top] = [frame.x * size, (frame.y - INTO_FIRE) * size];
      const next: Shown = {
        fire: { left, top, boxX: room.boxX - left, boxY: room.boxY - top, boxWidth: room.boxWidth },
        words: flying,
        reward: reward && {
          ...reward,
          top: (frame.y + pointsUp(reward.rarity, frame.y)) * size,
        },
        said,
        sign: sign && { left: (frame.x + sign.x) * size, top: sign.y * size },
        rules: (camera.hang.rest + UNDER_FEET) * size,
        points: finale && (finale.foot + UNDER_SCORE) * size,
        tagline: under !== null && under + 8 < free ? under * size : null,
        // In whole steps, so it grows by a pixel at a time like everything else.
        night: Math.round(view.night * NIGHT_STEPS) / NIGHT_STEPS,
      };
      // Most frames only change the canvas, and React can sit those out.
      if (isNew(next)) setShown(next);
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
      <SceneOverlay
        shown={shown}
        opening={opening}
        learning={learning}
        landing={landing}
        date={date}
        rules={rules}
      />
    </div>
  );
}
