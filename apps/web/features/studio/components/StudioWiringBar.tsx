'use client';
import type { SteadyStudio, WiringBarView, WiringSaid } from '@raylinea/data/react';
import type { StudioCanvasWords, WiringFigures } from '@raylinea/i18n';
import { Button, Pressable, ShellGlyph } from '@raylinea/ui';
import { useWiringFigures } from '../hooks/use-wiring-figures';
import { BarPlace, BarSaid } from './StudioBarPlace';
import { footUndoOf, StudioFootUndo } from './StudioFootUndo';
import { Working } from './StudioSteelTile';
import { stringsAndLines } from './StudioWiringStrings';
import { inverterName, notSharedSaid } from './wiring-name';

interface BarFacts {
  readonly studio: Pick<SteadyStudio, 'wiring' | 'canUndo' | 'moves' | 'units'>;
  readonly words: StudioCanvasWords;
  readonly phone: boolean;
  /** *Done*: back to the lead's designs, saved. */
  readonly onLeave: () => void;
}

/** The inverters in a word: "Sungrow 20 kW", "2 × Sungrow 10 kW", "40 small inverters", or how many of different size. */
function nameOf(
  { inverter, count, acKw, small }: WiringBarView,
  words: StudioCanvasWords['wiring'],
  say: WiringFigures,
) {
  if (small !== null && count === 0) return words.small.count(small.units);
  const name =
    inverter === null
      ? words.bar.mixed(count, say.kw(acKw))
      : inverterName(inverter, words, say, count);
  return small === null ? name : words.small.both(name, words.small.count(small.units));
}

/** What comes under the name: the strings and their cable, else what a person should know first. */
function lineOf(
  bar: WiringBarView,
  { editable, notShared }: Pick<SteadyStudio['wiring'], 'editable' | 'notShared'>,
  words: StudioCanvasWords['wiring'],
  say: WiringFigures,
) {
  if (notShared !== null) return notSharedSaid(notShared, words);
  if (bar.failed) return words.bar.cablesFailed;
  if (bar.free > 0) return words.bar.free(bar.free);
  if (!editable) return words.bar.looks(stringsAndLines(bar.strings, bar.small?.lines ?? 0, words));
  const { small, strings, metres } = bar;
  if (small !== null && strings === 0) return words.small.lines(small.lines, small.longest);
  const line = words.bar.line(strings, metres === null ? null : say.metres(metres));
  return small === null ? line : words.small.both(line, words.small.plain(small.lines));
}

/** The inverters and their strings in two lines; a press opens their card. */
function WiringName({
  bar,
  facts,
  say,
}: {
  bar: WiringBarView;
  facts: BarFacts;
  say: WiringFigures;
}) {
  const { wiring } = facts.studio;
  const words = facts.words.wiring;
  const name = nameOf(bar, words, say);
  return (
    <Pressable
      className="hg-steel-bar-steel hg-wiring-who"
      accessibilityLabel={words.bar.open(name)}
      onPress={() => wiring.moves.openInverters(null)}
    >
      <ShellGlyph name={wiring.editable ? 'inverter' : 'eye'} size="md" tone="current" />
      <span className="hg-wiring-who-words">
        <span className="hg-wiring-who-name">
          {name}
          <ShellGlyph name="chevron" size="sm" tone="current" />
        </span>
        <span
          className="hg-wiring-who-line"
          data-warns={bar.failed || bar.free > 0 || wiring.notShared !== null}
          aria-busy={bar.coming}
          aria-live="polite"
        >
          {lineOf(bar, wiring, words, say)}
          {bar.coming ? <Working /> : null}
        </span>
      </span>
    </Pressable>
  );
}

/**
 * The Wiring step at rest (`T-M05-006`, `A2`): the inverters and their strings, the strings, the cable and
 * the checks, and one blue button. A phone has its Undo beside the name. The Result step is not there yet,
 * so the button is *Done*. A person who may only look has neither.
 */
