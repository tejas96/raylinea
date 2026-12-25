/** The tall pictures have their own camera, so a phone shows the whole building. */
export const forms = ['tall', 'wide'] as const;
export type Form = (typeof forms)[number];
export const sceneNames = ['residential', 'commercial'] as const;
export type SceneName = (typeof sceneNames)[number];

export const tallScreen = '(max-aspect-ratio: 4/5)';
export const calmMotion = '(prefers-reduced-motion: reduce)';

// The server keeps these files for a year. A changed picture needs a new folder name.
const root = '/scenes/v1';

export function iconUrl(scene: SceneName) {
  return `${root}/${scene}/icon.webp`;
}

export function sceneUrl(scene: SceneName, form: Form, file: string) {
  return `${root}/${scene}/${form}/${file}`;
}

export async function loadPicture(url: string) {
  const picture = new Image();
  picture.src = url;
  await picture.decode();
  return picture;
}
