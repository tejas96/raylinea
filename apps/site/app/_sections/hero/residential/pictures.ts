import { drawingOn } from '../scene/dom';
import { type Form, loadPicture, sceneUrl } from '../scene/files';
import { read } from '../scene/maths';
import type { Light } from './light';
import type { HouseData } from './scene-data';

async function loadMeasured(form: Form) {
  const file = await (form === 'tall'
    ? import('./measured/tall.json')
    : import('./measured/wide.json'));
  // TypeScript reads each point in the file as a list of any length. HouseData knows the sizes.
  return file.default as unknown as HouseData;
}

/** What the scene needs before its first frame. */
export async function loadHouse(form: Form) {
  const file = (name: string) => sceneUrl('residential', form, name);
  const [data, sky, shadePicture, casterPicture] = await Promise.all([
    loadMeasured(form),
    loadPicture(file('sky.png')),
    loadPicture(file('shade.webp')),
    loadPicture(file('casters.webp')),
  ]);
  return { data, sky, shadePicture, casterPicture };
}

/** The name of the logo in white, without its dot: the sun is the dot. */
export async function loadName(logo: SVGElement) {
  const copy = logo.cloneNode(true) as SVGElement;
  copy.querySelector('circle')?.remove();
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', '2048');
  copy.setAttribute('height', '411');
  const source = new XMLSerializer().serializeToString(copy);
  const picture = await loadPicture(`data:image/svg+xml,${encodeURIComponent(source)}`);
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 411;
  drawingOn(canvas).drawImage(picture, 0, 0, 2048, 411);
  return canvas;
}

function pictureName(data: HouseData, kind: 'day' | 'panels', layer: number) {
  return `${kind}-${String(read(data.pictures, layer)).padStart(2, '0')}.webp`;
}

const twoAtATime = 2;

/** Loads the whole day in order. The first picture is there when `first` is done. */
export function loadDay(form: Form, data: HouseData, light: Light, stopped: () => boolean) {
  const jobs = data.pictures.flatMap((_, layer) => [
    { layer, kind: 'day', target: 'dayPictures' } as const,
    { layer, kind: 'panels', target: 'panelPictures' } as const,
  ]);

  async function put({ layer, kind, target }: (typeof jobs)[number]) {
    const url = sceneUrl('residential', form, pictureName(data, kind, layer));
    // One more try: a phone on the road loses a file now and then.
    const picture = await loadPicture(url).catch(() => loadPicture(url));
    if (!stopped()) light.setPicture(target, layer, picture);
  }

  const first = put(read(jobs, 0)).then(light.check);
  const waiting = jobs.slice(1);
  async function work() {
    await first;
    for (let job = waiting.shift(); job && !stopped(); job = waiting.shift()) await put(job);
  }
  const all = Promise.all(Array.from({ length: twoAtATime }, work)).then(light.check);
  return { first, all };
}