function WiringBar({
  bar,
  facts,
  say,
}: {
  bar: WiringBarView;
  facts: BarFacts;
  say: WiringFigures;
}) {
  const { studio, words, phone, onLeave } = facts;
  const { moves, editable, notShared } = studio.wiring;
  const { bar: said, small } = words.wiring;
  // A small inverter hangs on its own panel: no cable of the design leads to it.
  const lines = bar.small !== null && bar.strings === 0;
  return (
    <span className="hg-steel-bar hg-wiring-bar" data-phone={phone}>
      <WiringName {...{ bar, facts, say }} />
      {phone && editable ? (
        <BarPlace
          glyph="undo"
          label={words.undo}
          className="hg-wiring-undo"
          disabled={!studio.canUndo}
          onPress={studio.moves.undo}
        />
      ) : null}
      <span className="hg-steel-places">
        <BarPlace
          glyph="string"
          label={lines ? small.button : said.strings}
          onPress={moves.openStrings}
        />
        {lines ? null : (
          <BarPlace glyph="cable" label={said.cable} onPress={() => moves.openCable(null)} />
        )}
        <BarPlace
          glyph="list-number"
          label={said.checks}
          count={editable ? bar.faults : 0}
          said={said.toLook(bar.faults)}
          onPress={moves.openChecks}
        />
      </span>
      {editable ? (
        <span className="hg-steel-next">
          {bar.failed || notShared === 'failed' ? (
            <Button variant="ghost" size="md" onClick={moves.retry}>
              {words.tryAgain}
            </Button>
          ) : null}
          <Button variant="primary" size="md" onClick={onLeave}>
            {words.steel.done}
          </Button>
        </span>
      ) : null}
    </span>
  );
}

/** Something breaks, or cannot be: it holds the way on, and its button leads to where it is put right (`E29`). */
function RedBar({ bar, facts, say }: { bar: WiringBarView; facts: BarFacts; say: WiringFigures }) {
  const { studio, words, phone } = facts;
  const { moves, editable, notShared } = studio.wiring;
  const { red } = bar;
  if (red === null) return null;
  const { title, line } = words.wiring.fault.said(red, bar.count, say);
  const undo = footUndoOf(studio, words.undo, phone && editable);
  return (
    <BarSaid
      glyph={<ShellGlyph name="alert-triangle" size="md" tone="current" />}
      line={title}
      // The way out a person just tried came to nothing: that is news, the fault is not.
      under={notShared === null ? line : notSharedSaid(notShared, words.wiring)}
      tone="danger"
      acts={
        <>
          {undo === null ? null : <StudioFootUndo undo={undo} />}
          {bar.faults > 1 ? (
            <Button variant="ghost" size="md" onClick={moves.openFaults}>
              {words.wiring.bar.toLook(bar.faults)}
            </Button>
          ) : null}
          {editable && notShared === 'failed' ? (
            <Button variant="ghost" size="md" onClick={moves.retry}>
              {words.tryAgain}
            </Button>
          ) : null}
          {editable ? (
            <Button variant="primary" size="md" onClick={() => moves.openFault(red)}>
              {words.wiring.bar.fix}
            </Button>
          ) : null}
        </>
      }
    />
  );
}

/** What the step says while it has no wiring: no panels yet (`E20`), or none chosen (`A0`). */
function NoWiring({
  said,
  facts,
}: {
  said: Extract<WiringSaid, { readonly kind: 'no_panels' | 'none' }>;
  facts: BarFacts;
}) {
  const { studio, words, phone } = facts;
  const { moves, editable } = studio.wiring;
  const { said: line } = words.wiring;
  const undo = footUndoOf(studio, words.undo, phone && editable && studio.canUndo);
  const none = said.kind === 'none';
  const act = none
    ? { on: said.choose, word: line.choose, press: moves.choose }
    : { on: true, word: line.toPanels, press: moves.toPanels };
  return (
    <BarSaid
      glyph={<ShellGlyph name="string" size="md" tone="current" />}
      line={none ? line.none : line.noPanels}
      under={none ? line.waits(said.panels) : line.noPanelsWhy}
      acts={
        act.on ? (
          <>
            {undo === null ? null : <StudioFootUndo undo={undo} />}
            <Button variant="primary" size="md" onClick={act.press}>
              {act.word}
            </Button>
          </>
        ) : null
      }
    />
  );
}

