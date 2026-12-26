'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { FreeView, PlaceView, RenewView, StringChip, StringRow } from '@raylinea/data/react';
import { Button, Pressable, ShellGlyph } from '@raylinea/ui';
import {
  WiringCard,
  type WiringChoice,
  WiringChoices,
  type WiringFacts,
  WiringFailed,
} from './StudioWiringCard';
import { StringDot, StringPill, WiringAct, WiringNote, WiringRow } from './StudioWiringParts';
import { batteriesSaid, notSharedSaid } from './wiring-name';

/** A string in the list of all: its panels, where it ends and its cable; a press opens it and the view goes to it. */
function StringLine({ row, facts }: { row: StringRow; facts: WiringFacts }) {
  const { say } = facts;
  const { string, small } = facts.words.wiring;
  const { tone, where } = row;
  const at = where === null ? small.line(row.nth, row.phase) : string.where(where.box, where.input);
  return (
    <WiringRow
      lead={<StringDot nth={row.nth} size="lg" />}
      title={string.panels(row.panels)}
      line={string.list.row(at, row.metres === null ? null : say.metres(row.metres))}
      tone={tone}
      end={
        <ShellGlyph
          name={tone === null ? 'chevron-right' : 'alert-triangle'}
          size="sm"
          tone="current"
        />
      }
      onPress={() => facts.studio.wiring.moves.openString(row.id)}
    />
  );
}

/** "3 strings", "6 lines" of small inverters, or both of them. */
export function stringsAndLines(
  strings: number,
  lines: number,
  { bar, small }: WiringFacts['words']['wiring'],
): TranslatedText {
  if (lines === 0) return bar.line(strings, null);
  return strings === 0
    ? small.plain(lines)
    : small.both(bar.line(strings, null), small.plain(lines));
}

/** Every string, the ones that need a look first; its foot asks for a new wiring. */
export function StudioWiringStrings({
  facts,
  strings,
  free,
  small,
}: {
  facts: WiringFacts;
  strings: readonly StringRow[];
  free: number;
  /** Small inverters alone stand: with no inverter to open, their battery opens from here. */
  small: boolean;
}) {
  const { moves, editable, notShared } = facts.studio.wiring;
  const words = facts.words.wiring;
  const all = strings.reduce((sum, { panels }) => sum + panels, 0);
  const lines = strings.filter(({ where }) => where === null).length;
  const own = strings.length - lines;
  return (
    <WiringCard
      facts={facts}
      part="strings"
      title={stringsAndLines(own, lines, words)}
      sub={free > 0 ? words.bar.free(free) : words.string.list.allOn(all, { strings: own, lines })}
      onClose={moves.close}
      foot={
        editable
          ? {
              tools: small ? (
                <WiringAct
                  glyph="battery"
                  label={words.battery.open}
                  onPress={() => moves.openBattery(null)}
                />
              ) : null,
              act: (
                <Button variant="secondary" size="md" onClick={moves.renew}>
                  {words.offer.renew.newWiring}
                </Button>
              ),
            }
          : null
      }
    >
      {notShared === 'failed' ? <WiringFailed facts={facts} /> : null}
      {notShared === null || notShared === 'failed' ? null : (
        <WiringNote tone="info" title={notSharedSaid(notShared, words)} line={null} />
      )}
      <ul className="hg-wiring-list">
        {strings.map((row) => (
          <StringLine key={row.id} {...{ row, facts }} />
        ))}
      </ul>
    </WiringCard>
  );
}

/** Past this many dots a card names their number alone. */
const DOTS_MOST = 8;

/** The strings a choice is about, by their numbers. */
const StringDots = ({ strings }: { strings: readonly StringChip[] }) =>
  strings.length > DOTS_MOST ? null : (
    <span className="hg-string-dots">
      {strings.map(({ id, nth }) => (
        <StringDot key={id} nth={nth} />
      ))}
    </span>
  );

/** Strings a person made by hand stand, and a new wiring would take them: which of them stay. */
export function StudioWiringRenew({
  facts,
  strings,
  stay,
  lost,
  batteries,
}: { facts: WiringFacts } & RenewView) {
  const { moves } = facts.studio.wiring;
  const { renew } = facts.words.wiring.offer;
  const own = strings.length;
  const all = batteriesSaid(batteries.all, facts);
  if (stay.length === 0) {
    return (
      <WiringCard
        facts={facts}
        part="renew"
        title={own === 0 ? renew.battery(all) : renew.title(own)}
        undo={false}
        onClose={moves.close}
        foot={{
          act: (
            <Button variant="primary" size="md" onClick={() => moves.renewKeep(false)}>
              {own === 0 ? renew.goOn : renew.all}
            </Button>
          ),
        }}
      >
        <WiringNote
          tone="info"
          glyph="undo"
          title={own === 0 ? renew.back : renew.allWhy(all)}
          line={null}
        />
      </WiringCard>
    );
  }
  const choices: readonly WiringChoice<'keep' | 'all'>[] = [
    {
      key: 'keep',
      title: renew.keep(stay.length),
      line: renew.keepWhy(batteriesSaid(batteries.keep, facts), own - stay.length, lost),
      art: <StringDots strings={stay} />,
    },
    { key: 'all', title: renew.all, line: renew.allWhy(all) },
  ];
  return (
    <WiringChoices
      facts={facts}
      choices={choices}
      part="renew"
      title={renew.title(own)}
      onClose={moves.close}
      onChoose={(key) => moves.renewKeep(key === 'keep')}
    />
  );
}

