import type { Form } from '../scene/files';
import { type Color, clamp, mix, type Point, read, smooth } from '../scene/maths';
import type { LightValues } from './light';
import type { HouseData } from './scene-data';
import type { Mode } from './story';
import { dayPart, type Place, type Stage, type SunPath } from './sun-path';

type Moment = {
  stage: Stage;
  path: SunPath;
  logo: Place;
  rise: Point;
  mode: Mode;
  opening: number;
  hour: number;
  filmSeconds: number;
};

export function sunMoment(now: Moment) {
  const { stage, path, logo, rise, mode, opening, hour, filmSeconds } = now;
  const part = dayPart(hour);
  const edge = smooth(0, 0.035, part) * (1 - smooth(0.965, 1, part));
  const daylight = smooth(0.045, 0.15, part) * (1 - smooth(0.85, 0.955, part));
  const waits = mode === 'opening';
  const start = path.opening(stage, logo, rise, opening);

  if (opening < 5.5) {
    const { sun, radius, risen, dot, name, reveal } = start;
    const dawn = smooth(0.1, 1.6, opening) * (1 - 0.55 * dot) * (1 - smooth(4.3, 5.5, opening));
    return {
      sun,
      radius,
      dot,
      name,
      reveal,
      edge,
      daylight,
      height: mix(0.1, 0.36, risen),
      strength: smooth(0.3, 0.9, opening) * (1 - dot),
      glow: 0.95 * dawn,
      glowAt: rise,
      dotShown: 1,
      nameShown: opening > 2.75 ? 1 : 0,
      rays: 0,
      ripple: 0,
      exposure: mix(0.08, 1, 0.62 * smooth(0.4, 2.3, opening) + 0.38 * smooth(2.6, 4.6, opening)),
    };
  }
  const [x, y] = path.at(stage, part);
  const sun: Point = [x, y + 26 * (1 - smooth(0, 0.05, part))];
  return {
    sun,
    radius: path.radius,
    dot: 1,
    name: start.name,
    reveal: 1,
    edge,
    daylight,
    height: Math.sin(Math.PI * part),
    strength: waits ? 0.25 * smooth(5.5, 6.3, opening) : 0.25 + 0.75 * edge,
    glow: 0.42 * (1 - edge) * (waits ? smooth(5.5, 6.5, opening) : 1),
    glowAt: sun,
    dotShown: 0,
    nameShown: 0,
    rays: waits ? 0 : 1,
    ripple: waits ? smooth(6.1, 7, opening) : mode === 'film' ? clamp(1 - filmSeconds * 1.4) : 0,
    exposure: 1,
  };
}

// The first picture is the evening of 18:00 and the last is the morning of 6:30. Night uses the first.
function pictureLayers(form: Form, hour: number, last: number) {
  if (hour <= 6 || hour >= 18) return { before: 0, after: 1, between: 0 };
  if (hour < 6.5) return { before: 0, after: last, between: (hour - 6) * 2 };
  const halfHours = (18 - hour) * 2;
  // The tall pictures leave out every second half hour in the middle of the day.
  const place = form === 'tall' && halfHours > 1 ? (halfHours + 1) / 2 : halfHours;
  const before = Math.min(last, Math.floor(place));
  return { before, after: Math.min(last, before + 1), between: place - before };
}

type Setting = {
  form: Form;
  stage: Stage;
  ripple: Point;
  density: number;
  clock: number;
  hour: number;
  panels: number;
};

const shores = { tall: [0.697, 0.045], wide: [0.735, 0.105] } as const;

export function lightValues(
  data: HouseData,
  moment: ReturnType<typeof sunMoment>,
  setting: Setting,
): LightValues {
  const { form, stage, ripple, density, clock, hour, panels } = setting;
  const { name, daylight } = moment;
  const layers = pictureLayers(form, hour, data.pictures.length - 1);
  const from: Color = read(data.skyColors, layers.before);
  const to: Color = read(data.skyColors, layers.after);
  const above = [0, 1, 2].map((channel) => {
    const sky = mix(read(from, channel), read(to, channel), layers.between) / 255;
    return mix(sky, 1, daylight);
  });
  return {
    ...layers,
    above,
    daylight,
    density,
    hour,
    panels,
    view: [stage.width, stage.height],
    origin: [stage.x, stage.y],
    size: [data.width, data.height],
    scale: stage.scale,
    roofBox: data.roofBox,
    shore: shores[form],
    time: clock,
    sun: moment.sun,
    sunRadius: moment.radius,
    sunPower: moment.strength,
    low: 1 - smooth(0.05, 0.62, moment.height),
    exposure: moment.exposure,
    dotShape: moment.dot,
    dotShown: moment.dotShown,
    reveal: moment.reveal,
    rays: moment.rays,
    glow: moment.glow,
    glowAt: moment.glowAt,
    namePlace: [name.x, name.y],
    nameSize: [name.width, name.height],
    nameShown: moment.nameShown,
    rippleAt: ripple,
    ripple: moment.ripple,
  };
}
