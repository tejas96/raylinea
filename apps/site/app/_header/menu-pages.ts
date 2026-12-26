import type { Page } from '../../routing/links';

// The server keeps these files for a year. A changed picture needs a new folder name.
const picture = (name: string) => `/menu/v2/${name}.webp`;

/** What the studio does, each with a picture of the same house. */
export const studioPages = [
  { name: 'studio', line: 'studioLine', page: 'Studio', picture: picture('studio') },
  { name: 'papers', line: 'papersLine', page: 'Papers', picture: picture('papers') },
  { name: 'proposals', line: 'proposalsLine', page: 'Proposals', picture: picture('proposals') },
  { name: 'crm', line: 'crmLine', page: 'Crm', picture: picture('crm') },
] as const satisfies readonly { name: string; line: string; page: Page; picture: string }[];

/** The kinds of sites. The first two are scenes of the hero, and ground mount is a page. */
export const sites = [
  { name: 'residential', line: 'residentialLine', picture: picture('residential') },
  { name: 'commercial', line: 'commercialLine', picture: picture('commercial') },
  { name: 'groundMount', line: 'groundLine', picture: picture('ground') },
] as const;

/** The pages with a plain name in the bar. */
export const plainPages = [
  { name: 'plants', page: 'Operations' },
  { name: 'pricing', page: 'Pricing' },
] as const satisfies readonly { name: string; page: Page }[];

/** The pages about a thing that does not work yet. Every link to them says "Soon". */
export const soonPages: readonly Page[] = ['GroundMount', 'Operations'];
