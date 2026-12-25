import { panelKw } from '../scene/design';
import { numbers, setText } from '../scene/dom';
import type { Form } from '../scene/files';
import { clamp, type Point } from '../scene/maths';
import type { Power } from './power';
import type { RoofLayers } from './roof-drawing';
import { dayPart, type Stage, type SunPath } from './sun-path';

export type ReadoutParts = {
  sun: HTMLElement;
  hint: HTMLElement;
  clock: HTMLElement;
  power: HTMLElement;
  design: HTMLElement;
};
export type ReadoutWords = { design: string; emptyDesign: string };

type Kit = {
  form: Form;
  locale: string;
  path: SunPath;
  power: Power;
  parts: ReadoutParts;
  words: ReadoutWords;
};

/** The sun's handle and its path, the clock and the power card. */
export function createReadouts({ form, locale, path, power, parts, words }: Kit) {
  const oneDecimal = numbers(locale, 1);
  const time = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    numberingSystem: 'latn',
    timeZone: 'UTC',
  });

  return {
    drawPath(
      pen: CanvasRenderingContext2D,
      stage: Stage,
      [x, y]: Point,
      daylight: number,
      strength: number,
    ) {
      if (form === 'tall' || stage.height < 500) return;
      const dark = daylight < 0.42;
      pen.globalAlpha = strength * (dark ? 0.55 : 0.36);
      pen.fillStyle = dark ? '#fff' : '#131313';
      for (let index = 0; index <= 110; index++) {
        const point = path.at(stage, index / 110);
        // What stands in front of the path hides it.
        if (!path.isSky(stage, point)) continue;
        if (Math.hypot(point[0] - x, point[1] - y) < path.radius + 12) continue;
        pen.beginPath();
        pen.arc(...point, 1.15, 0, 7);
        pen.fill();
      }
      pen.globalAlpha = 1;
    },

    placeSun(stage: Stage, [x, y]: Point, hour: number, showsTime: boolean) {
      parts.sun.style.transform = `translate(${x}px, ${y}px)`;
      parts.hint.style.transform = `translate(${clamp(x, 80, stage.width - 80)}px, ${y}px)`;
      const minutes = Math.round(hour * 6) * 10;
      const text = time.format(minutes * 60_000);
      parts.sun.setAttribute('aria-valuenow', String(Math.round(dayPart(hour) * 100)));
      parts.sun.setAttribute('aria-valuetext', text);
      setText(parts.clock, showsTime ? text : '');
    },

    showNumbers(hour: number, layers: RoofLayers, sunIsUp: number, landed: boolean[]) {
      const kw = power.at(hour).reduce((sum, value, index) => sum + (landed[index] ? value : 0), 0);
      const count = landed.filter(Boolean).length;
      setText(parts.power, oneDecimal.format(kw * layers.cables * sunIsUp));
      const design = words.design
        .replace('{count}', String(count))
        .replace('{size}', oneDecimal.format(count * panelKw));
      setText(parts.design, count ? design : words.emptyDesign);
    },
  };
}
