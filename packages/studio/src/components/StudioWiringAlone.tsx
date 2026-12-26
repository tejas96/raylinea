'use client';
import type { AloneView, OfferView } from '@raylinea/data/react';
import { AllBatteries, batteryChoices, batteryKey, RoomNote } from './StudioWiringBattery';
import { WiringChoices, type WiringFacts } from './StudioWiringCard';
import { OfferOff } from './StudioWiringOfferOff';
import { WiringAct, WiringNote } from './StudioWiringParts';
import { inverterName } from './wiring-name';

/** The batteries of an offer with no meter (`E42`): how long each holds the house, and what it gives at most. */
function aloneChoices(alone: AloneView, facts: WiringFacts) {
  const { moves } = facts.studio.wiring;
  const { none, noneWhy } = facts.words.wiring.battery.alone;
  const picked = alone.tiles.find((tile) => tile.picked);
  const nothing = !alone.coming && !alone.failed && alone.tiles.length === 0;
  return {
    choices: batteryChoices(alone.tiles, facts, true),
    now: picked === undefined ? null : batteryKey(picked),
    onPick: (key: string) => {
      const tile = alone.tiles.find((each) => batteryKey(each) === key);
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
}: {
  readonly facts: WiringFacts;
  readonly offer: OfferView;
  readonly alone: AloneView;
}) {
  const { studio, words, say } = facts;
  const { moves } = studio.wiring;
  const { battery, offer: said, bar, marks } = words.wiring;
  const { figures } = offer;
  const picked = offer.tiles.find((tile) => tile.picked);
  const { note, ...tiles } = aloneChoices(alone, facts);
  return (
    <WiringChoices
      facts={facts}
      part="alone"
      title={battery.alone.title}
      {...tiles}
      note={
        <>
          <OfferOff {...{ facts, offer }} />
          {note}
        </>
      }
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
