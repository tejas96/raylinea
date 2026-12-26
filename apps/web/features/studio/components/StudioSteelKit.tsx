'use client';
import {
  type SteelCardView,
  type SteelKitView,
  type SteelMoves,
  type SteelRoofMoves,
  yesButtonOf,
} from '@raylinea/data/react';
import {
  CABLE_ANCHORS,
  type MeasurementSystem,
  type ReadyAsk,
  TAKES_WEIGHTS,
} from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Chip, IconButton, ShellGlyph, Switch } from '@raylinea/ui';
import type { Ref } from 'react';
import { type FootUndo, StudioFootUndo } from './StudioFootUndo';
import { AskRow } from './StudioSteelAskRow';
import { CardSaid } from './StudioSteelCardChange';
import { useNoteLine, useNoteWhy } from './steel-note-line';
import { yesWord } from './steel-yes-word';

interface KitFacts {
  readonly card: SteelCardView;
  readonly units: MeasurementSystem;
  readonly kit: SteelKitView;
  readonly moves: SteelMoves;
  readonly roofs: SteelRoofMoves;
  readonly words: StudioCanvasWords;
  readonly footRef: Ref<HTMLElement> | null;
  /** The step's Undo, first at the foot on a phone; `null` elsewhere. */
  readonly undo: FootUndo | null;
}

