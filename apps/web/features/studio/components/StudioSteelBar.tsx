'use client';
import type { SteadyStudio, SteelBarView, SteelPlace } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Pressable, ShellGlyph, type ShellGlyphName, useFormat } from '@raylinea/ui';
import { useRef } from 'react';
import { useFlashOn } from '../hooks/use-flash-on';
import { BarPlace, BarSaid } from './StudioBarPlace';
import { footUndoOf, StudioFootUndo } from './StudioFootUndo';
import { SteelSectionGlyph } from './StudioSteelArt';
import { MORE_OPENER, type MoreStudio, StudioSteelMorePop, useMorePop } from './StudioSteelMore';
import { StudioSteelPart } from './StudioSteelPart';
import { Working } from './StudioSteelTile';
import { stockLength } from './steel-bar-length';
import { frameKindNamed } from './steel-frame-name';
import { holdsWord } from './steel-holds-word';

interface BarFacts {
  readonly studio: Pick<SteadyStudio, 'steel' | 'editing' | 'canUndo' | 'moves' | 'units'> &
    MoreStudio;
  readonly words: StudioCanvasWords;
  readonly phone: boolean;
}

const PLACE_GLYPH: Readonly<Record<SteelPlace, ShellGlyphName>> = {
  sizes: 'sizes',
  parts: 'list-bullet',
  plan: 'dots-square',
  weather: 'wind',
};

/**
 * The steel's name: the frame most rows stand on — its legs and its rafters where a hand made them two
 * kinds — and how many other frames there are; `null` with none.
 */
function barNameOf(bar: SteelBarView, words: StudioCanvasWords['steel']) {
  if (bar.frame === null) return null;
  return words.barName(frameKindNamed({ ...bar, frame: bar.frame }, words), bar.others);
}

/** What the kilos leave out: beside them on a laptop, on a line of its own on a phone. */
const lessSaid = (bar: SteelBarView, words: StudioCanvasWords['steel']) =>
  bar.unweighed !== null && bar.kg !== null ? (
    <span className="hg-steel-bar-unweighed">{words.unweighed[bar.unweighed]}</span>
  ) : null;

/**
 * Its legs, or the rails or brackets of a frame lying on its roof; its kilos and bars to buy: each a grey
 * place while it is made, and none for a steel that has none (never "0 legs", never "0 kg").
 */
function SteelFigures({ bar, facts }: { bar: SteelBarView; facts: BarFacts }) {
  const format = useFormat();
  const { words, phone, studio } = facts;
  const bone = (short: boolean) => <span className="hg-panel-bone" data-short={short} />;
  const holds = holdsWord(bar, bar.frame, words.steel);
  const kg = (value: number) => (
    <span className="hg-steel-bar-kg">
      {format.withUnit(Math.round(value), 'kg')}
      {bar.coming ? <Working /> : null}
    </span>
  );
  const bars = (count: number) => (
    <span>{words.steel.bars(count, stockLength(format, bar.barM, studio.units))}</span>
  );
  return (
    <>
      {bar.legs === null ? bone(true) : holds === null ? null : <span>{holds}</span>}
      {/* Worked out again after a change: the last figures stand, never faded, the quiet ring beside
          the kilos until the new ones are in. */}
      {bar.kg === null ? bone(false) : bar.kg > 0 ? kg(bar.kg) : bar.coming && <Working />}
      {phone ? null : lessSaid(bar, words.steel)}
      {phone ? null : bar.bars === null ? bone(false) : bar.bars > 0 && bars(bar.bars)}
    </>
  );
}

/** The steel in one line: its name (a press brings the card again), legs, kilos and bars to buy. */
function SteelSaid({ bar, facts }: { bar: SteelBarView; facts: BarFacts }) {
  const { words, phone, studio } = facts;
  const flashing = useFlashOn(studio.steel.flash);
  const name = barNameOf(bar, words.steel);
  const named = (
    <>
      {bar.size === null ? null : <SteelSectionGlyph size={bar.size} />}
      <span className="hg-steel-bar-name">{name}</span>
    </>
  );
  return (
    <>
      {studio.editing.kind === 'editor' && name !== null ? (
        <Pressable
          className="hg-steel-bar-steel"
          accessibilityLabel={words.steel.chooseAgain(name)}
          onPress={studio.steel.moves.openCard}
        >
          {named}
          <ShellGlyph name="chevron" size="sm" tone="current" />
        </Pressable>
      ) : (
        <span className="hg-steel-bar-steel">{named}</span>
      )}
      <span
        className="hg-steel-bar-figures"
        data-flash={flashing.size > 0}
        aria-busy={bar.coming}
        aria-live="polite"
      >
        <SteelFigures bar={bar} facts={facts} />
      </span>
      {phone ? lessSaid(bar, words.steel) : null}
    </>
  );
}

