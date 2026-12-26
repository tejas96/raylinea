import { tallCrop } from '../../_film/films';
import { Over, sheet } from '../../_film/Over';
import { SunOnPanels } from '../../_film/SunOnPanels';
import places from '../roof/places.json';
import styles from './step-marks.module.css';
import type { StudioStep } from './studio-steps';

type Point = { x: number; y: number };
/** The chimney in the picture of this step, and the part of that picture that its tall cut shows. */
const chimney = {
  foot: { x: 0.2629, y: 0.3175 },
  top: { x: 0.253, y: 0.1885 },
  beside: 46,
  end: 13,
  crop: { from: 0.0677, share: 0.5625 },
} as const;

const on = ([x = 0, y = 0]: readonly number[]): Point => ({
  x: x * sheet.width,
  y: y * sheet.height,
});
const half = (from: Point, to: Point): Point => ({
  x: (from.x + to.x) / 2,
  y: (from.y + to.y) / 2,
});

/** What the studio draws on the roof in a step, so the picture shows what its card says. */
export function StepMarks({ step }: { step: StudioStep }) {
  if (step === 'site') return <Pin />;
  if (step === 'roof') return <EdgeA />;
  if (step === 'objects') return <Height />;
  if (step === 'panels')
    return (
      <Over crop={tallCrop.sun}>
        <SunOnPanels />
      </Over>
    );
  return null;
}

function Pin() {
  const { x, y } = on(places.pin);
  return (
    <Over crop={tallCrop.roof}>
      <g className={styles.pin} transform={`translate(${x} ${y})`}>
        <path d="M0 0c-26-36-42-54-42-82a42 42 0 0 1 84 0c0 28-16 46-42 82Z" />
        <circle cy="-82" r="15" />
      </g>
    </Over>
  );
}

/** The front side of the roof in the last picture, with the edge that the card names. */
function EdgeA() {
  const corners = (places.outline.at(-1) ?? []).map(on);
  const [left, right] = corners;
  if (!left || !right) return null;
  const name = half(left, right);
  return (
    <Over crop={tallCrop.roof}>
      <path
        className={styles.outline}
        d={`M${corners.map(({ x, y }) => `${x} ${y}`).join('L')}Z`}
      />
      <path className={styles.edge} d={`M${left.x} ${left.y}L${right.x} ${right.y}`} />
      {corners.map(({ x, y }) => (
        <circle key={`${x} ${y}`} className={styles.corner} cx={x} cy={y} r="10" />
      ))}
      <circle className={styles.name} cx={name.x} cy={name.y} r="27" />
      <text x={name.x} y={name.y}>
        A
      </text>
    </Over>
  );
}

function Height() {
  const foot = on([chimney.foot.x, chimney.foot.y]);
  const top = on([chimney.top.x, chimney.top.y]);
  const { beside, end, crop } = chimney;
  return (
    <Over crop={crop}>
      <path
        className={styles.height}
        d={`M${foot.x - beside} ${foot.y}L${top.x - beside} ${top.y}m${-end} 0h${end * 2}M${foot.x - beside - end} ${foot.y}h${end * 2}`}
      />
    </Over>
  );
}
