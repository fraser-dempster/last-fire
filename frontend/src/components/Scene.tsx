import { useEffect, useRef, useState, type RefObject } from 'react';
import { H, W } from '../art/layout';
import { renderGlow, renderScene } from '../art/render';
import type { Campfire, Label } from '../game/campfire';
import { clock } from '../game/useGame';
import { formatTime } from '../text';

const FRAMES_PER_SECOND = 14;

interface Props {
  fire: RefObject<Campfire>;
  step(dt: number): void;
  /** What to show over the scene. */
  over: 'title' | 'clocks' | null;
}

export function Scene({ fire, step, over }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState({
    fuel: 0,
    untilSunrise: 0,
    bump: false,
    labels: [] as Label[],
  });

  useEffect(() => {
    const context = canvas.current!.getContext('2d')!;
    const light = glow.current!.getContext('2d')!;
    const image = context.createImageData(W, H);
    const data = new Uint32Array(image.data.buffer);
    let last = clock();
    let frame = requestAnimationFrame(function draw() {
      frame = requestAnimationFrame(draw);
      const now = clock();
      const dt = now - last;
      if (dt < 1 / FRAMES_PER_SECOND) return;
      last = now;
      step(Math.min(dt, 0.1));
      const view = fire.current.view(now);
      renderScene(data, view);
      context.putImageData(image, 0, 0);
      renderGlow(light, view);
      setShown({
        fuel: fire.current.fuel(now),
        untilSunrise: fire.current.untilSunrise(now),
        bump: fire.current.bump > 0,
        labels: fire.current.labels(),
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [fire, step]);

  return (
    <div className="scene">
      <div className="stage">
        <canvas
          ref={canvas}
          width={W}
          height={H}
          className={shown.bump ? 'bump' : ''}
          role="img"
          aria-label="A bear sitting by a campfire"
        />
        <canvas ref={glow} width={W} height={H} className="glow" aria-hidden="true" />
        {shown.labels.map((label) => (
          <div
            key={`${label.kind}${label.id}`}
            className={`label ${label.kind} ${label.rarity}`}
            style={{ left: `${(label.x / W) * 100}%`, top: `${(label.y / H) * 100}%` }}
          >
            {label.text}
          </div>
        ))}
      </div>
      {over === 'title' && <p className="title">Last Fire</p>}
      {over === 'clocks' && (
        <>
          <div className={`sign fuel ${shown.fuel < 10 ? 'low' : ''}`}>
            Fire out in <b>{formatTime(Math.ceil(shown.fuel))}</b>
          </div>
          <div className="sign sunrise">
            Sunrise in <b>{formatTime(Math.ceil(shown.untilSunrise))}</b>
          </div>
        </>
      )}
    </div>
  );
}