/** The strings followed the panels while another step was in hand: said once, on the next visit (`E05`). */
function Changed({
  said,
  facts,
}: {
  said: Extract<WiringSaid, { readonly kind: 'changed' }>;
  facts: BarFacts;
}) {
  const { studio, words, phone } = facts;
  const { moves, editable } = studio.wiring;
  const { changed } = words.wiring;
  const undo = footUndoOf(studio, words.undo, phone && editable && studio.canUndo);
  return (
    <BarSaid
      glyph={<ShellGlyph name="string" size="md" tone="current" />}
      line={changed.line(said, said.lines ? 'lines' : 'strings')}
      under={changed.why}
      acts={
        <>
          {undo === null ? null : <StudioFootUndo undo={undo} />}
          <Button variant="primary" size="md" onClick={moves.seen}>
            {changed.ok}
          </Button>
        </>
      }
    />
  );
}

/** The panels in shade of a string have a part under them since just now (`E13`): what that won, once. */
function Won({
  said,
  facts,
}: {
  said: Extract<WiringSaid, { readonly kind: 'parts' }>;
  facts: BarFacts;
}) {
  const { studio, words, phone } = facts;
  const { moves, editable } = studio.wiring;
  const { part, changed } = words.wiring;
  const undo = footUndoOf(studio, words.undo, phone && editable && studio.canUndo);
  return (
    <BarSaid
      glyph={<ShellGlyph name="check" size="md" tone="current" />}
      line={part.won(said.count, said.string.nth)}
      under={part.wonWhy}
      acts={
        <>
          {undo === null ? null : <StudioFootUndo undo={undo} />}
          <Button variant="primary" size="md" onClick={moves.rest}>
            {changed.ok}
          </Button>
        </>
      }
    />
  );
}

/** The weather station or the catalog has other numbers now: they are taken over on a yes alone. */
function News({
  said,
  facts,
  say,
}: {
  said: Extract<WiringSaid, { readonly kind: 'news' }>;
  facts: BarFacts;
  say: WiringFigures;
}) {
  const { moves } = facts.studio.wiring;
  const { news } = facts.words.wiring;
  const { cold, hot, sheets } = said;
  const shown = (air: typeof cold) =>
    air === null ? null : { now: say.celsius(air.nowC), was: say.celsius(air.wasC) };
  const air = { cold: shown(cold), hot: shown(hot) };
  return (
    <BarSaid
      glyph={<ShellGlyph name="info" size="md" tone="current" />}
      line={news.line(air, sheets)}
      under={news.why(air, sheets)}
      acts={
        <>
          <Button variant="ghost" size="md" onClick={moves.passNews}>
            {news.keep}
          </Button>
          <Button variant="primary" size="md" onClick={moves.useNews}>
            {news.use}
          </Button>
        </>
      }
    />
  );
}

/** The foot of the Wiring step at rest; `null` while a card or another part holds it. */
export function StudioWiringBar(facts: BarFacts) {
  const { studio } = facts;
  const { bar, said, footOpen } = studio.wiring;
  const say = useWiringFigures(studio.units);
  if (footOpen) return null;
  if (bar?.red != null) return <RedBar {...{ bar, facts, say }} />;
  if (said?.kind === 'changed') return <Changed {...{ said, facts }} />;
  if (said?.kind === 'parts') return <Won {...{ said, facts }} />;
  if (said?.kind === 'news') return <News {...{ said, facts, say }} />;
  if (bar !== null) return <WiringBar {...{ bar, facts, say }} />;
  return said === null ? null : <NoWiring {...{ said, facts }} />;
}
