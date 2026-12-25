import { panelKw, pictureShare } from '../scene/design';
import { drawingOn, fitCanvas, numbers, placeTag, setText } from '../scene/dom';
import { type Form, loadPicture, sceneUrl } from '../scene/files';
import { createLoop } from '../scene/loop';
import { clamp, mix, read } from '../scene/maths';
import type { CampusData } from './campus-data';
import { createCampusDrawing, type Frame } from './campus-drawing';
import { createLogoTone } from './logo-tone';
import {
  isScanning,
  landed,
  lineAt,
  showsLine,
  storyEnd,
  type View,
  viewLine,
  views,
} from './story';

const openSeconds = 1;
const closeSeconds = 0.75;
/** The title ends above this part of the screen, so a label stays under it. */
const titleEnd = 0.34;

export type CampusParts = {
  hero: HTMLElement;
  scene: HTMLElement;
  /** The round picture the scene grows out of. */
  icon: HTMLElement;
  /** The name in the header, which lies over the picture. */
  logo: HTMLElement | undefined;
  pictures: HTMLImageElement[];
  panels: HTMLCanvasElement;
  drawing: HTMLCanvasElement;
  handle: HTMLElement;
  hint: HTMLElement;
  label: HTMLElement;
  power: HTMLElement;
  design: HTMLElement;
};

export type CampusWords = { roof: string; design: string; emptyDesign: string };

export type CampusState = {
  /** The visitor has the scan line. */
  free: boolean;
  scanning: boolean;
  lineShown: boolean;
  /** The open view, when the line stands on one. */
  view?: View;
  /** The scene fills the whole screen. */
  full: boolean;
};

type Options = {
  form: Form;
  locale: string;
  parts: CampusParts;
  words: CampusWords;
  calm: boolean;
  /** Starts at the end of the story, on the full screen. */
  settled: boolean;
  onState: (state: CampusState) => void;
  onClosed: () => void;
  onBroken: (error: unknown) => void;
};

async function loadMeasured(form: Form) {
  const file = await (form === 'tall'
    ? import('./measured/tall.json')
    : import('./measured/wide.json'));
  // TypeScript reads each point in the file as a list of any length. CampusData knows the sizes.
  return file.default as unknown as CampusData;
}

/** Everything the scene needs. It stops with an error when a file does not come. */
export async function loadCampus(form: Form) {
  const file = (name: string) => sceneUrl('commercial', form, name);
  const [data] = await Promise.all([
    loadMeasured(form),
    loadPicture(file('built.webp')),
    loadPicture(file('scan.webp')),
  ]);
  return data;
}

