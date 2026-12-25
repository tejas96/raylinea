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
  const { thing, blocked, gone, rain, warns, walkM, lossPercent, loses, thickest } = view;
  const alert = 'alert-triangle';
  // Where it was let go, or where it stands with something else put there since.
  const no = view.refused ?? blocked;
  if (no !== null) return { glyph: alert, title: words.no(no), tone: 'red' };
  if (gone !== null) {
    const of = thing.of === 'all' || thing.of === 'board' ? 'box' : thing.of;
    return { glyph: alert, title: words.gone(of, gone), tone: 'red' };
  }
  if (rain) return { glyph: alert, title: words.rain, tone: 'red' };
  if (warns.includes('way_out')) return { glyph: alert, title: words.wayOut, tone: 'amber' };
  if (loses && lossPercent !== null) {
    const title = words.loses(facts.say.percent(lossPercent), thickest);
    return { glyph: alert, title, tone: 'amber' };
  }
  // The sun shortens its life, and a narrow way only slows its repair.
  if (view.full) return null;
  return warns.includes('walk')
    ? { glyph: alert, title: words.walk(facts.say.metres(walkM)), tone: 'amber' }
    : null;
}

/** What it is, for one that no sun warms: the meter, a board, the electrical panel. */
function nameOf({ thing, count, nth }: MoveView, facts: WiringFacts): TranslatedText {
  const { what } = facts.words.wiring.place;
  if (thing.of === 'all') return what.all(count);
  if (thing.of === 'meter') return what.meter;
  if (thing.of === 'joins') return what.joins;
  if (thing.of === 'battery') return what.battery;
  return thing.of === 'box' ? what.box(nth) : what.board(thing.board.kind, facts.say);
}

const isMeter = (thing: MoveView['thing']): boolean =>
  thing.of === 'meter' || (thing.of === 'board' && thing.board.kind === 'solar_meter');

/** The first line: what is wrong, else the sun a day on it, else what is in hand. */
function headOf(view: MoveView, facts: WiringFacts): Said {
  const words = facts.words.wiring.place;
  const { thing, hours, room, guess, full } = view;
  const wrong = wrongOf(view, facts);
  if (wrong !== null) return wrong;
  if (thing.of === 'meter' && guess) {
    return { glyph: 'meter', title: words.meterWhere, tone: null };
  }
  const warms = thing.of === 'box' || thing.of === 'all' || thing.of === 'battery';
  if (!warms) {
    return {
      glyph: isMeter(thing) ? 'meter' : 'box',
      title: nameOf(view, facts),
      tone: null,
    };
  }
  const title = words.sun(hours, room, full);
  return { glyph: room ? 'house' : 'sun', title, tone: full ? 'amber' : null };
}

/** What may stand in a room, or in a small one of its own. */
const hasRoom = ({ of }: MoveView['thing']): boolean => of === 'box' || of === 'battery';

/** The kind of place it stands on. A small room of its own needs air; a room of the house is no bedroom. */
function whereOf(
  { room, thing }: MoveView,
  on: NonNullable<MoveView['on']>,
  facts: WiringFacts,
): TranslatedText {
  const words = facts.words.wiring.place;
  if (!room || !hasRoom(thing)) return words.on(on);
  if (on === 'ground') return words.hut;
  return thing.of === 'battery' ? words.batteryRoom : words.bedroom;
}

/** What the line asks of the person who holds it; `null` once it hangs where they put it. */
function askOf(view: MoveView, words: WiringFacts['words']['wiring']['place']) {
  const { gone, thing } = view;
  // It stays where it is: a good place, but for one that is itself gone or taken.
  const good = gone === null && view.blocked === null;
  if (view.refused !== null && good) return words.stays(thing.of === 'all');
  if (gone !== null && view.blue) return words.goneWhy;
  if (gone !== null || view.blocked !== null) return words.how;
  if (thing.of === 'meter' && view.guess) return words.meterGuess;
  if (thing.of === 'all' && !view.back) return words.howAll(view.count);
  // Until it moves the line says how; what its place costs is in the card it came from.
  return view.still ? words.how : null;
}

/** The second line: where it stands with its cable, what a refused place means, or how to move it. */
function lineOf(view: MoveView, facts: WiringFacts): TranslatedText {
  const words = facts.words.wiring.place;
  const { say } = facts;
  const { on, thing, metres, lossPercent, count } = view;
  const asks = askOf(view, words);
  if (on === null) return thing.of === 'meter' && asks !== null ? asks : words.howNew;
  if (asks !== null) return asks;
  if (view.unbent) return words.unbent;
  if (view.tip != null) return words.tip(view.tip);
  const where = whereOf(view, on, facts);
  return words.stands(
    thing.of === 'all' ? words.allOn(count, where) : where,
    metres === null ? null : say.metres(metres),
    lossPercent === null ? null : say.percent(lossPercent),
  );
}

/** *Inside* or *Outside*: a wall has a room behind it, and a small room may stand on the ground. */
function RoomToggle({ view, facts }: { view: MoveView; facts: WiringFacts }) {
  const words = facts.words.wiring.place;
  const { room } = view;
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
  const { thing, back, guess, blue: inBlue } = view;
  const asks = thing.of === 'meter' && guess;
  const turns = hasRoom(thing) && view.on !== null && view.on !== 'roof';
  const acts = [undo !== null, turns, back && !inBlue].filter(Boolean).length;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-studio-bar hg-wiring-move"
      data-part="wiring-move"
      data-tone={tone ?? undefined}
      data-row={acts > 1}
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
            {turns ? <RoomToggle {...{ view, facts }} /> : null}
            {back && !inBlue ? (
              <WiringAct glyph="retry" label={said.back} onPress={moves.putBack} />
            ) : null}
            {/* The new place shows in blue: one press puts it there. */}
            {inBlue ? (
              <>
                <Button variant="secondary" size="md" onClick={moves.rest}>
                  {said.later}
                </Button>
                <Button variant="primary" size="md" onClick={moves.putBack}>
                  {said.putHere}
                </Button>
              </>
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
