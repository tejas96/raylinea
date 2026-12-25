import { drawingOn, traceShape } from '../scene/dom';
import type { Form } from '../scene/files';
import { clamp, mix, type Point, read, smooth } from '../scene/maths';
import type { Power, Shade } from './power';
import { cellsPerPanel, type Panel, panels, type Roof, scanDots } from './roof';
import type { HouseData } from './scene-data';

/** How far each layer on the roof has come, 0 to 1. */
export type RoofLayers = { scan: number; energy: number; panels: number; cables: number };

export type RoofMoment = {
  layers: RoofLayers;
  hour: number;
  daylight: number;
  time: number;
  /** Half hours of sun in the energy map. */
  collected: number;
  /** The shade while the film shows it: how strong, and how far the light has run over the roof. */
  shade: { strength: number; run: number; casters: number };
};

type Kit = {
  form: Form;
  data: HouseData;
  roof: Roof;
  power: Power;
  shade: Shade;
  shadePicture: HTMLImageElement;
  casterPicture: HTMLImageElement;
};

export function landing(order: number, part: number) {
  return clamp((part * 1.32 - order) / 0.32);
}

const rowColors = ['#ffb020', '#28d7c4'] as const;
const panelBlues = [
  [0, 30, 44, 74],
  [0.55, 62, 86, 130],
  [1, 36, 52, 88],
] as const;

