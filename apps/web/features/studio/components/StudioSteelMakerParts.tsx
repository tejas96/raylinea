'use client';
import {
  MAKER_PART_PER,
  type MakerPart,
  type MakerPartPer,
  STEEL_MAKER_PARTS_MAX,
  STEEL_NAME_MAX,
} from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { numberFieldWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, Chip, IconButton, Input, NumberField, Select, ShellGlyph } from '@raylinea/ui';
import type { Dispatch, SetStateAction } from 'react';
import { typedRefused } from '../hooks/use-done-keeps';

/** The parts of *Add a maker*: its numbers, and the rows of the maker's table. */

type Said = StudioCanvasWords['steel']['roofs']['sheets']['maker'];

export interface Numbers {
  readonly mostDeg: number;
  readonly kgM2: number;
  readonly anchorGapMm: number;
  readonly leastDeg: number;
  readonly edgeMm: number;
  readonly joinMm: number;
  readonly lowMm: number;
  readonly long: readonly [number, number];
  readonly short: readonly [number, number];
}

/** A panel's long and short sides an in-roof kit starts at taking, in mm (ours, confirm). */
const LONG_LEAST_MM = 1600;
const LONG_MOST_MM = 2400;
const SHORT_LEAST_MM = 990;
const SHORT_MOST_MM = 1140;

/** What a new maker's numbers start at: a person types each from the sheet (ours, confirm). */
export const makerStart: Numbers = {
  mostDeg: 10,
  kgM2: 2,
  anchorGapMm: 300,
  leastDeg: 15,
  edgeMm: 150,
  joinMm: 20,
  lowMm: 30,
  long: [LONG_LEAST_MM, LONG_MOST_MM],
  short: [SHORT_LEAST_MM, SHORT_MOST_MM],
};

export interface PartRow {
  readonly key: number;
  readonly name: string;
  readonly per: MakerPartPer;
  readonly n: number;
  readonly anchor: boolean;
}

/** One number of the maker's sheet. */
export function Field({
  label,
  value,
  min,
  max,
  onSet,
}: {
  label: Said['name'];
  value: number;
  min: number;
  max: number;
  onSet: (value: number) => void;
}) {
  const t = useTranslate();
  return (
    <NumberField
      label={label}
      value={value}
      min={min}
      max={max}
      step={1}
      density="functional"
      outOfRange="refuse"
      onRefused={typedRefused}
      words={numberFieldWords(t)}
      onCommit={onSet}
    />
  );
}

/** The parts a maker's sheet counts, as typed: each its name, what it counts by and how many. */
export function partsOf(rows: readonly PartRow[]): MakerPart[] {
  return rows
    .filter((row) => row.name.trim() !== '' && row.n > 0)
    .map(({ name, per, n, anchor }) => ({ name: name.trim(), per, n, ...(anchor && { anchor }) }));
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
            min={0.01}
            max={999}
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
              { key: (now.at(-1)?.key ?? 0) + 1, name: '', per: 'panel', n: 1, anchor: false },
            ])
          }
        >
          {said.addPart}
        </Button>
      ) : null}
    </>
  );
}
