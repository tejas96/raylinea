/// <reference path="./picture-modules.d.ts" />
import type { ProposalPictureName } from './ProposalPicture.types';
import dusk from './pictures/dusk.jpg';
import evening from './pictures/evening.jpg';
import factory from './pictures/factory.jpg';
import home from './pictures/home.jpg';
import panels from './pictures/panels.jpg';
import roof from './pictures/roof.jpg';
import site from './pictures/site.jpg';
import society from './pictures/society.jpg';
import sunLongestAfternoon from './pictures/sun-longest-afternoon.jpg';
import sunLongestMorning from './pictures/sun-longest-morning.jpg';
import sunLongestNoon from './pictures/sun-longest-noon.jpg';
import sunShortestAfternoon from './pictures/sun-shortest-afternoon.jpg';
import sunShortestMorning from './pictures/sun-shortest-morning.jpg';
import sunShortestNoon from './pictures/sun-shortest-noon.jpg';
import sunYear from './pictures/sun-year.jpg';
import villa from './pictures/villa.jpg';

/** A picture's address on the web: Vite hands one over as it is, Next inside an object. */
function addressOf(file: string | number | { readonly src: string }): string | undefined {
  if (typeof file === 'string') return file;
  return typeof file === 'number' ? undefined : file.src;
}

const FILES: Readonly<Record<ProposalPictureName, string | undefined>> = {
  home: addressOf(home),
  villa: addressOf(villa),
  factory: addressOf(factory),
  society: addressOf(society),
  site: addressOf(site),
  roof: addressOf(roof),
  dusk: addressOf(dusk),
  panels: addressOf(panels),
  evening: addressOf(evening),
  sun_year: addressOf(sunYear),
  sun_longest_morning: addressOf(sunLongestMorning),
  sun_longest_noon: addressOf(sunLongestNoon),
  sun_longest_afternoon: addressOf(sunLongestAfternoon),
  sun_shortest_morning: addressOf(sunShortestMorning),
  sun_shortest_noon: addressOf(sunShortestNoon),
  sun_shortest_afternoon: addressOf(sunShortestAfternoon),
};

/** The address the web draws a platform picture from. */
export function pictureAddress(name: ProposalPictureName): string | undefined {
  return FILES[name];
}