/** One question's chips on the card, no answer picked at the start (`R24`). */
function Chips<Value extends string>({
  label,
  values,
  now,
  wordOf,
  onPick,
}: {
  label: string;
  values: readonly Value[];
  now: Value | undefined;
  wordOf: (value: Value) => string;
  onPick: (value: Value) => void;
}) {
  return (
    <fieldset className="hg-steel-kit-ask">
      <legend>{label}</legend>
      <div className="hg-steel-ask-chips">
        {values.map((value) => (
          <Chip key={value} active={value === now} onClick={() => onPick(value)}>
            {wordOf(value)}
          </Chip>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * The maker the company typed for this system; while the company's frames are read it says so, and
 * where they could not be read it asks again: only once they are in does a missing maker say "add one".
 */
function MakerRow({ kit, roofs, words }: Pick<KitFacts, 'kit' | 'roofs' | 'words'>) {
  const maker = words.steel.roofs.sheets.maker;
  const makers = words.steel.card.makers;
  const cable = kit.ready === 'cable';
  const none = cable ? maker.noneCable : maker.noneKit;
  const said =
    kit.read === 'loading' ? makers.reading : kit.read === 'failed' ? makers.failed : none;
  return (
    <div
      className="hg-steel-ask-row"
      aria-busy={kit.read === 'loading'}
      role={kit.read === 'failed' ? 'alert' : undefined}
    >
      <ShellGlyph name={cable ? 'lines' : 'package'} size="md" tone="current" />
      <span className="hg-steel-more-said">
        <b>{kit.maker ?? said}</b>
      </span>
      {kit.maker === null && kit.read === 'failed' ? (
        <Button variant="ghost" size="sm" onClick={roofs.makersAgain}>
          {words.steel.retry}
        </Button>
      ) : null}
    </div>
  );
}

/** The questions this card asks itself, in its chips and its maker row; any other comes first in its row. */
const ON_KIT_CARD: ReadonlySet<ReadyAsk> = new Set(['maker', 'cable_anchor', 'takes_weights']);

/**
 * The rows a cable frame cannot hold, a table short of anchors, an in-roof block not closed: each line
 * names its rows and what to do (`R16`, `R17`), with the Panels step's move where rows move.
 */
function KitNotes({
  kit,
  roofs,
  words,
  units,
}: Pick<KitFacts, 'kit' | 'roofs' | 'words' | 'units'>) {
  const lineOf = useNoteLine(words.steel, units);
  const whyOf = useNoteWhy(words.steel, units);
  const maker = words.steel.roofs.sheets.maker;
  const toRow = ([row]: readonly string[]) =>
    row === undefined ? roofs.toPanels() : roofs.toRow(row);
  return kit.notes.map(({ note, key, act, rows, draws }) => (
    <div key={key} className="hg-steel-ask-row hg-steel-kit-note" role="note">
      <ShellGlyph name="alert-triangle" size="md" tone="current" />
      <span className="hg-steel-more-said">
        <b>{lineOf(note)}</b>
        <span>{whyOf(note)}</span>
        {act === null ? null : (
          <span className="hg-steel-kit-acts">
            <Button variant="ghost" size="sm" onClick={() => toRow(rows)}>
              {act === 'move' ? maker.moveThem : maker.closeUp}
            </Button>
            {draws ? (
              <Button variant="ghost" size="sm" onClick={() => roofs.engineerDraws(rows)}>
                {maker.engineerDraws}
              </Button>
            ) : null}
          </span>
        )}
      </span>
    </div>
  ));
}

/**
 * A maker's system picked on the card: a cable frame asks where its
 * cables pull and whether the roof carries weights, with no answer picked at the start; an in-roof kit
 * says the panels are the roof, and who makes the roof good round them. Each counts its table on the
 * rows ("12 cable lines, 24 anchors…") and names the rows it cannot hold or close, with the move in
 * Panels. Only makers the company typed are offered, with *Add a maker*; *Other frames* goes back to
 * the frames.
 */
export function StudioSteelKit({ card, kit, moves, roofs, words, footRef, undo, units }: KitFacts) {
  const said = words.steel.roofs;
  const sheets = said.sheets;
  const maker = sheets.maker;
  const cable = kit.ready === 'cable';
  const title = cable ? maker.cableTitle : maker.kitTitle;
  const other = card.tiles.find(
    (tile) => tile.kind === 'ready' && tile.ready !== kit.ready && tile.off === null,
  );
  const tile = card.tiles.find((each) => each.kind === 'ready' && each.ready === kit.ready);
  // The kit's title already says the panels are the roof: its tile's word for it is not said twice.
  const says = (tile?.kind === 'ready' ? tile.says : []).filter((word) => word !== 'no_frame_roof');
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet"
      data-part="steel-kit"
      aria-label={title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{title}</span>
            <span className="hg-panels-line">{maker.typedBy}</span>
          </span>
          <IconButton label={words.closeCard} variant="ghost" onClick={moves.closeCard}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        <div className="hg-steel-ask-body">
          <MakerRow kit={kit} roofs={roofs} words={words} />
          <Button variant="ghost" size="md" onClick={() => roofs.openMaker(kit.ready)}>
            {maker.title}
          </Button>
          {cable && kit.maker !== null ? (
            <>
              <Chips
                label={said.ask('cable_anchor')}
                values={CABLE_ANCHORS}
                now={kit.floor?.cableAnchor}
                wordOf={sheets.pull}
                onPick={(cableAnchor) => roofs.sayOn(kit.line, { cableAnchor })}
              />
              <Chips
                label={said.ask('takes_weights')}
                values={TAKES_WEIGHTS}
                now={kit.floor?.takesWeights}
                wordOf={sheets.weights}
                onPick={(takesWeights) => roofs.sayOn(kit.line, { takesWeights })}
              />
            </>
          ) : null}
          {!cable ? (
            <Switch
              label={sheets.floor.ourScope}
              description={maker.kitScope}
              checked={kit.floor?.coverScope === 'ours'}
              onChange={(on) => roofs.sayOn(kit.line, { coverScope: on ? 'ours' : null })}
            />
          ) : null}
          {kit.counted === null ? null : (
            <p className="hg-steel-ask-quiet">
              {maker.counted(kit.counted.lines, kit.counted.parts)}
            </p>
          )}
          {says.map((word) => (
            <p key={word} className="hg-steel-ask-quiet">
              {said.says(word)}
            </p>
          ))}
          <KitNotes kit={kit} roofs={roofs} words={words} units={units} />
          {card.first !== null && !ON_KIT_CARD.has(card.first.ask) ? (
            <AskRow card={card} roofs={roofs} words={words} units={units} />
          ) : null}
          <CardSaid card={card} moves={moves} roofs={roofs} words={words.steel} />
        </div>
        <div className="hg-panels-foot hg-steel-ask-foot">
          {undo === null ? null : <StudioFootUndo undo={undo} alone />}
          {other === undefined ? null : (
            <Button variant="ghost" size="md" onClick={() => moves.pick(kit.line, other.ready)}>
              {maker.otherFrames}
            </Button>
          )}
          <span className="hg-panels-acts">
            <Button variant="primary" size="md" {...yesButtonOf(card.yesState)} onClick={moves.use}>
              {yesWord(card.yes, words)}
            </Button>
          </span>
        </div>
      </div>
    </section>
  );
}
