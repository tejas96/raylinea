import { placeTag, setText } from '../scene/dom';
import type { Form } from '../scene/files';
import { clamp, mix, type Point, read, smooth } from '../scene/maths';
import type { Power, Shade } from './power';
import type { Roof } from './roof';
import type { HouseData } from './scene-data';
import type { Stage } from './sun-path';

export type LabelParts = { tree: HTMLElement; chimney: HTMLElement; loss: HTMLElement };

export type LabelMoment = {
  stage: Stage;
  hour: number;
  time: number;
  seconds: number;
  /** The clock of the film, or nothing when the visitor has the sun. */
  film?: { seconds: number; film: number };
  /** True when all panels are on the roof and the sun is in the visitor's hand. */
  showsLoss: boolean;
};

/** The round scene buttons end before this place on a wide screen. */
const besideSwitch = 98;

export function createLabels(
  form: Form,
  data: HouseData,
  roof: Roof,
  power: Power,
  shade: Shade,
  parts: LabelParts,
  lossText: string,
) {
  const tall = form === 'tall';
  const { tree, chimney, centers } = data.shade;
  let aim: Point | undefined;

  function onScreen(stage: Stage, [x, y]: Point): Point {
    return [stage.x + x * stage.scale, stage.y + y * stage.scale];
  }

  function link(
    pen: CanvasRenderingContext2D,
    [from, to]: readonly [Point, Point],
    opacity: number,
    time: number,
    lift: number,
  ) {
    if (opacity < 0.02) return;
    const middle = (from[1] + to[1]) / 2;
    pen.save();
    pen.globalAlpha = opacity;
    pen.strokeStyle = '#fff';
    pen.fillStyle = '#fff';
    pen.lineWidth = 1.6;
    pen.lineCap = 'round';
    pen.setLineDash([2, 6]);
    pen.lineDashOffset = -time * 22;
    pen.shadowColor = 'rgb(0 30 90 / 70%)';
    pen.shadowBlur = 6;
    pen.beginPath();
    pen.moveTo(...from);
    pen.quadraticCurveTo(
      (from[0] + to[0]) / 2,
      lift ? Math.min(from[1], to[1]) - lift : middle,
      ...to,
    );
    pen.stroke();
    pen.setLineDash([]);
    pen.beginPath();
    pen.arc(to[0], to[1], 3.6, 0, 7);
    pen.fill();
    pen.restore();
  }

  // The end of the line follows the shade softly, at the same speed on every screen.
  function follow(hour: number, seconds: number) {
    const [center] = read(centers, shade.moment(hour).before);
    if (!aim || Math.abs(aim[0] - center[0]) > 3) aim = center;
    const part = 1 - Math.exp(-3 * seconds);
    aim = [mix(aim[0], center[0], part), mix(aim[1], center[1], part)];
    return aim;
  }

  function strengths(film: LabelMoment['film']) {
    if (!film || film.film >= 2) return { tree: 0, chimney: 0 };
    const end = 1 - smooth(1.55, 1.9, film.film);
    // A phone has room for one name at a time.
    const treeEnd = tall ? 1 - smooth(2.7, 2.95, film.seconds) : end;
    const chimneyStart = tall ? smooth(3, 3.25, film.seconds) : smooth(2.2, 2.6, film.seconds);
    return { tree: smooth(1.5, 1.9, film.seconds) * treeEnd, chimney: chimneyStart * end };
  }

  function drawNames(pen: CanvasRenderingContext2D, moment: LabelMoment) {
    const { stage, hour, time, seconds, film } = moment;
    const show = strengths(film);
    const [aimX, aimS] = follow(hour, seconds);
    const shaded = onScreen(stage, roof.at(aimX, aimS, 0.1));
    const chimneyX = (chimney[0] + chimney[2]) / 2;
    if (tall) {
      const x = stage.width * 0.36;
      const y = onScreen(stage, roof.at(0, -2.9))[1] + 34;
      placeTag(parts.tree, [x, y], show.tree, stage.width);
      placeTag(parts.chimney, [x, y], show.chimney, stage.width);
      const leaves: Point = [mix(tree[0], tree[2], 0.52), mix(tree[1], tree[3], 0.24)];
      link(pen, [onScreen(stage, leaves), shaded], show.tree, time, 10);
      const foot = onScreen(stage, [chimneyX, chimney[3] - 14]);
      link(pen, [[stage.width * 0.3, y - 15], foot], show.chimney, time, 0);
      return;
    }
    const leaves = onScreen(stage, [mix(tree[0], tree[2], 0.5), mix(tree[1], tree[3], 0.52)]);
    placeTag(parts.tree, leaves, show.tree, stage.width, besideSwitch);
    const width = parts.tree.offsetWidth;
    const edge: Point = [Math.max(leaves[0] + width / 2, besideSwitch + width) + 4, leaves[1]];
    link(pen, [edge, shaded], show.tree, time, 24);
    const [x, y] = onScreen(stage, [chimneyX, chimney[1]]);
    placeTag(parts.chimney, [x, y - 26], show.chimney, stage.width);
  }

  function showLoss({ stage, hour, showsLoss }: LabelMoment) {
    let loss = 0;
    if (showsLoss) {
      const open = power.withoutShade(hour);
      const made = power.at(hour).reduce((sum, kw) => sum + kw, 0);
      loss = open > 0 ? clamp(1 - made / open) : 0;
    }
    const strength = smooth(0.015, 0.05, loss) * smooth(6.75, 7.05, hour);
    if (strength > 0.01) {
      setText(parts.loss, lossText.replace('{percent}', String(Math.round(loss * 100))));
    }
    const x = tall ? stage.width / 2 : onScreen(stage, roof.at(-2.5, 0, 0.1))[0];
    const edge = onScreen(stage, roof.at(tall ? 0 : -2.5, -2.9))[1];
    placeTag(parts.loss, [x, edge + (tall ? 34 : 40)], strength, stage.width);
  }

  return {
    draw(pen: CanvasRenderingContext2D, moment: LabelMoment) {
      drawNames(pen, moment);
      showLoss(moment);
    },
  };
}
