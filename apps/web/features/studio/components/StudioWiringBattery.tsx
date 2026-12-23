'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type {
  AloneView,
  BatteriesView,
  BatteryCardView,
  BatteryTile,
  HybridView,
  OfferView,
} from '@raylinea/data/react';
import { ShellGlyph } from '@raylinea/ui';
import {
  WiringCard,
  type WiringChoice,
  type WiringChoiceAct,
  WiringChoices,
  type WiringFacts,
} from './StudioWiringCard';
import { WiringAct, WiringNote, WiringRow } from './StudioWiringParts';
import { inverterName } from './wiring-name';

type Facts = { readonly facts: WiringFacts };

/** Its size, or its model where its datasheet gives none. */
const sizeOf = ({ kwh, model }: BatteryTile, { say }: WiringFacts): string =>
  kwh === null ? model : say.kwh(kwh);

/** What still runs with it in a power cut. */
function runsOf(
  { backup, kwh }: BatteryTile,
  { say, words }: WiringFacts,
  { same, alone }: { readonly same: boolean; readonly alone: boolean },
): TranslatedText {
  const said = words.wiring.battery;
  if (backup === null) return kwh === null ? said.noSize : said.noBackup;
  return said.runs(backup, same, alone ? say.kw(backup.kw) : null);
}

const keyOf = ({ pick }: BatteryTile): string => `${pick.key}:${pick.count}`;

/** Each battery, or so many of one: its size, and what they do when the power goes. */
function choicesOf(
  tiles: readonly BatteryTile[],
  facts: WiringFacts,
  alone: boolean,
): readonly WiringChoice<string>[] {
  const [first] = tiles;
  // Of two different ones a person must know which is which.
  const named = tiles.some(({ pick }) => pick.key !== first?.pick.key);
  return tiles.map((tile) => {
    const size = sizeOf(tile, facts);
    return {
      key: keyOf(tile),
      title: facts.words.wiring.bar.many(1, named ? `${tile.brand} ${size}` : size),
      line: runsOf(tile, facts, { same: tile !== first && first?.backup != null, alone }),
    };
  });
}

/** Why the yes cannot be pressed yet, or that the battery could not be worked out. */
function RoomNote({ facts, room, failed }: Facts & Pick<BatteryCardView, 'room' | 'failed'>) {
  const { battery } = facts.words.wiring;
  if (failed) {
    return (
      <WiringNote
        tone="amber"
        title={battery.failed}
        line={battery.failedWhy}
        onPress={facts.studio.wiring.moves.retry}
      />
    );
  }
  return room === 'none' ? <WiringNote tone="amber" title={battery.noRoom} line={null} /> : null;
}

/** *All batteries*, where there are more than the card shows. */
export const AllBatteries = ({ facts, of }: Facts & { of: Pick<AloneView, 'more'> }) =>
  of.more ? (
    <WiringAct
      glyph="search"
      label={facts.words.wiring.battery.all}
      onPress={facts.studio.wiring.moves.openBatteries}
    />
  ) : null;

/** The button of the battery card: what it does with the one picked, and whether it may yet. */
function batteryAct({ facts, battery }: Facts & { battery: BatteryCardView }): WiringChoiceAct {
  const said = facts.words.wiring.battery;
  const { tiles, without, has, room } = battery;
  const picked = without ? undefined : tiles.find((tile) => tile.picked);
  if (without && has) return { label: said.take, off: false };
  if (picked === undefined) return { label: has ? said.change(null) : said.add(null), off: true };
  const size = picked.kwh === null ? null : facts.say.kwh(picked.kwh);
  return {
    label: has ? said.change(size) : said.add(size),
    // Nothing to say yes to: the one that stands is picked, or no place is found for it yet.
    off: (has && picked === tiles[0]) || (!picked.needs && room !== 'found'),
  };
}

/** What stays beside it: the inverter that stands, or the small ones. */
function staysOf({ box, inverterKw }: BatteryCardView, { say }: WiringFacts) {
  if (box === null) return 'small';
  return inverterKw === null ? null : { kw: say.kw(inverterKw) };
}

/** What still runs when the power goes (`T-M05-006`, `E11`): no battery, or one of two sizes. */
export function StudioWiringBattery({ facts, battery }: Facts & { battery: BatteryCardView }) {
  const { studio, words } = facts;
  const { moves } = studio.wiring;
  const said = words.wiring.battery;
  const { tiles, without, room, failed, coming } = battery;
  const picked = without ? undefined : tiles.find((tile) => tile.picked);
  const none: WiringChoice<string> = { key: 'none', title: said.none, line: said.dark };
  return (
    <WiringChoices
      facts={facts}
      part="battery"
      title={said.title(battery.nth)}
      choices={[none, ...choicesOf(tiles, facts, false)]}
      now={without ? 'none' : picked === undefined ? null : keyOf(picked)}
      onPick={(key) => {
        const tile = tiles.find((each) => keyOf(each) === key);
        moves.battery(tile ?? 'none');
      }}
      hint={
        picked === undefined
          ? null
          : said.hint(staysOf(battery, facts), picked.backup?.sunOff === true, battery.brings)
      }
      note={
        <>
          {!coming && !failed && battery.all === 0 ? (
            <WiringNote tone="info" title={said.noneFits} line={null} />
          ) : null}
          <RoomNote {...{ facts, room, failed }} />
        </>
      }
      tools={<AllBatteries facts={facts} of={battery} />}
      act={batteryAct({ facts, battery })}
      pending={
        !failed &&
        (coming ||
          (picked !== undefined &&
            // The one that stands is not placed again.
            !(battery.has && picked === tiles[0]) &&
            !picked.needs &&
            room === 'coming'))
      }
      onClose={moves.close}
      onChoose={moves.batteryUse}
    />
  );
}

