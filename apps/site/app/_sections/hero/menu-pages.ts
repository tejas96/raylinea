import type { SceneName } from './scene/files';

// The server keeps these files for a year. A changed picture needs a new folder name.
const picture = (name: string) => `/menu/v1/${name}.webp`;

/** What the studio does, each with a picture from the app. */
export const studioPages = [
  { name: 'studio', line: 'studioLine', picture: picture('studio') },
  { name: 'papers', line: 'papersLine', picture: picture('papers') },
  { name: 'proposals', line: 'proposalsLine', picture: picture('proposals') },
  { name: 'crm', line: 'crmLine', picture: picture('crm') },
] as const;

type Site = {
  name: 'residential' | 'commercial' | 'groundMount';
  line: 'residentialLine' | 'commercialLine' | 'groundLine';
  picture: string;
  /** The scene that a press opens. Without one the page is not there yet. */
  scene?: SceneName;
};

export const sites: readonly Site[] = [
  {
    name: 'residential',
    line: 'residentialLine',
    picture: picture('residential'),
    scene: 'residential',
  },
  {
    name: 'commercial',
    line: 'commercialLine',
    picture: picture('commercial'),
    scene: 'commercial',
  },
  { name: 'groundMount', line: 'groundLine', picture: picture('ground') },
];
