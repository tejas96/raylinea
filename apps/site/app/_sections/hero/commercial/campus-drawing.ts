import { traceShape } from '../scene/dom';
import type { Form } from '../scene/files';
import { clamp, type Point, read, smooth } from '../scene/maths';
import type { CablePoint, CampusData } from './campus-data';
import {
  cableTimes,
  firstPanels,
  gridTimes,
  inverterOn,
  landed,
  panelsDone,
  roofStep,
} from './story';

export type Frame = { x: number; y: number; width: number; height: number };

type Glow = [soft: Path2D, bright: Path2D, core: Path2D];

export function createCampusDrawing(form: Form, data: CampusData) {
  const small = form === 'tall';
  const thin = small ? 0.62 : 1;
  const cables = [
    ...data.cables.map((lines, roof) => ({ lines, ...cableTimes(roof), metres: 0.8 })),
    { lines: data.gridCable, ...gridTimes, metres: 1.6 },
  ];
  const place = (frame: Frame, [x, y]: Point | CablePoint): Point => [
    frame.x + x * frame.width,
    frame.y + y * frame.height,
  ];

  function panelShapes(frame: Frame, numbers: number[], lift: number) {
    const shape = new Path2D();
    for (let index = 0; index < numbers.length; index += 8) {
      const corners = [0, 2, 4, 6].map((corner) => {
        const at = index + corner;
        const [x, y] = place(frame, [read(numbers, at), read(numbers, at + 1)]);
        return [x, y - lift] as const;
      });
      traceShape(shape, corners);
    }
    return shape;
  }

  /** All panels of a roof come down together and are laid down softly. */
  function drawPanels(pen: CanvasRenderingContext2D, frame: Frame, time: number) {
    data.roofs.forEach(({ panels }, roof) => {
      const down = landed(roof, time);
      if (down <= 0) return;
      pen.globalAlpha = smooth(0, 0.45, down);
      if (down < 1) {
        pen.fillStyle = `rgb(0 0 0 / ${0.3 * down})`;
        pen.fill(panelShapes(frame, panels, 0));
      }
      const shape = panelShapes(frame, panels, (1 - down) * (small ? 24 : 42));
      pen.fillStyle = 'rgb(9 17 44 / 88%)';
      pen.fill(shape);
      pen.lineWidth = small ? 0.5 : 0.7;
      pen.strokeStyle = 'rgb(190 225 255 / 62%)';
      pen.stroke(shape);
    });
    pen.globalAlpha = 1;
  }

  // The power runs along the cable as a soft wave: 0 for no light, up to 3 for the middle of it.
  function waveAt(metres: number, line: number, clock: number) {
    const wave = (0.5 + 0.5 * Math.sin((metres / 11 - clock * 1.5 + line * 0.55) * Math.PI)) ** 6;
    if (wave > 0.72) return 3;
    if (wave > 0.34) return 2;
    return wave > 0.08 ? 1 : 0;
  }

  function addLine(
    frame: Frame,
    points: CablePoint[],
    count: number,
    base: Path2D,
    glow: Glow,
    wave: (index: number) => number,
  ) {
    let drawing = false;
    let lit = 0;
    for (let index = 0; index < count; index++) {
      const from = read(points, index);
      const to = read(points, index + 1);
      if (!from[2] || !to[2]) {
        drawing = false;
        lit = 0;
        continue;
      }
      const start = place(frame, from);
      const end = place(frame, to);
      if (!drawing) base.moveTo(...start);
      base.lineTo(...end);
      drawing = true;
      const now = wave(index);
      glow.slice(0, now).forEach((path, level) => {
        if (lit <= level) path.moveTo(...start);
        path.lineTo(...end);
      });
      lit = now;
    }
  }

  function drawHeads(pen: CanvasRenderingContext2D, heads: Point[]) {
    const size = 16 * thin;
    for (const [x, y] of heads) {
      const light = pen.createRadialGradient(x, y, 0, x, y, size);
      light.addColorStop(0, '#fff');
      light.addColorStop(0.25, 'rgb(255 255 255 / 70%)');
      light.addColorStop(1, 'rgb(255 255 255 / 0%)');
      pen.fillStyle = light;
      pen.beginPath();
      pen.arc(x, y, size, 0, 7);
      pen.fill();
    }
  }

  function drawInverter(pen: CanvasRenderingContext2D, frame: Frame, strength: number) {
    if (strength <= 0) return;
    const corners = data.inverter.map((corner) => place(frame, corner));
    const xs = corners.map(([x]) => x);
    const ys = corners.map(([, y]) => y);
    const [left, right] = [Math.min(...xs), Math.max(...xs)];
    const x = (left + right) / 2;
    const y = (Math.min(...ys) + Math.max(...ys)) / 2;
    const size = (right - left) * 1.4;
    const light = pen.createRadialGradient(x, y, 0, x, y, size);
    light.addColorStop(0, `rgb(255 255 255 / ${0.34 * strength})`);
    light.addColorStop(1, 'rgb(255 255 255 / 0%)');
    pen.fillStyle = light;
    pen.fillRect(x - size, y - size, 2 * size, 2 * size);
  }

  /** White cables from every roof to the inverter and on to the grid. */
  function drawCables(pen: CanvasRenderingContext2D, frame: Frame, time: number, clock: number) {
    const base = new Path2D();
    const glow: Glow = [new Path2D(), new Path2D(), new Path2D()];
    const heads: Point[] = [];
    for (const { lines, start, end, metres } of cables) {
      const part = smooth(start - 0.35, end + 0.15, time);
      if (part <= 0) continue;
      lines.forEach((points, line) => {
        const count = Math.floor(part * (points.length - 1));
        addLine(frame, points, count, base, glow, (index) => waveAt(index * metres, line, clock));
        const head = read(points, count);
        if (part < 1 && head[2]) heads.push(place(frame, head));
      });
    }
    const [soft, bright, core] = glow;
    pen.save();
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    for (const [path, color, width] of [
      [base, 'rgb(6 10 18 / 30%)', 4.6],
      [base, 'rgb(255 255 255 / 14%)', 4],
      [base, 'rgb(255 255 255 / 80%)', 1.25],
      [soft, 'rgb(255 255 255 / 12%)', 6.5],
      [bright, 'rgb(255 255 255 / 16%)', 8.5],
      [soft, '#fff', 1.6],
      [bright, '#fff', 2.2],
      [core, '#fff', 2.8],
    ] as const) {
      pen.strokeStyle = color;
      pen.lineWidth = width * thin;
      pen.stroke(path);
    }
    drawHeads(pen, heads);
    drawInverter(pen, frame, inverterOn(time));
    pen.restore();
  }

  /** A white line around the roof that the label names, and around its office. */
  function drawOutline(pen: CanvasRenderingContext2D, frame: Frame, stage: Point, near: number) {
    const { roof, office } = read(data.roofs, near);
    const officeShape = office.map((corner) => place(frame, corner));
    const outside = new Path2D();
    outside.rect(0, 0, ...stage);
    traceShape(outside, officeShape);
    pen.save();
    pen.lineJoin = 'round';
    pen.shadowColor = '#fff';
    pen.shadowBlur = 16;
    pen.strokeStyle = '#fff';
    pen.lineWidth = small ? 1.6 : 2.2;
    pen.save();
    pen.clip(outside, 'evenodd');
    pen.beginPath();
    traceShape(
      pen,
      roof.map((corner) => place(frame, corner)),
    );
    pen.stroke();
    pen.restore();
    pen.beginPath();
    traceShape(pen, officeShape);
    pen.stroke();
    pen.restore();
  }

  return {
    drawPanels,
    drawCables,
    drawOutline,
    /** The roof that the label names: the one in work, and later the one next to the line. */
    nearRoof(time: number, line: number, frame: Frame) {
      if (time <= firstPanels) return;
      if (time < panelsDone) return clamp(Math.floor((time - firstPanels) / roofStep), 0, 3);
      const away = data.roofs.map(({ middle }) => Math.abs(place(frame, middle)[0] - line));
      return away.indexOf(Math.min(...away));
    },
    /** Where the label of a roof sits: over the middle of its top edge. */
    labelAt(frame: Frame, near: number): Point {
      const corners = read(data.roofs, near).roof.map((corner) => place(frame, corner));
      const xs = corners.map(([x]) => x);
      const top = Math.min(...corners.map(([, y]) => y));
      return [(Math.min(...xs) + Math.max(...xs)) / 2, top - (small ? 16 : 20)];
    },
  };
}