/** Every battery of the catalog that can be used here, those that go with the inverter that stands first. */
export function StudioWiringBatteries({ facts, batteries }: Facts & { batteries: BatteriesView }) {
  const { studio, words } = facts;
  const said = words.wiring.battery;
  return (
    <WiringCard
      facts={facts}
      part="batteries"
      title={said.all}
      undo={false}
      busy={batteries.rows === null && !batteries.failed}
      onClose={studio.wiring.moves.close}
    >
      <RoomNote facts={facts} room="found" failed={batteries.failed} />
      <ul className="hg-wiring-list">
        {(batteries.rows ?? []).map((tile) => (
          <WiringRow
            key={keyOf(tile)}
            lead={<ShellGlyph name="battery" size="lg" tone="current" />}
            title={words.wiring.bar.many(1, `${tile.brand} ${sizeOf(tile, facts)}`)}
            line={tile.needs ? said.needs : runsOf(tile, facts, { same: false, alone: false })}
            end={tile.picked ? <ShellGlyph name="check" size="md" tone="current" /> : null}
            onPress={() => studio.wiring.moves.battery(tile)}
          />
        ))}
      </ul>
    </WiringCard>
  );
}

/** The battery picked needs an inverter with a port for it (`E33`): that one, or another battery. */
export function StudioWiringHybrid({ facts, hybrid }: Facts & { hybrid: HybridView }) {
  const { studio, say, words } = facts;
  const { moves } = studio.wiring;
  const said = words.wiring.battery.hybrid;
  const { battery, hybrid: model, inverterKw, panels, strings, refused, room, failed } = hybrid;
  const kw = model.kw === null ? model.model : say.kw(model.kw);
  const own = battery.backup === null ? null : say.kw(battery.backup.kw);
  const choices: WiringChoice<'use' | 'other'>[] = [
    { key: 'use', title: said.size(kw), line: said.holds(own) },
  ];
  if (hybrid.other) {
    choices.push({
      key: 'other',
      title: said.other,
      line: inverterKw === null ? null : said.otherWhy(say.kw(inverterKw)),
    });
  }
  const stays = panels === null || strings === null ? null : said.stay(panels, strings);
  return (
    <WiringChoices
      facts={facts}
      part="hybrid"
      title={said.title}
      choices={choices}
      hint={refused ? said.refused : stays}
      note={<RoomNote {...{ facts, room, failed }} />}
      act={(key) =>
        key === 'use'
          ? { label: said.use, off: refused || panels === null || room !== 'found' }
          : { label: said.other, off: false }
      }
      onClose={moves.close}
      onChoose={(key) => (key === 'use' ? moves.batteryUse() : moves.openBatteries())}
    />
  );
}

/** The batteries of an offer with no meter (`E42`): how long each holds the house, and what it gives at most. */
function aloneChoices(alone: AloneView, facts: WiringFacts) {
  const { moves } = facts.studio.wiring;
  const { none, noneWhy } = facts.words.wiring.battery.alone;
  const picked = alone.tiles.find((tile) => tile.picked);
  const nothing = !alone.coming && !alone.failed && alone.tiles.length === 0;
  return {
    choices: choicesOf(alone.tiles, facts, true),
    now: picked === undefined ? null : keyOf(picked),
    onPick: (key: string) => {
      const tile = alone.tiles.find((each) => keyOf(each) === key);
      if (tile !== undefined) moves.battery(tile);
    },
    note: nothing ? (
      <WiringNote tone="amber" title={none} line={noneWhy} />
    ) : (
      <RoomNote facts={facts} room={alone.room} failed={alone.failed} />
    ),
  };
}

/** No line comes to the house (`E42`): which battery runs it, and the wiring that fills it. */
export function AloneCard({
  facts,
  offer,
  alone,
}: Facts & { readonly offer: OfferView; readonly alone: AloneView }) {
  const { studio, words, say } = facts;
  const { moves } = studio.wiring;
  const { battery, offer: said, bar, marks } = words.wiring;
  const { figures } = offer;
  const picked = offer.tiles.find((tile) => tile.picked);
  const tiles = aloneChoices(alone, facts);
  return (
    <WiringChoices
      facts={facts}
      part="alone"
      title={battery.alone.title}
      {...tiles}
      hint={
        figures === null || picked === undefined
          ? null
          : battery.alone.hint(
              inverterName(picked, words.wiring, say, picked.count),
              marks.panels(offer.panels),
              bar.line(figures.strings, null),
            )
      }
      tools={
        <>
          <WiringAct
            glyph="meter"
            label={battery.alone.back}
            onPress={() => moves.offGrid(false)}
          />
          <AllBatteries facts={facts} of={alone} />
        </>
      }
      act={{ label: said.use, off: offer.state !== 'offered' || alone.room !== 'found' }}
      pending={offer.working}
      onClose={moves.closeOffer}
      onChoose={moves.use}
    />
  );
}
