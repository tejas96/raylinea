'use client';
import type { SteelRoofMoves } from '@raylinea/data/react';
import {
  MAKER_PART_PER,
  type MakerPart,
  type MakerPartPer,
  STEEL_ANCHOR_GAP_MM,
  STEEL_CABLE_MOST_DEG,
  STEEL_IN_ROOF_EDGE_MM,
  STEEL_IN_ROOF_JOIN_MM,
  STEEL_IN_ROOF_LEAST_DEG,
  STEEL_IN_ROOF_LOW_MM,
  STEEL_IN_ROOF_PANEL_MM,
  STEEL_KG_M2,
  STEEL_MAKER_PART_COUNT,
  STEEL_MAKER_PARTS_MAX,
  STEEL_NAME_MAX,
  type SteelMakerFrame,
} from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { numberFieldWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, Chip, IconButton, Input, NumberField, Select, ShellGlyph } from '@raylinea/ui';
import type { Dispatch, SetStateAction } from 'react';
import { typedRefused } from '../hooks/use-done-keeps';

/** The parts of *Add a maker*: its numbers, and the rows of the maker's table. */

type Said = StudioCanvasWords['steel']['roofs']['sheets']['maker'];

/** A number of the maker's sheet: a cable frame's, or an in-roof kit's, a panel's sides as their least and most. */
type MakerNumber =
  | 'mostDeg'
  | 'kgM2'
  | 'anchorGapMm'
  | 'leastDeg'
  | 'edgeMm'
  | 'joinMm'
  | 'lowMm'
  | 'longLeastMm'
  | 'longMostMm'
  | 'shortLeastMm'
  | 'shortMostMm';

/** The numbers typed so far. Each box starts empty: a number no maker gave is never kept as the maker's. */
export type Numbers = Readonly<Partial<Record<MakerNumber, number>>>;

/** A box of the sheet: its number, and the least and the most it takes. */
interface NumberBox {
  readonly key: MakerNumber;
  readonly min: number;
  readonly max: number;
}

/** The boxes of each maker's sheet, a line of them at a time. */
const BOXES: Readonly<Record<SteelMakerFrame, readonly (readonly NumberBox[])[]>> = {
  cable: [
    [
      { key: 'mostDeg', ...STEEL_CABLE_MOST_DEG },
      { key: 'kgM2', ...STEEL_KG_M2 },
      { key: 'anchorGapMm', ...STEEL_ANCHOR_GAP_MM },
    ],
  ],
  in_roof: [
    [
      { key: 'leastDeg', ...STEEL_IN_ROOF_LEAST_DEG },
      { key: 'edgeMm', ...STEEL_IN_ROOF_EDGE_MM },
      { key: 'joinMm', ...STEEL_IN_ROOF_JOIN_MM },
      { key: 'lowMm', ...STEEL_IN_ROOF_LOW_MM },
    ],
    [
      { key: 'longLeastMm', ...STEEL_IN_ROOF_PANEL_MM },
      { key: 'longMostMm', ...STEEL_IN_ROOF_PANEL_MM },
      { key: 'shortLeastMm', ...STEEL_IN_ROOF_PANEL_MM },
      { key: 'shortMostMm', ...STEEL_IN_ROOF_PANEL_MM },
    ],
  ],
};

export interface PartRow {
  readonly key: number;
  readonly name: string;
  readonly per: MakerPartPer;
  /** How many, once typed. */
  readonly n: number | null;
  readonly anchor: boolean;
}

/** A row nobody has typed in: it counts for nothing, and holds nothing back. */
const isEmpty = ({ name, n }: PartRow) => name.trim() === '' && n === null;

/**
 * The parts a maker's sheet counts, as typed: each its name, what it counts by and how many; `null`
 * while there is none, or while one has its name or its count alone.
 */
function partsOf(rows: readonly PartRow[]): MakerPart[] | null {
  const parts: MakerPart[] = [];
  for (const row of rows.filter((each) => !isEmpty(each))) {
    const name = row.name.trim();
    if (name === '' || row.n === null) return null;
    parts.push({ name, per: row.per, n: row.n, ...(row.anchor && { anchor: true }) });
  }
  return parts.length === 0 ? null : parts;
}

type MakerTyped = Parameters<SteelRoofMoves['addMaker']>[0];

