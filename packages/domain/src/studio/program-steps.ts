import { numbersSaid } from './numbers-said';
import { type ArraysRead, pvsystAzimuth, type SubArray } from './program-arrays';
import type { PvsystWords } from './program-pvsyst-words';
import type { ShadeModel } from './program-shade';

/** The page that leads a person through PVsyst with the files of a design: what to open, what to type, and what is not in them. */

export interface StepsAbout {
  /** Which design it is of. */
  readonly design: string;
  readonly files: readonly { readonly name: string; readonly of: 'shade' | 'panel' | 'inverter' }[];
  readonly place: { readonly latitude: number; readonly longitude: number } | null;
  /** By their names: the models that a person has to look at, each for what its datasheet does not say. */
  readonly noDiode: readonly string[];
  readonly thinFilm: readonly string[];
  readonly noCells: readonly string[];
  readonly noSystemVolts: readonly string[];
  readonly noAcVolts: readonly string[];
  readonly arrays: ArraysRead;
  readonly shade: ShadeModel;
  readonly has: {
    readonly wiring: boolean;
    readonly battery: boolean;
    readonly optimisers: boolean;
  };
}

/** Nearer than this to the roof, PVsyst says that a table runs into it. */
const NEAR_M = 0.03;

const escaped = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const said = (text: string): string => `<p>${escaped(text)}</p>`;
const list = (items: readonly string[], as: 'ol' | 'ul'): string =>
  `<${as}>${items.map((item) => `<li>${escaped(item)}</li>`).join('')}</${as}>`;
const section = (title: string, inside: readonly string[]): string =>
  `<section><h2>${escaped(title)}</h2>${inside.join('')}</section>`;

function table(heads: readonly string[], rows: readonly (readonly string[])[]): string {
  const cells = (tag: 'th' | 'td', texts: readonly string[]) =>
    `<tr>${texts.map((text) => `<${tag}>${escaped(text)}</${tag}>`).join('')}</tr>`;
  return `<div class="wide"><table><thead>${cells('th', heads)}</thead><tbody>${rows.map((row) => cells('td', row)).join('')}</tbody></table></div>`;
}

const LOOKS = `
:root { color-scheme: light; }
body { margin: 0 auto; max-width: 52rem; padding: 2rem 1.25rem; font: 1rem/1.5 system-ui, sans-serif; color: #111; background: #fff; }
h1 { margin: 0; font-size: 1.5rem; }
h2 { margin: 2rem 0 .5rem; font-size: 1.125rem; }
p, ol, ul { margin: .5rem 0; }
li { margin: .25rem 0; }
.wide { overflow-x: auto; }
table { border-collapse: collapse; margin: .5rem 0; font-variant-numeric: tabular-nums; }
th, td { padding: .375rem .75rem .375rem 0; border-bottom: 1px solid #ddd; text-align: start; vertical-align: top; }
th { font-weight: 500; color: #555; }
footer { margin-top: 2.5rem; color: #555; font-size: .875rem; }
@media print { body { padding: 0; } section { break-inside: avoid; } }
`;

type Said = (about: StepsAbout, words: PvsystWords) => string;

const filesSaid: Said = ({ files }, { files: say, heads }) =>
  section(say.title, [
    table(
      [heads.file, heads.what],
      files.map(({ name, of }) => [name, say[of]]),
    ),
  ]);

/** What is said of some things by their names; nothing where there are none. */
const saidOf = (names: readonly string[], say: (names: readonly string[]) => string) =>
  names.length === 0 ? [] : [say(names)];

const partsSaid: Said = (about, { parts }) => {
  const hasInverter = about.files.some(({ of }) => of === 'inverter');
  const panels = about.files.filter(({ of }) => of === 'panel').length;
  return section(parts.title(hasInverter), [
    list(parts.steps(hasInverter), 'ol'),
    ...[
      parts.own,
      ...(about.noDiode.length < panels ? [parts.solved] : []),
      ...saidOf(about.noDiode, parts.noDiode),
      ...saidOf(about.thinFilm, parts.thinFilm),
      ...saidOf(about.noCells, parts.noCells),
      ...saidOf(about.noSystemVolts, parts.noSystemVolts),
      ...saidOf(about.noAcVolts, parts.noAcVolts),
      parts.diodes,
    ].map(said),
  ]);
};

