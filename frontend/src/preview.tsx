import '@fontsource/press-start-2p/400.css';
import './style.css';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Layer } from './art/draw';
import { PIECES, type Piece } from './art/pieces';
import { renderScene } from './art/render';

const SCENE: Piece = {
  name: 'Whole scene',
  file: 'render.ts',
  area: [196, 300, 98, 205],
  draw() {},
};
const ENDINGS = { none: 'No ending', sunrise: 'Survived', caught: 'Fire out' };
type Ending = keyof typeof ENDINGS;
interface Options {
  fire: number;
  night: number;
  ending: Ending;
}

function Tile({ piece, fire, night, ending }: Options & { piece: Piece }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [w, h, x, y] = piece.area;
  const zoom = piece === SCENE ? 2 : 3;
  useEffect(() => {
    const context = canvas.current!.getContext('2d')!;
    const image = context.createImageData(w, h);
    const d = new Layer(w, h, x, y, new Uint32Array(image.data.buffer));
    const start = performance.now() / 1000;
    const draw = () => {
      const t = performance.now() / 1000;
      const dawn = ending === 'sunrise' ? 1 : Math.max(0, night - 0.6) * 1.75;
      const danger =
        ending === 'caught' ? 1 : ending === 'sunrise' ? 0 : Math.max(0, 1 - fire * 1.5);
      const size = ending === 'caught' ? 0 : fire;
      if (piece === SCENE)
        renderScene(
          d.data,
          { w, h, x, y },
          {
            t,
            fire: size,
            leap: 0,
            honeys: [],
            bees: null,
            happy: false,
            night,
            dawn,
            danger,
            ending: ending === 'none' ? null : { kind: ending, age: (t - start) % 14 },
            sparks: [],
          },
        );
      else {
        d.data.fill(0);
        piece.draw(d, { t, fire: size, dawn, danger });
      }
      context.putImageData(image, 0, 0);
    };
    draw();
    const timer = setInterval(draw, 1000 / 24);
    return () => clearInterval(timer);
  }, [piece, fire, night, ending, w, h, x, y]);
  return (
    <figure>
      <canvas ref={canvas} width={w} height={h} style={{ width: w * zoom }} />
      <figcaption>
        <b>{piece.name}</b> {piece.file}
      </figcaption>
    </figure>
  );
}

function Preview() {
  const [fire, setFire] = useState(0.7);
  const [night, setNight] = useState(0);
  const [ending, setEnding] = useState<Ending>('none');
  return (
    <div className="preview">
      <header>
        <h1>Art</h1>
        <label>
          Fire size
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={fire}
            onChange={(e) => setFire(Number(e.target.value))}
          />
        </label>
        <label>
          Night passed
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={night}
            onChange={(e) => setNight(Number(e.target.value))}
          />
        </label>
        <div role="group" aria-label="Ending">
          {(Object.keys(ENDINGS) as Ending[]).map((name) => (
            <button key={name} aria-pressed={name === ending} onClick={() => setEnding(name)}>
              {ENDINGS[name]}
            </button>
          ))}
        </div>
      </header>
      <div className="tiles">
        {[SCENE, ...PIECES].map((piece) => (
          <Tile key={piece.name} {...{ piece, fire, night, ending }} />
        ))}
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Preview />);
