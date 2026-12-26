'use client';
import {
  type SteelCardView,
  type SteelMoves,
  type SteelRoofMoves,
  yesButtonOf,
} from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import { type ReactNode, type Ref, useEffect, useState } from 'react';
import { useDoneKeeps } from '../hooks/use-done-keeps';
import { type FootUndo, StudioFootUndo } from './StudioFootUndo';
import { AskRow } from './StudioSteelAskRow';
import {
  CardSaid,
  ChangeSpan,
  ChangeStands,
  useChangeLeads,
  useChangeYes,
} from './StudioSteelCardChange';
import { StudioSteelKit } from './StudioSteelKit';
import { roofsWord, StudioSteelLines, StudioSteelNone } from './StudioSteelLines';
import { stormActOf } from './StudioSteelStorm';
import { Working } from './StudioSteelTile';
import { StudioSteelTiles } from './StudioSteelTiles';
import { StudioSteelTurn } from './StudioSteelTurn';
import { codeShort } from './steel-code-short';
import { useNoteLine, useNoteWhy } from './steel-note-line';
import { yesWord } from './steel-yes-word';
import { codeWindFigures } from './weather-units';

interface CardFacts {
  readonly card: SteelCardView;
  readonly moves: SteelMoves;
  readonly roofs: SteelRoofMoves;
  readonly words: StudioCanvasWords;
  readonly phone: boolean;
  readonly units: MeasurementSystem;
  /** The step's Undo, first at the foot on a phone; `null` elsewhere. */
  readonly undo: FootUndo | null;
  /** Site details, where the district is set; `null` for a reader who may not change it. */
  readonly onSite: (() => void) | null;
}

/**
 * The most serious note, and how many more wait behind it; a press opens them all (`M22`). While the
 * steel they speak of is worked out again the row keeps its place, quiet, where it stood a moment ago.
 */
function NotesRow({
  card,
  moves,
  words,
  units,
}: Pick<CardFacts, 'card' | 'moves' | 'words' | 'units'>) {
  const lineOf = useNoteLine(words.steel, units);
  const whyOf = useNoteWhy(words.steel, units);
  const [first, ...rest] = card.notes;
  // Whether the row stood a moment ago: a steel worked out again keeps it, one with no notes leaves it.
  const [stood, setStood] = useState(false);
  const shown = first !== undefined;
  useEffect(() => {
    if (shown) setStood(true);
    else if (!card.notesComing) setStood(false);
  }, [shown, card.notesComing]);
  if (first === undefined) {
    return card.notesComing && stood ? (
      <span className="hg-steel-notes-row" aria-busy="true">
        <Working />
        <span className="hg-steel-notes-said">
          <span className="hg-panel-bone" />
        </span>
      </span>
    ) : null;
  }
  return (
    <Pressable className="hg-steel-notes-row" onPress={moves.openNotes}>
      <ShellGlyph name="info" size="md" tone="current" />
      <span className="hg-steel-notes-said">
        <b>{lineOf(first)}</b>
        {first.kind === 'asked' && first.bare ? <span>{whyOf(first)}</span> : null}
        {rest.length > 0 ? <span>{words.steel.notesMore(rest.length)}</span> : null}
      </span>
      <ShellGlyph name="chevron-right" size="md" tone="current" />
    </Pressable>
  );
}

/**
 * Why block feet start plain while a storm fact is still read or not known: the foot's line says it, so
 * the card keeps one row of notes. A storm read that failed keeps its own row, with *Try again*. Where the
 * site has no district, the line ends in the way to give it one.
 */
function stormLineOf({
  card,
  moves,
  words,
  onSite,
}: Pick<CardFacts, 'card' | 'moves' | 'words' | 'onSite'>): ReactNode {
  const { storm } = card;
  if (storm === null || storm.kind === 'failed') return null;
  const act = stormActOf(storm, { onAgain: moves.weatherAgain, onSite }, words);
  return (
    <>
      {storm.kind === 'unknown'
        ? words.steel.card.stormUnknown(storm.fact)
        : words.steel.card.storm(false)}{' '}
      {act === null ? null : (
        <Pressable className="hg-studio-link" onPress={act.press}>
          {act.word}
        </Pressable>
      )}
    </>
  );
}

/** Where the start sizes come from, the code's wind where the place's weather knows it, and why not. */
function SourceLine({
  storm,
  card,
  words,
  phone,
}: Pick<CardFacts, 'card' | 'words' | 'phone'> & { storm: ReactNode }) {
  const format = useFormat();
  if (card.yes?.kind === 'turn') {
    return <span className="hg-steel-source">{words.steel.roofs.turnNone}</span>;
  }
  const wind = card.codeWind === null ? null : codeWindFigures(format, card.codeWind);
  // A phone says the code by its first word (MNRE), the laptop by its whole name.
  const code = card.code === null ? null : phone ? codeShort(card.code) : card.code;
  return (
    <span className="hg-steel-source">
      {words.steel.sizes(code, wind, phone)}
      {storm === null ? null : <> {storm}</>}
    </span>
  );
}

/**
 * The foot's line over steel that stands, which says no source: *Keep the rows I changed* on a laptop,
 * and why block feet start plain, each on its own line.
 */
function ChangeLead({ storm, keep }: { storm: ReactNode; keep: ReactNode }) {
  if (storm === null) return <>{keep}</>;
  return (
    <span className="hg-steel-foot-said">
      {keep}
      <span className="hg-steel-source">{storm}</span>
    </span>
  );
}

/**
 * What leads the foot, beside the yes: where the sizes come from, or *Keep the rows I changed*; once the
 * steel the yes saves has been worked out longer than a moment, "Making the steel…" in that same place,
 * so nothing moves.
 */
