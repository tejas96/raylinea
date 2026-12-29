/// <reference path="./picture-modules.d.ts" />
import type { ImageSourcePropType } from 'react-native';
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

/** Metro hands a bundled picture over as the number of its registered asset. */
function sourceOf(file: string | number | { readonly src: string }): ImageSourcePropType {
  if (typeof file === 'number') return file;
  return { uri: typeof file === 'string' ? file : file.src };
}

const FILES: Readonly<Record<ProposalPictureName, ImageSourcePropType>> = {
  home: sourceOf(home),
  villa: sourceOf(villa),
  factory: sourceOf(factory),
  society: sourceOf(society),
  site: sourceOf(site),
  roof: sourceOf(roof),
  dusk: sourceOf(dusk),
  panels: sourceOf(panels),
  evening: sourceOf(evening),
  sun_year: sourceOf(sunYear),
  sun_longest_morning: sourceOf(sunLongestMorning),
  sun_longest_noon: sourceOf(sunLongestNoon),
  sun_longest_afternoon: sourceOf(sunLongestAfternoon),
  sun_shortest_morning: sourceOf(sunShortestMorning),
  sun_shortest_noon: sourceOf(sunShortestNoon),
  sun_shortest_afternoon: sourceOf(sunShortestAfternoon),
};

/** What the phone's image view draws a platform picture from. */
export function pictureSource(name: ProposalPictureName): ImageSourcePropType {
  return FILES[name];
}