export function createRoofDrawing(kit: Kit) {
  const { form, data, roof, power, shade, shadePicture, casterPicture } = kit;
  const dots = scanDots(roof);
  const [left, top, right, bottom] = data.roofBox;
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = right - left;
  maskCanvas.height = bottom - top;
  const maskPen = drawingOn(maskCanvas);
  let maskKey = '';
  const run = [0, 0];
  const landed = (panel: Panel, part: number) => landing(read(power.order, panel.index), part);

  function shape(pen: CanvasRenderingContext2D, points: readonly Point[]) {
    pen.beginPath();
    traceShape(pen, points);
  }

  /** Shows the picture with panels only where a panel has landed. Gives the canvas when it changed. */
  function panelMask(part: number) {
    const done = panels.filter((panel) => landed(panel, part) >= 1);
    const key = done.map(({ index }) => index).join();
    if (key === maskKey) return;
    maskKey = key;
    maskPen.setTransform(1, 0, 0, 1, 0, 0);
    maskPen.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    maskPen.translate(-left, -top);
    for (const panel of done) {
      shape(maskPen, roof.cutout(panel));
      maskPen.fill();
    }
    return maskCanvas;
  }

  function drawScan(pen: CanvasRenderingContext2D, { layers }: RoofMoment) {
    if (layers.scan <= 0 || layers.panels >= 1 || layers.energy >= 1) return;
    for (const { point, delay } of dots) {
      const age = layers.scan * 1.35 - delay;
      if (age < 0) continue;
      const hot = Math.exp(-age * 9);
      const dot = 1.1 + 2.1 * hot;
      pen.globalAlpha = clamp(0.16 + hot) * (1 - layers.energy);
      pen.fillStyle = hot > 0.35 ? '#fff' : '#ffe9c4';
      pen.fillRect(point[0], point[1], dot, dot);
    }
    pen.globalAlpha = 1;
  }

  function drawEnergy(pen: CanvasRenderingContext2D, moment: RoofMoment) {
    const { layers, daylight } = moment;
    if (layers.energy <= 0 || layers.panels >= 1) return;
    const energy = power.collected(moment.collected);
    for (const panel of panels) {
      const open = 1 - smooth(0.45, 1, landed(panel, layers.panels));
      if (open <= 0) continue;
      for (let cell = 0; cell < cellsPerPanel; cell++) {
        const index = panel.index * cellsPerPanel + cell;
        const sun = energy(index);
        if (sun < 0.02) continue;
        pen.globalAlpha = Math.min(mix(0.7, 0.84, daylight), sun * 1.5) * layers.energy * open;
        pen.fillStyle = `rgb(${mix(214, 255, sun)} ${mix(84, 206, sun ** 1.4)} ${mix(16, 104, sun ** 3)})`;
        shape(pen, read(roof.cells, index));
        pen.fill();
      }
    }
    pen.globalAlpha = 1;
  }

  function drawFallingPanel(
    pen: CanvasRenderingContext2D,
    panel: Panel,
    part: number,
    light: number,
  ) {
    const away = (1 - part) ** 2.6;
    const corners = roof.rectangle(panel.x, panel.s, 0.57, 1.14, 0.1 + 3.6 * away);
    const paint = pen.createLinearGradient(...corners[0], ...corners[2]);
    for (const [stop, red, green, blue] of panelBlues) {
      paint.addColorStop(stop, `rgb(${red * light} ${green * light} ${blue * light})`);
    }
    pen.globalAlpha = 0.34 * (1 - away) * clamp(part * 3);
    pen.fillStyle = '#000';
    shape(pen, roof.rectangle(panel.x, panel.s, 0.57, 1.14, 0.02));
    pen.fill();
    pen.globalAlpha = clamp(part * 5);
    pen.fillStyle = paint;
    shape(pen, corners);
    pen.fill();
    pen.strokeStyle = `rgb(255 214 150 / ${0.25 + 0.6 * (1 - part)})`;
    pen.lineWidth = 1.4;
    pen.stroke();
    pen.globalAlpha = 1;
  }

  function drawPanels(pen: CanvasRenderingContext2D, { layers, daylight }: RoofMoment) {
    if (layers.panels <= 0 || layers.panels >= 1) return;
    for (const panel of panels) {
      const part = landed(panel, layers.panels);
      if (part > 0 && part < 1) drawFallingPanel(pen, panel, part, 0.42 + 0.58 * daylight);
    }
  }

  function drawShadeFront(pen: CanvasRenderingContext2D, x: number, part: number) {
    const strength = Math.sin(Math.PI * part) ** 0.4;
    pen.globalCompositeOperation = 'lighter';
    pen.lineCap = 'round';
    for (const [width, opacity, color] of [
      [26, 0.1, '#3f8cff'],
      [10, 0.28, '#6fb4ff'],
      [2.4, 0.95, '#eaf7ff'],
    ] as const) {
      pen.globalAlpha = opacity * strength;
      pen.strokeStyle = color;
      pen.lineWidth = width;
      pen.beginPath();
      pen.moveTo(...roof.at(x, -2.72));
      pen.lineTo(...roof.at(x, 3.3));
      pen.stroke();
    }
    pen.globalCompositeOperation = 'source-over';
    pen.globalAlpha = 1;
  }

  function drawShadedPanels(pen: CanvasRenderingContext2D, hour: number, strength: number) {
    const shaded = shade.onPanels(hour);
    pen.fillStyle = '#030817';
    for (const { index, x, s } of panels) {
      const part = read(shaded, index);
      if (part < 0.04) continue;
      pen.globalAlpha = 0.5 * part * strength;
      shape(pen, roof.rectangle(x, s, 0.567, 1.139, 0.06));
      pen.fill();
    }
  }

  function drawShade(
    pen: CanvasRenderingContext2D,
    { hour, time, layers, shade: show }: RoofMoment,
  ) {
    if (show.casters > 0.01) {
      pen.globalAlpha = show.casters * (0.82 + 0.18 * Math.sin(time * 3.2));
      pen.drawImage(casterPicture, 0, 0);
      pen.globalAlpha = 1;
    }
    if (show.strength <= 0.01) return;
    const front = -8.2 + 16.4 * smooth(0, 1, show.run);
    pen.save();
    if (show.run < 1) {
      shape(pen, [
        roof.at(-8.4, -3.1),
        roof.at(front, -3.1),
        roof.at(front, 4.2),
        roof.at(-8.4, 4.2),
      ]);
      pen.clip();
    }
    if (layers.panels >= 1) drawShadedPanels(pen, hour, show.strength);
    const { before, after, part } = shade.moment(hour);
    const step = shadePicture.height / data.shade.count;
    const swap = smooth(0.25, 0.75, part);
    for (const [picture, opacity] of [
      [before, 1 - swap ** 2],
      [after, 1 - (1 - swap) ** 2],
    ] as const) {
      pen.globalAlpha = opacity * show.strength;
      const { width } = maskCanvas;
      pen.drawImage(
        shadePicture,
        0,
        picture * step,
        width,
        step,
        left,
        top,
        width,
        maskCanvas.height,
      );
    }
    pen.restore();
    if (show.run > 0 && show.run < 1) drawShadeFront(pen, front, show.run);
  }

  const cables = rowColors.map((color, row) => {
    const joints = panels
      .filter((panel) => panel.row === row)
      .map(({ x, s }) => roof.at(x, s, 0.16));
    const x = -7.42 - 0.06 * row;
    const line = new Path2D();
    line.moveTo(...read(joints, 0));
    for (const point of joints) line.lineTo(...point);
    line.lineTo(...roof.at(x, row * 2.29, 0.16));
    line.lineTo(...roof.at(x, -1.5, 0.16));
    line.lineTo(...roof.at(x, -2.7, 0.12));
    return { color, joints, line };
  });

  function drawCables(pen: CanvasRenderingContext2D, moment: RoofMoment, seconds: number) {
    const part = moment.layers.cables;
    if (part <= 0) return;
    const live = clamp(moment.daylight * 1.2);
    const speed = power.at(moment.hour).reduce((sum, kw) => sum + kw, 0) / 13;
    pen.lineJoin = 'round';
    pen.lineCap = 'round';
    cables.forEach(({ color, joints, line }, row) => {
      pen.setLineDash([1100 * part, 1100]);
      pen.shadowColor = color;
      pen.shadowBlur = 22 * live;
      pen.strokeStyle = color;
      pen.lineWidth = form === 'tall' ? 2.8 : 3.4;
      pen.stroke(line);
      pen.shadowBlur = 0;
      if (part >= 1 && live > 0.05) {
        const place = read(run, row) + seconds * 70 * speed;
        run[row] = place;
        pen.setLineDash([12, 46]);
        pen.lineDashOffset = -place;
        pen.strokeStyle = '#fff';
        pen.lineWidth = 2.4;
        pen.globalAlpha = live;
        pen.stroke(line);
        pen.globalAlpha = 1;
        pen.lineDashOffset = 0;
      }
      pen.setLineDash([]);
      pen.strokeStyle = color;
      pen.fillStyle = '#fff';
      pen.lineWidth = 2;
      joints.slice(0, Math.floor(part * 15) + 1).forEach(([x, y]) => {
        pen.beginPath();
        pen.arc(x, y, form === 'tall' ? 3 : 4, 0, 7);
        pen.fill();
        pen.stroke();
      });
    });
  }

  return {
    panelMask,
    landed: (part: number) => panels.map((panel) => landed(panel, part) >= 1),
    draw(pen: CanvasRenderingContext2D, moment: RoofMoment, seconds: number) {
      drawScan(pen, moment);
      drawEnergy(pen, moment);
      drawPanels(pen, moment);
      drawShade(pen, moment);
      drawCables(pen, moment, seconds);
    },
  };
}
