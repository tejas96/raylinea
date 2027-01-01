'use client';
import type { SteelFeetView } from '@raylinea/data/react';
import { STEEL_STUB_MM } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { StudioSteelAskNumber } from './StudioSteelAskNumber';
import type { Marks } from './StudioSteelLengthBox';
import type { SheetStudio } from './StudioSteelSheetFrame';

/** A side of the stub moves by this many mm on its slider. */
const STUB_STEP_MM = 5;

/** The column stub a cap is cast on: its two sides, each one change; not said, the start stands. */
function Stub({
  stub,
  studio,
  words,
  ask,
}: {
  stub: NonNullable<SteelFeetView['stub']>;
  studio: SheetStudio;
  words: StudioCanvasWords['steel']['rows']['feet'];
  ask: Pick<StudioCanvasWords, 'typeIt' | 'slideIt'> & { readonly marks: Marks };
}) {
  const format = useFormat();
  const { moves } = studio.steel.hand;
  const editable = studio.editing.kind === 'editor';
  const mm = (value: number) => format.withUnit(value, 'mm');
  const [long = null, wide = null] = stub.sides;
  const sides = [
    { side: 'long', name: words.stubLong, value: long },
    { side: 'wide', name: words.stubWide, value: wide },
  ] as const;
  return (
    <>
      <p className="hg-steel-hand-line">{words.cap}</p>
      {sides.map((one) => (
        <StudioSteelAskNumber
          key={one.side}
          name={one.name}
          value={one.value ?? stub.startMm}
          min={STEEL_STUB_MM.min}
          max={STEEL_STUB_MM.max}
          step={STUB_STEP_MM}
          unit="mm"
          digits={0}
          mark={stub.startMm}
          shownAs={mm}
          disabled={!editable}
          typeIt={ask.typeIt(one.name)}
          slideIt={ask.slideIt(one.name)}
          marks={ask.marks}
          onSet={(value) => moves.stub(one.side, value)}
        />
      ))}
      {long === null || wide === null ? (
        <span className="hg-steel-number-range">{words.notSaid(mm(stub.startMm))}</span>
      ) : null}
    </>
  );
}

/**
 * A foot that is not the slab's to choose: a cap on a column stub with the stub's sides, a garden's
 * raised block, else the roof's own.
 */
export function OwnFoot({
  feet,
  studio,
  words,
}: {
  feet: SteelFeetView;
  studio: SheetStudio;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const own = words.steel.rows.feet;
  if (feet.stub !== null) {
    const ask = { ...words, marks: words.steel.marks };
    return <Stub stub={feet.stub} studio={studio} words={own} ask={ask} />;
  }
  if (feet.aboveSoilMm === null) return <p className="hg-steel-hand-line">{own.other}</p>;
  return (
    <p className="hg-steel-hand-line">{own.raised(format.withUnit(feet.aboveSoilMm, 'mm'))}</p>
  );
}
