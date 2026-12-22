'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { MoveView } from '@raylinea/data/react';
import { Button, Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { BarSaid } from './StudioBarPlace';
import { footUndoOf, StudioFootUndo } from './StudioFootUndo';
import type { WiringFacts } from './StudioWiringCard';
import { WiringAct } from './StudioWiringParts';

interface Said {
  readonly glyph: ShellGlyphName;
  readonly title: TranslatedText;
  readonly tone: 'red' | 'amber' | null;
}

/** What is wrong where it stands, the worst first; `null` with nothing. */
function wrongOf(view: MoveView, facts: WiringFacts): Said | null {
  const words = facts.words.wiring.place;
  const { refused, gone, rain, warns, lossPercent, loses } = view;
  const alert = 'alert-triangle';
  if (refused !== null) return { glyph: alert, title: words.no(refused), tone: 'red' };
  if (gone !== null) return { glyph: alert, title: words.gone(gone), tone: 'red' };
  if (rain) return { glyph: alert, title: words.rain, tone: 'red' };
  if (warns.includes('way_out')) return { glyph: alert, title: words.wayOut, tone: 'amber' };
  if (loses && lossPercent !== null) {
    return { glyph: alert, title: words.loses(facts.say.percent(lossPercent)), tone: 'amber' };
  }
  return warns.includes('walk') ? { glyph: alert, title: words.walk, tone: 'amber' } : null;
}

/** What it is, for one that no sun warms: the meter, a board, the electrical panel. */
function nameOf({ thing, count, nth }: MoveView, facts: WiringFacts): TranslatedText {
  const { what } = facts.words.wiring.place;
  if (thing.of === 'all') return what.all(count);
  if (thing.of === 'meter') return what.meter;
  if (thing.of === 'joins') return what.joins;
  return thing.of === 'box' ? what.box(nth) : what.board(thing.board.kind === 'main');
}

/** The first line: what is wrong, else the sun a day on it, else what is in hand. */
function headOf(view: MoveView, facts: WiringFacts): Said {
  const words = facts.words.wiring.place;
  const { thing, hours, room, guess, full } = view;
  const wrong = wrongOf(view, facts);
  if (wrong !== null) return wrong;
  if (thing.of === 'meter' && guess) {
    return { glyph: 'meter', title: words.meterWhere, tone: null };
  }
  const warms = thing.of === 'box' || thing.of === 'all';
  if (!warms) {
    return {
      glyph: thing.of === 'meter' ? 'meter' : 'box',
      title: nameOf(view, facts),
      tone: null,
    };
  }
  const title = words.sun(hours, room, full);
  return { glyph: room ? 'house' : 'sun', title, tone: full ? 'amber' : null };
}

/** The second line: where it stands with its cable, what a refused place means, or how to move it. */
function lineOf(view: MoveView, facts: WiringFacts): TranslatedText {
  const words = facts.words.wiring.place;
  const { say } = facts;
  const { on, refused, gone, guess, thing, metres, lossPercent, count, room } = view;
  if (refused !== null) return words.stays;
  if (gone !== null) return words.goneWhy;
  if (thing.of === 'meter' && guess) return words.meterGuess;
  if (on === null) return thing.of === 'all' ? words.howAll(count) : words.how;
  if (room && thing.of === 'box') return words.bedroom;
  return words.stands(
    words.on(on),
    metres === null ? null : say.metres(metres),
    lossPercent === null ? null : say.percent(lossPercent),
  );
}

/** *Inside* or *Outside*: a wall has a room behind it, and a small room may stand on the ground. */
function RoomToggle({ view, facts }: { view: MoveView; facts: WiringFacts }) {
  const words = facts.words.wiring.place;
  const { on, room, thing } = view;
  if (thing.of !== 'box' || on === null || on === 'roof') return null;
  return (
    <WiringAct
      glyph={room ? 'sun' : 'house'}
      label={room ? words.outside : words.inside}
      onPress={() => facts.studio.wiring.moves.inside(!room)}
    />
  );
}

/** The kinds of place by name, for a person who uses the keyboard: they show as the focus comes to them. */
function PlaceKeys({ facts }: { facts: WiringFacts }) {
  const { keys } = facts.words.wiring.place;
  const { moves } = facts.studio.wiring;
  return (
    <span className="hg-wiring-keys">
      {(['wall', 'roof', 'ground'] as const).map((on) => (
        <Pressable
          key={on}
          className="hg-wiring-key"
          accessibilityHint={keys.how}
          onPress={() => moves.placeOn(on)}
        >
          {keys[on]}
        </Pressable>
      ))}
    </span>
  );
}

/**
 * A thing of the wiring in hand (`A6`, `E55` to `E62`): one line that says what this place does to it while the
 * finger drags, and stays open until *Done*. It is not a card: the house behind it is what a person looks at.
 */
export function StudioWiringMove({ facts, view }: { facts: WiringFacts; view: MoveView }) {
  const { studio, words, phone, footRef } = facts;
  const { moves } = studio.wiring;
  const said = words.wiring.place;
  const { glyph, title, tone } = headOf(view, facts);
  const undo = footUndoOf(studio, words.undo, phone && studio.canUndo);
  const { thing, gone, back, guess } = view;
  const asks = thing.of === 'meter' && guess;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-studio-bar hg-wiring-move"
      data-part="wiring-move"
      data-tone={tone ?? undefined}
      aria-label={nameOf(view, facts)}
    >
      <BarSaid
        glyph={<ShellGlyph name={glyph} size="md" tone="current" />}
        line={title}
        under={lineOf(view, facts)}
        {...(tone === 'red' ? { tone: 'danger' as const } : {})}
        acts={
          <>
            <PlaceKeys facts={facts} />
            {undo === null ? null : <StudioFootUndo undo={undo} />}
            <RoomToggle {...{ view, facts }} />
            {back && gone === null ? (
              <Button variant="ghost" size="md" onClick={moves.putBack}>
                {said.back}
              </Button>
            ) : null}
            {gone !== null ? (
              <Button variant="primary" size="md" onClick={moves.putBack}>
                {said.putHere}
              </Button>
            ) : asks ? (
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  moves.meterRight();
                  moves.rest();
                }}
              >
                {said.meterHere}
              </Button>
            ) : (
              <Button variant="primary" size="md" onClick={moves.rest}>
                {words.steel.done}
              </Button>
            )}
          </>
        }
      />
    </section>
  );
}