export function createCommercial(data: CampusData, options: Options) {
  const { form, locale, parts, words, calm, settled, onState, onClosed, onBroken } = options;
  const { hero, scene } = parts;
  const drawing = createCampusDrawing(form, data);
  const tone = createLogoTone(hero, parts.logo);
  const panelPen = drawingOn(parts.panels);
  const pen = drawingOn(parts.drawing);
  const whole = numbers(locale);
  const oneDecimal = numbers(locale, 1);

  const atEnd = calm || settled;
  let time = atEnd ? storyEnd : 0;
  let line = atEnd ? 0.5 : 0;
  let wanted: number | undefined = atEnd ? 0.5 : undefined;
  let held = false;
  let growth = atEnd ? 1 : 0;
  let opening = true;
  let drawnTime = -1;
  let sent = '';
  let width = 1;
  let height = 1;
  let frame: Frame = { x: 0, y: 0, width: 1, height: 1 };

  function layOut() {
    width = hero.clientWidth;
    height = hero.clientHeight;
    if (!width || !height) return;
    const scale = Math.max(width / data.width, (height * pictureShare(form)) / data.height);
    const [across, down] = [data.width * scale, data.height * scale];
    frame = { x: (width - across) / 2, y: height - down, width: across, height: down };
    for (const { style } of parts.pictures) {
      style.width = `${frame.width}px`;
      style.height = `${frame.height}px`;
      style.left = `${frame.x}px`;
      style.top = `${frame.y}px`;
    }
    const density = Math.min(devicePixelRatio, 2);
    for (const [canvas, brush] of [
      [parts.panels, panelPen],
      [parts.drawing, pen],
    ] as const) {
      fitCanvas(canvas, width, height, density);
      brush.setTransform(density, 0, 0, density, 0, 0);
    }
    tone.measure();
    drawnTime = -1;
  }

  /** The scene is a circle that grows out of its round picture. True while it is not closed. */
  function grow(seconds: number) {
    if (opening && growth >= 1) return true;
    growth = clamp(growth + (opening ? seconds / openSeconds : -seconds / closeSeconds));
    const eased = growth < 0.5 ? 4 * growth ** 3 : 1 - (2 - 2 * growth) ** 3 / 2;
    const origin = hero.getBoundingClientRect();
    const icon = parts.icon.getBoundingClientRect();
    const x = icon.left - origin.left + icon.width / 2;
    const y = icon.top - origin.top + icon.height / 2;
    const corner = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
    const radius = mix(icon.width / 2, corner, eased);
    scene.style.clipPath = growth >= 1 ? '' : `circle(${radius}px at ${x}px ${y}px)`;
    tone.setCircle(growth >= 1 ? undefined : { x, y, radius });
    return opening || growth > 0;
  }

  function moveLine(seconds: number) {
    if (wanted === undefined) line = lineAt(time);
    else line += (wanted - line) * (calm ? 1 : Math.min(1, seconds * (held ? 22 : 6)));
  }

  function showNumbers(near: number | undefined) {
    const count = data.roofs.reduce(
      (sum, roof, index) => sum + roof.count * landed(index, time),
      0,
    );
    const panels = Math.round(count);
    setText(parts.power, whole.format(panels * panelKw));
    const design = words.design.replace('{count}', whole.format(panels));
    setText(parts.design, panels ? design : words.emptyDesign);
    if (near === undefined) {
      parts.label.style.opacity = '0';
      parts.label.style.visibility = 'hidden';
      return;
    }
    const roof = read(data.roofs, near);
    const text = words.roof
      .replace('{height}', oneDecimal.format(roof.height))
      .replace('{count}', whole.format(roof.count));
    setText(parts.label, text);
    const [x, y] = drawing.labelAt(frame, near);
    placeTag(parts.label, [x, Math.max(y, height * titleEnd)], 1, width);
  }

  function openView(): View | undefined {
    const place = wanted ?? 0.5;
    return views.find((view) => Math.abs(place - viewLine[view]) < 0.021);
  }

  function tellState() {
    const free = time >= storyEnd;
    const state: CampusState = {
      free,
      scanning: isScanning(time),
      lineShown: showsLine(time, free),
      view: free ? openView() : undefined,
      full: opening && growth >= 1,
    };
    const key = JSON.stringify(state);
    if (key === sent) return;
    sent = key;
    onState(state);
  }

  function draw(seconds: number, now: number) {
    if (!grow(seconds)) {
      loop.run(false);
      tone.clear();
      onClosed();
      return;
    }
    time = Math.min(storyEnd, time + seconds);
    moveLine(seconds);
    const x = line * width;
    scene.style.setProperty('--line', `${x}px`);
    parts.handle.setAttribute('aria-valuenow', String(Math.round(line * 100)));
    if (time !== drawnTime) {
      drawnTime = time;
      panelPen.clearRect(0, 0, width, height);
      drawing.drawPanels(panelPen, frame, time);
    }
    const near = drawing.nearRoof(time, x, frame);
    pen.clearRect(0, 0, width, height);
    if (near !== undefined) drawing.drawOutline(pen, frame, [width, height], near);
    drawing.drawCables(pen, frame, time, calm ? 0 : now / 1000);
    showNumbers(near);
    tone.show(isScanning(time) ? width * 2 : x);
    tellState();
  }

  const loop = createLoop(hero, (seconds, now) => {
    try {
      draw(seconds, now);
    } catch (error) {
      loop.run(false);
      onBroken(error);
    }
  });
  const sizes = new ResizeObserver(layOut);
  sizes.observe(hero);
  layOut();

  /** The visitor takes the line. The story jumps to its end. */
  function moveTo(part: number) {
    time = storyEnd;
    wanted = part;
    parts.hint.style.opacity = '0';
  }

  return {
    open() {
      opening = true;
      loop.run(true);
    },
    close() {
      opening = false;
      if (calm) growth = 0;
    },
    hold(on: boolean) {
      held = on;
    },
    /** The scan can be moved when it is complete. */
    canMove: () => !isScanning(time) && opening,
    dragTo: (x: number) => moveTo(clamp(x / width, 0.02, 0.98)),
    moveBy: (part: number) => moveTo(clamp((wanted ?? line) + part, 0.02, 0.98)),
    show: (view: View) => moveTo(viewLine[view]),
    playAgain() {
      if (calm) return;
      time = 0;
      line = 0;
      wanted = undefined;
      parts.hint.style.opacity = '';
    },
    dispose() {
      loop.dispose();
      sizes.disconnect();
      tone.clear();
    },
  };
}
export type Commercial = ReturnType<typeof createCommercial>;
