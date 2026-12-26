'use client';
import type { ModelRow, OfferView, ShutOffView } from '@raylinea/data/react';
import {
  type WiringChoice,
  WiringChoices,
  type WiringFacts,
  WiringFailed,
} from './StudioWiringCard';
import { OfferOff } from './StudioWiringOfferOff';
import { InverterArt, WiringNote } from './StudioWiringParts';
import { inverterSize } from './wiring-name';

type Few = 'small' | 'more' | `big:${string}`;

/** The inverter that starts with so few, though it is far too big for them. */
const bigOf = ({ none }: OfferView): Extract<ModelRow, { fits: true }> | null =>
  none?.near.find((row): row is Extract<ModelRow, { fits: true }> => row.fits) ?? null;

/** Too few panels for a string: one small inverter under each, a big one, or more panels. */
export function StudioWiringFew({ facts, offer }: { facts: WiringFacts; offer: OfferView }) {
  const { studio, say, words } = facts;
  const { moves } = studio.wiring;
  const { small, offer: said } = words.wiring;
  const big = bigOf(offer);
  const { least, each } = offer.none ?? { least: 0, each: 1 };
  const size = big === null ? null : inverterSize(big, words.wiring, say, big.count);
  const choices: WiringChoice<Few>[] = [
    { key: 'small', title: small.name, line: small.under(each) },
    ...(big === null || size === null
      ? []
      : [
          {
            key: `big:${big.key}` as const,
            title: size,
            line: small.big(offer.panels),
          },
        ]),
    { key: 'more', title: small.more, line: least === 0 ? null : small.moreWhy(least) },
  ];
  return (
    <WiringChoices
      facts={facts}
      part="few"
      title={said.tooFew(offer.panels, least)}
      choices={choices}
      note={<OfferOff {...{ facts, offer }} />}
      pending={offer.working}
      act={(key) => {
        if (key === 'small') return { label: small.use, off: false };
        const label = key === 'more' || size === null ? said.addPanels : said.takeSize(size);
        return { label, off: false };
      }}
      onClose={moves.closeOffer}
      onChoose={(key) => {
        if (key === 'small') moves.use();
        else if (key === 'more') moves.toPanels();
        else if (big !== null) moves.pick({ key: big.key, count: big.count });
      }}
    />
  );
}

/** Each panel must shut off on the roof here: a small part under each, or small inverters that do it. */
export function StudioWiringShutOff({
  facts,
  shutOff,
}: {
  facts: WiringFacts;
  shutOff: ShutOffView;
}) {
  const { moves } = facts.studio.wiring;
  const { part, small } = facts.words.wiring;
  const { parts, swaps, small: model, working, failed } = shutOff;
  const choices: WiringChoice<'parts' | 'small'>[] = [];
  if (parts !== null) {
    const { count } = parts;
    choices.push({ key: 'parts', title: part.shut.parts(count), line: part.shut.why(swaps) });
  }
  if (model !== null) {
    choices.push({
      key: 'small',
      title: small.name,
      line: part.shut.small,
      art: <InverterArt small />,
    });
  }
  return (
    <WiringChoices
      facts={facts}
      part="shut-off"
      title={part.shut.title}
      choices={choices}
      note={
        failed ? (
          <WiringFailed facts={facts} />
        ) : !working && choices.length === 0 ? (
          <WiringNote tone="amber" title={part.shut.none} line={null} />
        ) : null
      }
      pending={working}
      act={(key) => ({ label: key === 'parts' ? part.shut.add : small.use, off: false })}
      onClose={moves.close}
      onChoose={moves.shutOff}
    />
  );
}