/**
 * The Structure step at rest: the steel in one line, its places, and one
 * blue button. A phone puts the places in a second row with Undo first, under the thumb — always there,
 * off while there is nothing to take back; a laptop holds it all in one line, More opening over
 * its own button. A place shows once its screen is there: no control is dead. A reader who
 * may only look has no Undo and no blue button: nothing of theirs is changed or saved (`E09`, `E10`);
 * More then holds no orange count, since its notes wait on an editor to set them.
 */
function SteelBar({ bar, facts }: { bar: SteelBarView; facts: BarFacts }) {
  const { studio, words, phone } = facts;
  const { steel } = studio;
  const editable = studio.editing.kind === 'editor';
  const moreOpen = steel.held?.kind === 'more';
  const opener = useRef<HTMLSpanElement>(null);
  const pop = useMorePop(moreOpen && !phone, steel.moves.close, opener);
  return (
    <span className="hg-steel-bar" data-phone={phone}>
      <SteelSaid bar={bar} facts={facts} />
      <span className="hg-steel-places">
        {phone && editable ? (
          <BarPlace
            glyph="undo"
            label={words.undo}
            disabled={!studio.canUndo}
            onPress={studio.moves.undo}
          />
        ) : null}
        {steel.places.map((place) => (
          <BarPlace
            key={place}
            glyph={PLACE_GLYPH[place]}
            label={words.steel.place[place]}
            {...(place === 'sizes' && { on: steel.sizesOn })}
            onPress={() => steel.moves.openPlace(place)}
          />
        ))}
        <span ref={opener} className="hg-steel-more-at">
          <BarPlace
            glyph="dots"
            label={words.steel.place.more}
            count={editable ? bar.notes : 0}
            coming={bar.coming}
            said={words.steel.notesWaiting(bar.notes)}
            className={MORE_OPENER}
            {...(phone ? {} : { open: moreOpen })}
            onPress={moreOpen ? steel.moves.close : steel.moves.openMore}
          />
        </span>
      </span>
      {editable ? (
        <span className="hg-steel-next">
          <Button variant="primary" size="md" onClick={() => studio.moves.toStep('wiring')}>
            {words.wiring.next(words.step('wiring'))}
          </Button>
        </span>
      ) : null}
      {moreOpen && !phone ? <StudioSteelMorePop studio={studio} words={words} panel={pop} /> : null}
    </span>
  );
}

/**
 * The foot of the Structure step at rest: its bar, or the one line it says while there is no steel to
 * show — no panels yet (`E06`), making it (`M01`, after 0.4 s), or none chosen (`M23`). `null` while the
 * card or another part holds the foot.
 */
export function StudioSteelBar(facts: BarFacts) {
  const { studio, words } = facts;
  const { bar, said, moves, editable, sizes, held } = studio.steel;
  // On a phone More is a sheet that holds the foot by itself (`StudioSteelFoot`).
  if (facts.phone && held?.kind === 'more') return null;
  // A part picked on the steel stands in the bar's own place (`M06`).
  const part = sizes?.part ?? null;
  if (bar !== null && part !== null)
    return <StudioSteelPart {...{ part, studio, words }} phone={facts.phone} />;
  if (bar !== null) return <SteelBar bar={bar} facts={facts} />;
  if (said === null || said.kind === 'failed') return null;
  if (said.kind === 'making') {
    return (
      <BarSaid
        glyph={<span className="hg-steel-spin" aria-hidden="true" />}
        line={words.steel.making}
        acts={null}
      />
    );
  }
  if (said.kind === 'no_panels') {
    return (
      <BarSaid
        glyph={<ShellGlyph name="solar-panel" size="md" tone="current" />}
        line={words.steel.noPanels}
        acts={
          <Button variant="primary" size="md" onClick={moves.toPanels}>
            {words.steel.backTo(words.step('panels'))}
          </Button>
        }
      />
    );
  }
  // On a phone Undo stands first: one Undo brings back the steel *No steel* took off.
  const undo = footUndoOf(studio, words.undo, facts.phone && editable);
  return (
    <BarSaid
      glyph={<ShellGlyph name="canopy" size="md" tone="accent" />}
      line={words.steel.none(said.panels)}
      acts={
        editable ? (
          <>
            {undo === null ? null : <StudioFootUndo undo={undo} />}
            <Button variant="ghost" size="md" onClick={() => studio.moves.toStep('wiring')}>
              {words.steel.without}
            </Button>
            <Button variant="primary" size="md" onClick={moves.openCard}>
              {words.steel.choose}
            </Button>
          </>
        ) : null
      }
    />
  );
}
