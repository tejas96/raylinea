import { filledCells } from './panel-rows';
import { endsOnBox, type StringOnBox, type WiredString } from './wiring';
import type { BoxId } from './wiring-ids';
import { mostOnBox } from './wiring-lengths';
import { inputCut, inputGain } from './wiring-recut';
import { type PanelAt, panelKey } from './wiring-runs';
import { spotsApart } from './wiring-site';
import {
  boxOf,
  cutByUs,
  inputFitOf,
  inputKey,
  panelsOn,
  stringMoved,
  stringSet,
  stringsAt,
  stringsIn,
  type WiringWork,
} from './wiring-work';

/**
 * A new panel finds its string (`T-M05-006`): in a row whose panels the app strung, a panel put in joins
 * the nearest string with room, its own row's first; else it starts one on a free input, or beside the
 * strings of an input that takes one more, while the inverter stays under its band's top; else it stays on
 * no string, and the step says so. It never joins a string a person made.
 */

const W_PER_KW = 1000;

/** The kW of the panels on a box now. */
function kwOn(work: WiringWork, box: BoxId): number {
  let watt = 0;
  for (const string of work.strings.values()) {
    if (!endsOnBox(string.to) || string.to.box !== box) continue;
    for (const panel of panelsOn(work, string)) watt += work.site.kind(panel)?.spec.watt ?? 0;
  }
  return watt / W_PER_KW;
}

/** Whether a box takes `count` more panels like this one: under its datasheet's limit, and the band's too. */
export function takes(
  work: WiringWork,
  box: BoxId,
  like: PanelAt,
  count: number,
  band: boolean,
): boolean {
  const spec = boxOf(work, box)?.spec;
  if (spec === undefined) return false;
  const { sheetKw, bandKw } = mostOnBox(spec, work.rules);
  const most = band ? Math.min(sheetKw, bandKw) : sheetKw;
  if (most === Number.POSITIVE_INFINITY) return true;
  const more = (count * (work.site.kind(like)?.spec.watt ?? 0)) / W_PER_KW;
  return kwOn(work, box) + more <= most;
}

/** The inputs of those of some strings that the app made and that panels like this one may share, the nearest first. */
function inputsNear(
  work: WiringWork,
  like: PanelAt,
  strings: Iterable<WiredString>,
): readonly StringOnBox[] {
  const near: { readonly to: StringOnBox; readonly farM: number }[] = [];
  for (const string of strings) {
    const panels = panelsOn(work, string);
    const [first, last] = [panels[0], panels.at(-1)];
    if (first === undefined || last === undefined || !endsOnBox(string.to)) continue;
    if (!work.site.alike(first, like) || !cutByUs(work, string)) continue;
    near.push({
      to: string.to,
      farM: Math.min(spotsApart(work.site, first, like), spotsApart(work.site, last, like)),
    });
  }
  near.sort((a, b) => a.farM - b.farM);
  return [...new Map(near.map(({ to }) => [inputKey(to), to])).values()];
}

/** An input that takes some of the panels, and the most strings it may have for it. */
interface Home {
  readonly to: StringOnBox;
  readonly most?: number;
}

/** Where the panels go next: a string with room, a free input, or a place beside a string; else nowhere. */
function homeOf(work: WiringWork, panels: readonly PanelAt[]): Home | null {
  const [like] = panels;
  if (like === undefined) return null;
  const own = inputsNear(work, like, stringsIn(work, like.row));
  const works = (home: Home, band: boolean): boolean => {
    const gain = inputGain(work, home.to, { panels, ...home });
    return gain > 0 && takes(work, home.to.box, like, gain, band);
  };
  const mine = own.find((to) => works({ to }, false));
  if (mine !== undefined) return { to: mine };
  // Its own row's first; every other string of the site is asked only where none of those has room.
  const all = [...own, ...inputsNear(work, like, work.strings.values())];
  const near = [...new Map(all.map((to) => [inputKey(to), to])).values()];
  const joined = near.slice(own.length).find((to) => works({ to }, false));
  if (joined !== undefined) return { to: joined };
  const free = [...new Set(near.map(({ box }) => box))].flatMap((box): readonly Home[] =>
    freeInputsOf(work, box).map((to) => ({ to, most: 1 })),
  );
  const beside = near.map(
    (to): Home => ({
      to,
      most: inputFitOf(work, to, like)?.room ?? 0,
    }),
  );
  return [...free, ...beside].find((home) => works(home, true)) ?? null;
}

