import data from './land.json';

export type Place = { latitude: number; longitude: number };
type Point = readonly [x: number, y: number, z: number];

const degree = Math.PI / 180;
const golden = Math.PI * (3 - Math.sqrt(5));

export function pointOf({ latitude, longitude }: Place): Point {
  const flat = Math.cos(latitude * degree);
  return [
    flat * Math.sin(longitude * degree),
    Math.sin(latitude * degree),
    flat * Math.cos(longitude * degree),
  ];
}

/** Places spread evenly over the Earth. One bit for each says if it is land. */
export function landPoints(): Float32Array {
  const bits = Uint8Array.from(atob(data.land), (letter) => letter.charCodeAt(0));
  const found: number[] = [];
  for (let index = 0; index < data.count; index += 1) {
    if (!(((bits[index >> 3] ?? 0) >> (index & 7)) & 1)) continue;
    const y = 1 - (2 * index + 1) / data.count;
    const flat = Math.sqrt(1 - y * y);
    const longitude = index * golden - Math.PI;
    found.push(flat * Math.sin(longitude), y, flat * Math.cos(longitude));
  }
  return Float32Array.from(found);
}

/** Turned round its axis, then tipped to the visitor. */
function turned([x, y, z]: Point, spin: number): Point {
  const across = x * Math.cos(spin) + z * Math.sin(spin);
  const deep = z * Math.cos(spin) - x * Math.sin(spin);
  return [
    across,
    y * Math.cos(tip) - deep * Math.sin(tip),
    y * Math.sin(tip) + deep * Math.cos(tip),
  ];
}

type Look = { ink: string; ball: readonly [string, string, string]; edge: string };

/** Dark points on a white ball by day, light points on a dark one at night. */
export const looks: Record<'light' | 'dark', Look> = {
  light: { ink: '#0d1c3b', ball: ['#ffffff', '#f1f2f4', '#d3d7de'], edge: 'rgb(13 28 59 / 10%)' },
  dark: { ink: '#f2f1ec', ball: ['#2b2b2a', '#1b1a19', '#0c0c0c'], edge: 'rgb(255 255 255 / 16%)' },
};

// The sun stands up and to the right, so the far side of the ball is a little darker.
const sun: Point = [0.52, 0.5, 0.69];
const shades = 6;

type Scene = { context: CanvasRenderingContext2D; size: number; radius: number; look: Look };

export function drawGlobe(scene: Scene, points: Float32Array, spin: number) {
  const { context, size, radius, look } = scene;
  const middle = size / 2;
  context.clearRect(0, 0, size, size);

  const ball = context.createRadialGradient(
    middle + radius * 0.36,
    middle - radius * 0.4,
    radius * 0.1,
    middle,
    middle,
    radius,
  );
  for (const [index, color] of look.ball.entries()) ball.addColorStop(index / 2, color);
  context.beginPath();
  context.arc(middle, middle, radius, 0, Math.PI * 2);
  context.fillStyle = ball;
  context.fill();
  context.strokeStyle = look.edge;
  context.lineWidth = size / 700;
  context.stroke();

  // One path for each strength. Thousands of single fills would be slow on a phone.
  const paths = Array.from({ length: shades }, () => new Path2D());
  const grain = radius * 0.0092;
  const [spinCos, spinSin, tipCos, tipSin] = [
    Math.cos(spin),
    Math.sin(spin),
    Math.cos(tip),
    Math.sin(tip),
  ];
  for (let index = 0; index < points.length; index += 3) {
    const x = points[index] ?? 0;
    const y = points[index + 1] ?? 0;
    const z = points[index + 2] ?? 0;
    const deep = z * spinCos - x * spinSin;
    const front = y * tipSin + deep * tipCos;
    if (front < 0.02) continue;
    const across = x * spinCos + z * spinSin;
    const up = y * tipCos - deep * tipSin;
    const light = across * sun[0] + up * sun[1] + front * sun[2];
    const strength = Math.min(1, front * 1.7) * (0.42 + 0.58 * Math.max(0, light));
    const wide = grain * (0.55 + 0.45 * front);
    paths[Math.min(shades - 1, Math.floor(strength * shades))]?.rect(
      middle + across * radius - wide / 2,
      middle - up * radius - wide / 2,
      wide,
      wide,
    );
  }
  context.fillStyle = look.ink;
  for (const [index, path] of paths.entries()) {
    context.globalAlpha = (index + 1) / shades;
    context.fill(path);
  }
  context.globalAlpha = 1;
}

type Spin = { angle: number; speed: number; target: number | undefined };

/** The ball leaves room for the marks at its edge. */
export const ballShare = 0.47;
const tip = 18 * degree;
const calmSpin = 0.045;
const slowDown = 2.2;
const pull = 3.2;
const longestStep = 0.05;
const resting = 0.0005;

export const startSpin = (): Spin => ({ angle: 0, speed: calmSpin, target: undefined });

/** The spin that brings a place to the front. */
export function spinTo({ longitude }: Place) {
  return -longitude * degree;
}

/**
 * One moment of the Earth: on its way to a site, or slowing down after a finger. False when it rests, so
 * nothing needs to be drawn again.
 */
export function moveOn(
  spin: Spin,
  seconds: number,
  { calm, held }: { calm: boolean; held: boolean },
) {
  const step = Math.min(longestStep, Math.max(0, seconds));
  if (spin.target !== undefined) {
    const away = Math.atan2(Math.sin(spin.target - spin.angle), Math.cos(spin.target - spin.angle));
    const arrives = calm || Math.abs(away) < resting;
    spin.angle += arrives ? away : away * Math.min(1, step * pull);
    spin.speed = 0;
    return !arrives;
  }
  if (held) return false;
  spin.speed += ((calm ? 0 : calmSpin) - spin.speed) * Math.min(1, step * slowDown);
  spin.angle += spin.speed * step;
  return Math.abs(spin.speed) > resting;
}

/** Where a place stands on a square of `wide` pixels, and if it is on the near side. */
export function markAt(point: Point, angle: number, wide: number) {
  const [x, y, z] = turned(point, angle);
  return {
    transform: `translate(${wide * (0.5 + x * ballShare)}px, ${wide * (0.5 - y * ballShare)}px)`,
    front: z > 0.12,
  };
}
