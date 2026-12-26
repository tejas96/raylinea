'use client';
import type { SteelPergolaView, SteelRibsView, SteelRoofMoves } from '@raylinea/data/react';
import { type MeasurementSystem, PERGOLA_RAINS, STEEL_PERGOLA_SPAN_M } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, SegmentedControl, ShellGlyph, useFormat } from '@raylinea/ui';
import type { ReactNode, Ref } from 'react';
import { StudioDone } from './StudioDone';
import { StudioSteelAskNumber } from './StudioSteelAskNumber';
import { SteelTapButton } from './StudioSteelTaps';

interface SheetFacts {
  readonly moves: SteelRoofMoves;
  readonly words: StudioCanvasWords;
  readonly canUndo: boolean;
  readonly onUndo: () => void;
  readonly onDone: () => void;
  readonly footRef: Ref<HTMLElement> | null;
}

/** A sheet that changes the steel: its title, its body, and *Undo* with its own act at the foot. */
function Sheet({
  part,
  title,
  line,
  children,
  act,
  onClose,
  facts,
}: {
  part: string;
  title: string;
  line?: string;
  children: ReactNode;
  act: ReactNode;
  /** Given where the foot's acts change the steel, with no *Done* among them. */
  onClose?: () => void;
  facts: SheetFacts;
}) {
  return (
    <section
      ref={facts.footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet"
      data-part={part}
      aria-label={title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{title}</span>
            {line === undefined ? null : <span className="hg-panels-line">{line}</span>}
          </span>
          {onClose === undefined ? null : (
            <IconButton label={facts.words.closeCard} variant="ghost" onClick={onClose}>
              <ShellGlyph name="close" size="md" />
            </IconButton>
          )}
        </div>
        <div className="hg-steel-ask-body">{children}</div>
        <div className="hg-panels-foot hg-steel-ask-foot">
          <Button
            variant="ghost"
            size="md"
            disabled={!facts.canUndo}
            onClick={facts.onUndo}
            icon={<ShellGlyph name="undo" size="md" tone="current" />}
          >
            {facts.words.undo}
          </Button>
          <span className="hg-panels-acts">{act}</span>
        </div>
      </div>
    </section>
  );
}

/**
 * A pergola: its posts apart at most, how rain goes, and its head room under the
 * lowest steel against what is asked, with *Raise* where it falls short. Its beams are an engineer's.
 * Every length is in the design's units, shown and typed alike, as every other length of the steel.
 */
export function StudioSteelPergola({
  pergola,
  units,
  ...facts
}: SheetFacts & { pergola: SteelPergolaView; units: MeasurementSystem }) {
  const format = useFormat();
  const said = facts.words.steel.roofs.sheets;
  const own = said.pergola;
  const metres = (m: number) => format.steelLength(m, units);
  return (
    <Sheet
      part="steel-pergola"
      title={own.title}
      facts={facts}
      act={<StudioDone label={facts.words.steel.done} onDone={facts.onDone} />}
    >
      <StudioSteelAskNumber
        name={own.span}
        typeIt={facts.words.typeIt(own.span)}
        slideIt={facts.words.slideIt(own.span)}
        marks={facts.words.steel.marks}
        value={pergola.spanM}
        min={STEEL_PERGOLA_SPAN_M.min}
        max={STEEL_PERGOLA_SPAN_M.max}
        step={0.1}
        unit="m"
        length={units}
        digits={2}
        onSet={(spanM) => facts.moves.pergolaSaid({ spanM })}
      />
      <SegmentedControl
        label={own.rain}
        value={pergola.rain}
        options={PERGOLA_RAINS.map((value) => ({ value, label: said.rain(value) }))}
        onChange={(value) => {
          const rain = PERGOLA_RAINS.find((each) => each === value);
          if (rain !== undefined) facts.moves.pergolaSaid({ rain });
        }}
      />
      {pergola.headM === null ? null : (
        <div className="hg-steel-ask-row">
          <ShellGlyph name="resize" size="md" tone="current" />
          <span className="hg-steel-more-said">
            <b>{own.head(metres(pergola.headM))}</b>
            <span>{own.asked(metres(pergola.askedM))}</span>
          </span>
          {pergola.raiseM === null ? null : (
            <Button variant="ghost" size="md" onClick={facts.moves.raise}>
              {own.raise(metres(pergola.raiseM))}
            </Button>
          )}
        </div>
      )}
      {pergola.rain === 'sheet' ? <p className="hg-steel-ask-quiet">{own.sheetBy}</p> : null}
      <p className="hg-steel-ask-quiet">{own.beams}</p>
    </Sheet>
  );
}

/**
 * Rail-less clamp points with no rib in the panel's range: how many, what *Fit to
 * the ribs* would leave, and the two ways on — the slide in Panels with one yes, or rails, picked on the card.
 */
export function StudioSteelRibs({ ribs, ...facts }: SheetFacts & { ribs: SteelRibsView }) {
  const format = useFormat();
  const said = facts.words.steel.roofs.sheets.noRib;
  // Where the slide still leaves points off, the rows get no steel by it: rails are the way on.
  const fitsAll = ribs.after === 0;
  return (
    <Sheet
      part="steel-ribs"
      title={said.title}
      {...(ribs.rangeMm === null ? {} : { line: said.range(format.withUnit(ribs.rangeMm, 'mm')) })}
      facts={facts}
      onClose={facts.onDone}
      act={
        <>
          <Button
            variant={fitsAll ? 'ghost' : 'primary'}
            size="md"
            disabled={ribs.points === 0}
            onClick={facts.moves.useRails}
          >
            {said.useRails}
          </Button>
          <Button
            variant={fitsAll ? 'primary' : 'ghost'}
            size="md"
            disabled={!ribs.fits}
            onClick={facts.moves.fitRibs}
          >
            {said.fitIt}
          </Button>
        </>
      }
    >
      {ribs.points === 0 ? (
        <p className="hg-steel-ask-quiet">{said.allOnRibs}</p>
      ) : (
        <>
          <p className="hg-steel-ask-quiet">{said.points(ribs.points)}</p>
          <p className="hg-steel-ask-quiet">{said.fit(ribs.points, ribs.after)}</p>
        </>
      )}
      <SteelTapButton
        tap="rib"
        said={facts.words.steel.taps.tapped(ribs.ribTapped)}
        moves={facts.moves}
        words={facts.words}
      />
    </Sheet>
  );
}