/** The maker's table as typed; `null` until its name, each number and a part are in. */
export function typedOf(
  ready: SteelMakerFrame,
  name: string,
  numbers: Numbers,
  rows: readonly PartRow[],
): MakerTyped | null {
  const maker = name.trim();
  const parts = partsOf(rows);
  if (maker === '' || parts === null) return null;
  const typed = (value: number) => ({ value, setBy: 'person' }) as const;
  if (ready === 'cable') {
    const { mostDeg, kgM2, anchorGapMm } = numbers;
    if (mostDeg === undefined || kgM2 === undefined || anchorGapMm === undefined) return null;
    const cable = {
      mostDeg: typed(mostDeg),
      kgM2: typed(kgM2),
      anchorGapMm: typed(anchorGapMm),
    };
    return { ready, cable: { maker, ...cable, parts } };
  }
  const { leastDeg, edgeMm, joinMm, lowMm } = numbers;
  const long = rangeOf(numbers.longLeastMm, numbers.longMostMm);
  const short = rangeOf(numbers.shortLeastMm, numbers.shortMostMm);
  if (leastDeg === undefined || edgeMm === undefined || joinMm === undefined) return null;
  if (lowMm === undefined || long === null || short === null) return null;
  const inRoof = {
    leastDeg: typed(leastDeg),
    edgeMm: typed(edgeMm),
    joinMm: typed(joinMm),
    panelMm: { long, short },
    lowMm: typed(lowMm),
  };
  return { ready, inRoof: { maker, ...inRoof, parts } };
}

/** A side's least and most, whichever way round they were typed; `null` until both are. */
const rangeOf = (one: number | undefined, other: number | undefined) =>
  one === undefined || other === undefined
    ? null
    : ([Math.min(one, other), Math.max(one, other)] as const);

/** One number of the maker's sheet: empty until it is typed, and again once it is emptied. */
function Field({
  label,
  value,
  min,
  max,
  onSet,
}: {
  label: Said['name'];
  value: number | null;
  min: number;
  max: number;
  onSet: (value: number | null) => void;
}) {
  const t = useTranslate();
  return (
    <NumberField
      label={label}
      value={value ?? undefined}
      min={min}
      max={max}
      step={1}
      density="functional"
      outOfRange="refuse"
      onRefused={typedRefused}
      words={numberFieldWords(t)}
      // *Keep this maker* waits for the last box too, which a tap on it does not leave.
      commits="as-typed"
      onCommit={onSet}
      onClear={() => onSet(null)}
    />
  );
}

/** The boxes of a maker's sheet. */
export function MakerNumbers({
  ready,
  numbers,
  setNumbers,
  words,
}: {
  ready: SteelMakerFrame;
  numbers: Numbers;
  setNumbers: Dispatch<SetStateAction<Numbers>>;
  words: StudioCanvasWords;
}) {
  const said = words.steel.roofs.sheets.maker;
  return BOXES[ready].map((line) => (
    <div key={line[0]?.key} className="hg-steel-ask-pair">
      {line.map(({ key, min, max }) => (
        <Field
          key={key}
          label={said.number[key]}
          value={numbers[key] ?? null}
          {...{ min, max }}
          onSet={(value) => setNumbers((now) => ({ ...now, [key]: value ?? undefined }))}
        />
      ))}
    </div>
  ));
}

/** The rows of the maker's table: each part's name, what it counts by, how many, and the anchor part. */
export function MakerParts({
  rows,
  setRows,
  words,
}: {
  rows: readonly PartRow[];
  setRows: Dispatch<SetStateAction<readonly PartRow[]>>;
  words: StudioCanvasWords;
}) {
  const sheets = words.steel.roofs.sheets;
  const said = sheets.maker;
  const change = (key: number, row: Partial<PartRow>) =>
    setRows((now) => now.map((each) => (each.key === key ? { ...each, ...row } : each)));
  return (
    <>
      <h3 className="hg-steel-more-head">{said.parts}</h3>
      {rows.map((row) => (
        <div key={row.key} className="hg-steel-maker-part">
          <Input
            label={said.part}
            value={row.name}
            maxLength={STEEL_NAME_MAX}
            onChange={(value) => change(row.key, { name: value })}
          />
          <Select
            label={said.per}
            placeholder={said.per}
            closeLabel={words.closeCard}
            value={row.per}
            options={MAKER_PART_PER.map((per) => ({ value: per, label: sheets.per(per) }))}
            onChange={(value) => {
              const per = MAKER_PART_PER.find((each) => each === value);
              if (per !== undefined) change(row.key, { per });
            }}
          />
          <Field
            label={said.n}
            value={row.n}
            {...STEEL_MAKER_PART_COUNT}
            onSet={(n) => change(row.key, { n })}
          />
          <Chip
            active={row.anchor}
            onClick={() =>
              setRows((now) =>
                now.map((each) => ({ ...each, anchor: each.key === row.key && !row.anchor })),
              )
            }
          >
            {said.anchorPart}
          </Chip>
          <IconButton
            label={said.dropPart(row.name)}
            variant="ghost"
            onClick={() => setRows((now) => now.filter((each) => each.key !== row.key))}
          >
            <ShellGlyph name="close" size="sm" />
          </IconButton>
        </div>
      ))}
      {rows.length < STEEL_MAKER_PARTS_MAX ? (
        <Button
          variant="ghost"
          size="md"
          onClick={() =>
            setRows((now) => [
              ...now,
              { key: (now.at(-1)?.key ?? 0) + 1, name: '', per: 'panel', n: null, anchor: false },
            ])
          }
        >
          {said.addPart}
        </Button>
      ) : null}
    </>
  );
}