function FootLead({
  lead,
  making,
  words,
}: {
  lead: ReactNode;
  making: boolean;
  words: StudioCanvasWords;
}) {
  return (
    <span className="hg-steel-foot-lead" data-making={making}>
      {lead}
      {making ? (
        <span className="hg-steel-making" role="status">
          <span className="hg-steel-spin" aria-hidden="true" />
          {words.steel.making}
        </span>
      ) : null}
    </span>
  );
}

/** On steel that stands (`M18`): keep the rows changed by hand, and *No steel*. */
export interface ChangeActs {
  readonly keep: ReactNode;
  readonly drop: ReactNode;
}

/** The yes at the card's foot, with where its sizes come from beside it; a phone's Undo first. */
export function CardFoot({
  card,
  moves,
  words,
  phone,
  undo,
  onSite,
  change: hand = null,
}: Omit<CardFacts, 'units'> & {
  /**
   * Over steel that stands (`M18`): *Keep the rows I changed* in the source line's place on a laptop
   * (a phone has it over the foot), and *No steel* beside the yes.
   */
  change?: ChangeActs | null;
}) {
  const turn = card.yes?.kind === 'turn';
  const change = useChangeYes(card.change, words.steel);
  const yes = useDoneKeeps(turn ? moves.turnRows : moves.use);
  const storm = stormLineOf({ card, moves, words, onSite });
  const lead =
    hand === null ? (
      <SourceLine {...{ storm, card, words, phone }} />
    ) : (
      <ChangeLead storm={storm} keep={phone ? null : hand.keep} />
    );
  return (
    <div className="hg-panels-foot hg-steel-foot">
      {undo === null ? null : <StudioFootUndo undo={undo} alone />}
      <FootLead lead={lead} making={card.yesState === 'making'} words={words} />
      <span className="hg-panels-acts">
        {hand?.drop}
        {/* While the steel it saves is worked out, the yes holds a quiet ring in place of its words: it
            never says legs of a steel not made yet, and a press sends nothing. */}
        <Button variant="primary" size="md" {...yesButtonOf(card.yesState)} onClick={yes}>
          {turn ? yesWord(card.yes, words) : (change ?? yesWord(card.yes, words))}
        </Button>
      </span>
    </div>
  );
}

/**
 * The card's middle: the lines, one a kind of roof; a roof that takes no steel; or the open line's
 * frames, after *As now* and *Fewer legs* on the card that changes it (`M18`).
 */
function CardBody({ card, moves, roofs, words, phone, units }: CardFacts) {
  const { open, change } = card;
  const leads = useChangeLeads(change, words.steel, moves, units);
  if (open === null) return <StudioSteelLines card={card} roofs={roofs} words={words} />;
  if (open.none !== null) {
    return (
      <StudioSteelNone
        line={open}
        roofs={roofs}
        words={words}
        units={units}
        footRef={null}
        alone={false}
        onClose={moves.closeCard}
      />
    );
  }
  return (
    <StudioSteelTiles
      card={card}
      line={open}
      words={words.steel}
      moves={moves}
      phone={phone}
      leads={leads}
    />
  );
}

/**
 * Steel for these panels: every roof's ready frames as pictures
 * with their weight and legs, a kind of roof a line where the design has several (`R11`), the question
 * that comes first, the most serious note, where the sizes come from, and one yes. A roof that takes no
 * steel says why with one way on. The picks stand under the panels in blue glass; nothing is saved
 * before the yes.
 */
export function StudioSteelCard({
  footRef,
  change = null,
  ...facts
}: CardFacts & {
  footRef: Ref<HTMLElement> | null;
  /** On steel that stands (`M18`): keep the rows changed by hand, or *No steel*. */
  change?: ChangeActs | null;
}) {
  const { card, moves, roofs, words, units } = facts;
  const { open, change: changing } = card;
  const many = card.lines.length > 1;
  if (!many && open?.none != null) {
    return (
      <StudioSteelNone
        line={open}
        roofs={roofs}
        words={words}
        units={units}
        footRef={footRef}
        alone
        onClose={moves.closeCard}
      />
    );
  }
  if (card.kit !== null) return <StudioSteelKit {...facts} kit={card.kit} footRef={footRef} />;
  const said = words.steel.card.change;
  const changeTitle = many && open !== null ? said.titleOn(roofsWord(open, words)) : said.title;
  const title = changing === null ? words.steel.cardTitle(card.panels) : changeTitle;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-card"
      data-part="steel"
      data-change={changing !== null}
      aria-label={title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          {many && open !== null ? (
            <IconButton
              label={words.steel.roofs.backToLines}
              variant="ghost"
              onClick={() => roofs.openLine(null)}
            >
              <ShellGlyph name="chevron-left" size="md" />
            </IconButton>
          ) : null}
          <span className="hg-panels-names">
            <span className="hg-panels-title">{title}</span>
          </span>
          <IconButton label={words.closeCard} variant="ghost" onClick={moves.closeCard}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        <CardBody {...facts} />
        {changing === null ? null : (
          <ChangeSpan change={changing} moves={moves} words={words} units={units} />
        )}
        {/* A phone keeps *Keep the rows I changed* over the foot, in the part that scrolls. */}
        {changing !== null && facts.phone ? change?.keep : null}
        <StudioSteelTurn card={card} moves={moves} words={words.steel} />
        <div className="hg-steel-card-rows">
          {changing === null ? null : <ChangeStands change={changing} words={words.steel} />}
          <CardSaid {...{ card, moves, roofs, words }} />
          <AskRow card={card} roofs={roofs} words={words} units={units} />
          <NotesRow card={card} moves={moves} words={words} units={units} />
        </div>
        <CardFoot {...facts} change={changing === null ? null : change} />
      </div>
    </section>
  );
}