const siteSaid: Said = ({ place }, { site }) =>
  section(site.title, [
    said(place === null ? site.noPlace : site.place(place.latitude, place.longitude)),
    list(site.steps, 'ol'),
  ]);

const onSaid = ({ on }: SubArray, words: PvsystWords): string =>
  on.of === 'units' ? words.units(on.units) : words.boxes(on.boxes, on.inputs);

const systemSaid: Said = ({ arrays: { planes, arrays, shared, loose }, place, has }, words) => {
  const { system, heads, number, kwp: kwpSaid, degrees, compass, level } = words;
  const latitude = place?.latitude ?? 0;
  const azimuth = (facing: number) => degrees(pvsystAzimuth(facing, latitude));
  const planeSaid = (plane: SubArray['planes'][number]) =>
    `${degrees(plane.tiltDeg)} / ${azimuth(plane.facingDeg)}`;
  const isMixed = arrays.some((array) => array.planes.length > 1);
  return section(system.title, [
    said(system.planes),
    table(
      [heads.plane, heads.tilt, heads.azimuth, heads.looks, heads.tables, heads.panels, heads.kwp],
      planes.map(({ tiltDeg, facingDeg, tables, panels, kwp }, i) => [
        String(i + 1),
        degrees(tiltDeg),
        azimuth(facingDeg),
        tiltDeg === 0 ? level : compass(facingDeg),
        numbersSaid(tables),
        number(panels),
        kwpSaid(kwp),
      ]),
    ),
    said(system.azimuth(latitude >= 0 ? 'south' : 'north')),
    ...(place === null ? [said(system.noPlace)] : []),
    ...(arrays.length === 0
      ? []
      : [
          said(system.arrays),
          table(
            [
              heads.panel,
              heads.inverter,
              `${heads.tilt} / ${heads.azimuth}`,
              heads.strings,
              heads.on,
            ],
            arrays.map((array) => [
              array.panel,
              array.inverter,
              array.planes.map(planeSaid).join(', '),
              words.inSeries(array.strings, array.inSeries),
              onSaid(array, words),
            ]),
          ),
        ]),
    ...(shared === null ? [] : [said(system.shared(shared))]),
    ...(isMixed ? [said(system.mixed)] : []),
    ...(has.wiring ? [] : [said(system.noWiring)]),
    ...(has.wiring && loose > 0 ? [said(system.loose(loose))] : []),
  ]);
};

const shadeSaid: Said = ({ shade: { faces, glass, hasTree } }, { shade }) => {
  // A level table looks no way: a steep one shows best how the scene is turned.
  const steep = glass.reduce<(typeof glass)[number] | null>(
    (most, face) => (most === null || face.tiltDeg > most.tiltDeg + 1 ? face : most),
    null,
  );
  const near = [
    ...new Set(glass.filter(({ overRoofM }) => overRoofM < NEAR_M).map((face) => face.table)),
  ];
  return section(shade.title, [
    // What a person ticks there.
    list(shade.steps([...new Set(faces.map(({ material }) => material))].sort()), 'ol'),
    ...(steep === null || steep.tiltDeg < 1
      ? []
      : [said(shade.turned(steep.table, steep.facingDeg))]),
    ...(near.length === 0 ? [] : [said(shade.near(near.length, numbersSaid(near)))]),
    ...(hasTree ? [said(shade.tree)] : []),
  ]);
};

const outSaid: Said = ({ shade: { leaves }, has }, { out }) =>
  section(out.title, [
    list(
      [
        out.drawn,
        out.steel,
        ...saidOf(leaves.seeThrough, out.seeThrough),
        ...saidOf(leaves.noShadow, out.noShadow),
        ...(has.wiring ? [out.cables] : []),
        ...(has.battery ? [out.battery] : []),
        ...(has.optimisers ? [out.optimisers] : []),
      ],
      'ul',
    ),
  ]);

export function programSteps(about: StepsAbout, words: PvsystWords): string {
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escaped(words.title)}</title><style>${LOOKS}</style></head><body>`,
    `<header><h1>${escaped(words.title)}</h1>${said(about.design)}</header>`,
    ...[filesSaid, partsSaid, siteSaid, systemSaid, shadeSaid, outSaid].map((part) =>
      part(about, words),
    ),
    `<footer>${said(words.made)}</footer>`,
    '</body></html>',
    '',
  ].join('\n');
}
