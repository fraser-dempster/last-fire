import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Campers } from '../../../shared/api';
import { H, W } from '../art/layout';
import type { TimeOfDay } from '../art/palette';
import { renderGlow, renderScene } from '../art/render';
import type { Campfire, Label } from '../game/campfire';
import { clock } from '../game/useGame';
import { formatTime } from '../text';

const FRAMES_PER_SECOND = 14;

interface Props {
  time: TimeOfDay;
  fire: RefObject<Campfire>;
  campers?: Campers;
  step(dt: number): void;
}

export function Scene({ time, fire, campers, step }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState({ seconds: 0, out: 0, bump: false, labels: [] as Label[] });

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
      const seconds = fire.current.elapsed(now);
      const out = campers?.times.filter((time) => time < seconds).length ?? 0;
      const view = { ...fire.current.view(now), time };
      renderScene(data, view);
      context.putImageData(image, 0, 0);
      renderGlow(light, view);
      setShown({ seconds, out, bump: fire.current.bump > 0, labels: fire.current.labels() });
    });
    return () => cancelAnimationFrame(frame);
  }, [time, fire, campers, step]);

  return (
    <div className="scene">
      <canvas
        ref={canvas}
        width={W}
        height={H}
        className={shown.bump ? 'bump' : ''}
        role="img"
        aria-label="A bear sitting by a campfire"
      />
      <canvas ref={glow} width={W} height={H} className="glow" aria-hidden="true" />
      <div className="sign time">{formatTime(shown.seconds)}</div>
      {campers && campers.basis !== 'none' && (
        <div className="sign outlasted">
          <b>{shown.out * 5}%</b> outlasted
        </div>
      )}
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
  );
}
