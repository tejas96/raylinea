import type { StudioDocument } from './document';
import type { Fact } from './drawing-tables';
import type { CoverWords, DrawingWords } from './drawing-words';
import { panelsIn } from './panel-rows';
import { kwOfPanels } from './panel-size';
import type { FactTold } from './weather-shown';
import { isSmall, linesOf, unitsOf } from './wiring-lines';
import type { WiredAsk } from './wiring-parts';

/** What a plant is made of, as the cover and the customer's page list it. */

/** What a row says of a thing told, or that nobody knows it, or that it is not read. */
export const toldOr = <Value>(
  told: FactTold<Value>,
  { unknown, none }: Pick<DrawingWords, 'unknown' | 'none'>,
  say: (value: Value) => string,
): string => {
  if (told === null) return unknown;
  return told === 'unread' ? none : say(told as Value);
};

/** Past this many kinds of one thing, the rest stand in one row. */
const KINDS_MAX = 4;

interface Kind {
  readonly name: string;
  many: number;
}

/** So many of each kind, the most first. */
export function kindsRows(
  name: string,
  given: readonly { readonly name: string; readonly many: number }[],
  { of, more }: CoverWords,
): readonly Fact[] {
  const kinds: Kind[] = [];
  for (const { name: called, many } of given) {
    const same = kinds.find((kind) => kind.name === called);
    if (same === undefined) kinds.push({ name: called, many });
    else same.many += many;
  }
  const sorted = kinds.filter(({ many }) => many > 0).sort((a, b) => b.many - a.many);
  const shown = sorted.length > KINDS_MAX ? sorted.slice(0, KINDS_MAX - 1) : sorted;
  const rest = sorted.slice(shown.length);
  return [
    ...shown.map((kind, i): Fact => [i === 0 ? name : '', of(kind.many, kind.name)]),
    ...(rest.length === 0
      ? []
      : [
          [
            '',
            more(
              rest.length,
              rest.reduce((sum, { many }) => sum + many, 0),
            ),
          ] as const,
        ]),
  ];
}

/** The inverters of a wiring, small ones too, each with what it gives. */
export function invertersOf({ wiring }: WiredAsk) {
  const model = (id: string) => wiring.models.find((one) => one.id === id);
  const given = [
    ...wiring.boxes.map((box) => ({ own: model(box.model), units: () => 1 })),
    ...linesOf(wiring).map(({ string, to }) => {
      const own = model(to.line);
      const units = () =>
        own !== undefined && isSmall(own.spec) ? unitsOf(own.spec, string.runs) : 0;
      return { own, units };
    }),
  ];
  return given.flatMap(({ own, units }) => {
    if (own === undefined) return [];
    const { spec, brand, model: named } = own;
    const each = isSmall(spec) ? (spec.ratedAcW ?? null) : (spec.acKw ?? null);
    const kw = each === null ? null : isSmall(spec) ? kwOfPanels(1, each) : each;
    return [{ name: `${brand} ${named}`, many: units(), kw }];
  });
}

/** The panels of each row by the name of their kind. */
export const panelsNamed = (
  { panels }: Pick<StudioDocument, 'panels'>,
  { panel }: Pick<CoverWords, 'panel'>,
) =>
  (panels?.rows ?? []).flatMap((row) => {
    const kind = panels?.kinds.find(({ id }) => id === row.kind);
    if (kind === undefined) return [];
    const { brand, model, spec } = kind;
    return [{ name: panel(`${brand} ${model}`, spec.watt), many: panelsIn(row) }];
  });

export const batteriesNamed = (wired: WiredAsk | null) =>
  (wired?.wiring.batteries ?? []).map(({ brand, model, count: many }) => ({
    ...{ name: `${brand} ${model}`, many },
  }));

/** The panels' power, as a sheet says it; the datasheet of one kind may not say its own. */
export function powerSaid(
  { panels }: Pick<StudioDocument, 'panels'>,
  { kwp, noPower }: Pick<DrawingWords, 'kwp' | 'noPower'>,
): string {
  let kw = 0;
  for (const row of panels?.rows ?? []) {
    const watt = panels?.kinds.find(({ id }) => id === row.kind)?.spec.watt;
    if (watt == null) return noPower;
    kw += kwOfPanels(panelsIn(row), watt);
  }
  return kwp(kw);
}