/** The inputs of a box with no string on them. */
export function freeInputsOf(work: WiringWork, box: BoxId): readonly StringOnBox[] {
  return (boxOf(work, box)?.inputs ?? [])
    .map((_, input) => ({ box, input }))
    .filter((to) => stringsAt(work, to).length === 0);
}

/** Panels that may share a string, each put where it goes; how many found none, and stay on no string. */
export function panelsJoined(work: WiringWork, panels: readonly PanelAt[]): number {
  let left = panels;
  for (let home = homeOf(work, left); home !== null; home = homeOf(work, left)) {
    const over = inputCut(work, home.to, { panels: left, ...home });
    if (over === null || over.length >= left.length) break;
    left = over;
  }
  return left.length;
}

/**
 * The strings of an input whose panels are now of two models: the model with the most panels stays, and
 * the app's strings of another go to a free input of the same box; with none free they are taken apart.
 * The inputs that got one come back.
 */
export function modelsParted(work: WiringWork, to: StringOnBox): readonly StringOnBox[] {
  const byModel = new Map<string, WiredString[]>();
  for (const string of stringsAt(work, to)) {
    const [first] = panelsOn(work, string);
    const model = (first === undefined ? undefined : work.site.kind(first)?.id) ?? '';
    byModel.set(model, [...(byModel.get(model) ?? []), string]);
  }
  const count = (strings: readonly WiredString[]) =>
    strings.reduce((sum, string) => sum + panelsOn(work, string).length, 0);
  const [, ...others] = [...byModel.values()].sort((a, b) => count(b) - count(a));
  const got: StringOnBox[] = [];
  for (const string of others.flat()) {
    if (!cutByUs(work, string)) continue;
    const [free] = freeInputsOf(work, to.box);
    if (free === undefined) {
      stringSet(work, string, []);
      continue;
    }
    stringMoved(work, string, free);
    got.push(free);
  }
  return got;
}

/**
 * The panels left over in the rows of an input's strings, that may share a string with them. A row where a
 * person made a string keeps what they left free.
 */
function overOn(
  work: WiringWork,
  to: StringOnBox,
  leftOut: ReadonlySet<string>,
): readonly PanelAt[] {
  const strings = stringsAt(work, to);
  const [like] = strings.flatMap((string) => panelsOn(work, string).slice(0, 1));
  if (like === undefined) return [];
  const rows = new Set(strings.flatMap(({ runs }) => runs.map(({ row }) => row)));
  return [...rows].flatMap((id) => {
    const row = work.site.row(id);
    if (row === undefined) return [];
    if (!stringsIn(work, id).every((string) => cutByUs(work, string))) return [];
    const here = filledCells(row)
      .map((cell): PanelAt => ({ row: id, cell }))
      .filter((panel) => work.site.alike(like, panel));
    return freePanelsOf(work, here, leftOut);
  });
}

/** An input that lost a panel, cut again; the panels left over beside it join while its inverter takes them. */
export function inputMended(work: WiringWork, to: StringOnBox, leftOut: ReadonlySet<string>): void {
  const panels = overOn(work, to, leftOut);
  const [like] = panels;
  const more = { panels };
  const fits = like !== undefined && takes(work, to.box, like, inputGain(work, to, more), true);
  inputCut(work, to, fits ? more : undefined);
}

/**
 * Some panels of one row that look for a string, and with them the panels left over on the inputs of that
 * row: a panel taken out left one over in the next row, and once it is back both fit.
 */
export function withOverBeside(
  work: WiringWork,
  panels: readonly PanelAt[],
  leftOut: ReadonlySet<string>,
): readonly PanelAt[] {
  const [like] = panels;
  if (like === undefined) return panels;
  const inputs = new Map(
    stringsIn(work, like.row).flatMap(({ to }) =>
      endsOnBox(to) ? [[inputKey(to), to] as const] : [],
    ),
  );
  const over = [...inputs.values()]
    .flatMap((to) => overOn(work, to, leftOut))
    .filter((panel) => work.site.alike(like, panel));
  return [...new Map([...panels, ...over].map((panel) => [panelKey(panel), panel])).values()];
}

/** The panels of some rows that are on no string, and that nobody chose to leave out. */
export function freePanelsOf(
  work: WiringWork,
  panels: readonly PanelAt[],
  leftOut: ReadonlySet<string>,
): readonly PanelAt[] {
  const strung = new Set<string>();
  for (const row of new Set(panels.map((panel) => panel.row))) {
    for (const string of stringsIn(work, row)) {
      for (const panel of panelsOn(work, string)) strung.add(panelKey(panel));
    }
  }
  return panels.filter((panel) => {
    const key = panelKey(panel);
    return !strung.has(key) && !leftOut.has(key);
  });
}