type FreeWay = 'join' | 'empty' | 'more' | 'bigger' | 'small' | 'leave' | 'away';

/** Another inverter, or one that stands, puts all of them to work. */
const boxWorks = ({ empty, one, bigger, small, panels }: FreeView): boolean =>
  empty?.panels === panels || one !== null || bigger !== null || small !== null;

/** The ways that put free panels to work, or leave them, the best one first. */
function waysOf(free: FreeView, facts: WiringFacts): readonly WiringChoice<FreeWay>[] {
  const { say } = facts;
  const { free: words } = facts.words.wiring.string;
  const { small: under } = facts.words.wiring;
  const { join, empty, one, bigger, small, panels, all, count, stay, stayKw } = free;
  const ways: WiringChoice<FreeWay>[] = [];
  if (empty !== null) {
    const { nth } = empty;
    ways.push({ key: 'empty', title: words.empty(nth), line: words.emptyWhy(empty.panels) });
  }
  if (join !== null) {
    const more = join.moreM === null ? null : say.metres(join.moreM);
    ways.push({
      key: 'join',
      title: words.join(panels),
      line: words.joinTo(panels, join.nth, more),
    });
  }
  // One lead does it: another inverter is no question then.
  if (join === null && one !== null) {
    ways.push({ key: 'more', title: words.more, line: words.moreWhy(count + 1, all) });
  }
  if (join === null && bigger !== null) {
    const size = bigger.kw === null ? bigger.model : say.kw(bigger.kw);
    ways.push({ key: 'bigger', title: words.bigger, line: words.biggerWhy(size, all) });
  }
  if (small !== null) ways.push({ key: 'small', title: under.name, line: under.free });
  ways.push({ key: 'leave', title: words.leave(panels), line: words.leaveWhy(panels) });
  // Taking panels off the roof is not offered where another inverter puts them to work, and never picked before.
  if (stay > 0 && (join !== null || !boxWorks(free))) {
    ways.push({
      key: 'away',
      title: words.away(panels),
      line: words.awayWhy(stay, say.kw(stayKw)),
    });
  }
  return ways;
}

/** Panels on no string: they make no power until one of these is picked. */
export function StudioWiringFree({ facts, free }: { facts: WiringFacts; free: FreeView }) {
  const { moves } = facts.studio.wiring;
  const words = facts.words.wiring;
  return (
    <WiringChoices
      facts={facts}
      part="free"
      title={words.bar.free(free.panels)}
      choices={waysOf(free, facts)}
      pending={free.working}
      note={free.failed ? <WiringFailed facts={facts} /> : null}
      act={(key) => (key === 'small' ? { label: words.small.use, off: false } : null)}
      onClose={moves.close}
      onChoose={moves.freePut}
    />
  );
}

/**
 * A free place of an input: the strings that could come to it, and the panels that would make a new
 * one. One that does not fit there is dim and says why; a tap on the roof does the same.
 */
export function StudioWiringPlace({ facts, place }: { facts: WiringFacts; place: PlaceView }) {
  const { moves } = facts.studio.wiring;
  const words = facts.words.wiring.string;
  const { strings, fresh, box, input } = place;
  return (
    <WiringCard
      facts={facts}
      part="place"
      title={words.room.title(box, input)}
      onClose={moves.close}
      foot={{ hint: words.room.how }}
    >
      <div className="hg-wiring-chips">
        {strings.map((chip) => (
          <Pressable
            key={chip.id}
            className="hg-wiring-chip"
            disabled={chip.refused !== null}
            onPress={() => moves.take(chip.id)}
          >
            <StringPill chip={chip} />
            <small>
              {chip.refused !== null
                ? words.room.refused(chip.refused)
                : chip.now === null
                  ? words.room.after(chip.after)
                  : words.where(null, chip.now)}
            </small>
          </Pressable>
        ))}
        {fresh === null ? null : (
          <Pressable className="hg-wiring-chip hg-wiring-chip-free" onPress={moves.makeHere}>
            <span className="hg-string-pill">
              <ShellGlyph name="plus" size="sm" tone="current" />
              <b>{fresh}</b>
            </span>
            <small>{words.room.fresh}</small>
          </Pressable>
        )}
      </div>
      {strings.length === 0 && fresh === null ? (
        <WiringNote tone="info" title={words.room.bring(input)} line={null} />
      ) : null}
    </WiringCard>
  );
}
