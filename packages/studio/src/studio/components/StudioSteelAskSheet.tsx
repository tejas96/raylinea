'use client';
import type { SteelAskView } from '@raylinea/data/react';
import { FLOOR_PURLINS } from '@raylinea/domain';
import { SegmentedControl, ShellGlyph } from '@raylinea/ui';
import { StudioSteelAskNumber } from './StudioSteelAskNumber';
import { type AskFacts, namedOf, person } from './StudioSteelAskParts';
import { SteelTapButton } from './StudioSteelTaps';

/**
 * A roof's own numbers where no slab carries the steel: a sheet's
 * purlins and ribs, a seam roof's seams, a tiled roof's rafters. Its card asks them first, and the
 * floor keeps them, so each reads only what was said of the roof and where each number starts.
 */
type RoofOwnFacts = Omit<AskFacts, 'ask'> & {
  readonly ask: Pick<SteelAskView, 'floor' | 'starts'>;
};

/** A tiled roof's rafters: how far apart. */
export function Rafters({ ask, moves, words, units }: RoofOwnFacts) {
  const said = words.steel.roofs.sheets;
  return (
    <StudioSteelAskNumber
      {...namedOf(words)(said.rafters)}
      value={ask.floor?.rafters?.every.metres ?? ask.starts.raftersM}
      min={0.3}
      max={1.2}
      step={0.05}
      unit="m"
      length={units}
      digits={2}
      mark={ask.starts.raftersM}
      onSet={(metres) => moves.answer({ rafters: { every: { metres, ...person }, from: 0 } })}
    />
  );
}

/** A sheet roof's purlins (`R02`): how far apart, what they are and how thick. */
export function Purlins({ ask, moves, words, units }: RoofOwnFacts) {
  const said = words.steel.roofs.sheets;
  const named = namedOf(words);
  const lowBars = ask.floor?.lowBars?.every.metres ?? ask.starts.purlinsM;
  const kind = ask.floor?.purlin?.kind ?? null;
  return (
    <>
      <p className="hg-steel-ask-info">
        <ShellGlyph name="info" size="sm" tone="current" />
        {said.purlinWhat}
      </p>
      <StudioSteelAskNumber
        {...named(said.purlinsApart)}
        value={lowBars}
        min={0.5}
        max={2.5}
        step={0.05}
        unit="m"
        length={units}
        digits={2}
        mark={ask.starts.purlinsM}
        onSet={(metres) =>
          moves.answer({
            lowBars: { every: { metres, ...person }, from: ask.floor?.lowBars?.from ?? 0 },
          })
        }
      />
      <SteelTapButton
        tap="screws"
        said={words.steel.taps.tapped((ask.floor?.lowBars?.from ?? 0) > 0)}
        moves={moves}
        words={words}
      />
      <SegmentedControl
        label={said.purlinKind}
        value={kind ?? ''}
        options={FLOOR_PURLINS.map((value) => ({ value, label: said.purlin(value) }))}
        onChange={(value) => {
          const picked = FLOOR_PURLINS.find((each) => each === value);
          const mm = ask.floor?.purlin?.mm;
          if (picked !== undefined) moves.answer({ purlin: { kind: picked, ...(mm && { mm }) } });
        }}
      />
      <StudioSteelAskNumber
        {...named(said.purlinMm)}
        value={ask.floor?.purlin?.mm?.value ?? 2}
        min={1}
        max={8}
        step={0.1}
        unit="mm"
        digits={1}
        onSet={(value) =>
          moves.answer({ purlin: { kind: kind ?? 'cold', mm: { value, ...person } } })
        }
      />
    </>
  );
}

/** A sheet's ribs (`R15`): apart, wide at the top, the sheet's thickness; a seam's spacing alone. */
export function Ribs({ ask, moves, words, seams, units }: RoofOwnFacts & { seams: boolean }) {
  const said = words.steel.roofs.sheets;
  const named = namedOf(words);
  const { starts, floor } = ask;
  return (
    <>
      <StudioSteelAskNumber
        {...named(seams ? said.seams : said.ribs)}
        value={floor?.ribM?.metres ?? starts.ribM}
        min={0.1}
        max={1}
        step={0.01}
        unit="m"
        length={units}
        digits={2}
        onSet={(metres) => moves.answer({ ribM: { metres, ...person } })}
      />
      <SteelTapButton
        tap={floor?.ribM === undefined ? 'ribs' : 'rib'}
        said={words.steel.taps.tapped(floor?.ribAt !== undefined)}
        moves={moves}
        words={words}
      />
      {seams ? null : (
        <>
          <StudioSteelAskNumber
            {...named(said.ribWide)}
            value={floor?.ribWideMm?.value ?? starts.ribWideMm}
            min={10}
            max={150}
            step={1}
            unit="mm"
            digits={0}
            ticks={[{ value: starts.ribMostMm, label: said.ribMost }]}
            onSet={(value) => moves.answer({ ribWideMm: { value, ...person } })}
          />
          <StudioSteelAskNumber
            {...named(said.sheetMm)}
            value={floor?.sheetMm?.value ?? starts.sheetMm}
            min={0.2}
            max={3}
            step={0.05}
            unit="mm"
            digits={2}
            ticks={[{ value: starts.sheetLeastMm }]}
            onSet={(value) => moves.answer({ sheetMm: { value, ...person } })}
          />
          <SteelTapButton
            tap="lap"
            said={floor?.lapAt === undefined ? said.laps : words.steel.taps.tapped(true)}
            moves={moves}
            words={words}
          />
        </>
      )}
    </>
  );
}
