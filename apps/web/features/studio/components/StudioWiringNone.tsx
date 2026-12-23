'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { ModelRow, OfferView } from '@raylinea/data/react';
import { Button } from '@raylinea/ui';
import { WiringCard, type WiringFacts } from './StudioWiringCard';
import { InverterArt, WiringRow } from './StudioWiringParts';
import { inverterName } from './wiring-name';

export interface OfferFacts {
  readonly facts: WiringFacts;
  readonly offer: OfferView;
  /** The catalog's own form for an inverter; `null` for a role that may not add one. */
  readonly onAdd: (() => void) | null;
}

const ALL_PHASES = 3;

/** What one of them would do here. */
function lineOf(row: ModelRow, panels: number, { models }: WiringFacts['words']['wiring']) {
  if (!row.fits) return models.why(row.why);
  if (row.load === 'over') return models.over;
  if (row.left > 0) return models.most(panels - row.left, panels);
  return models.sized(models.takesAll(panels), row.load);
}

/** One of the nearest inverters: why it does not carry the whole roof, or how many of it do. */
function NearRow({ row, facts, panels }: { row: ModelRow; facts: WiringFacts; panels: number }) {
  const { words, say, studio } = facts;
  const { offer } = words.wiring;
  return (
    <WiringRow
      lead={<InverterArt />}
      title={inverterName(row, words.wiring, say)}
      line={lineOf(row, panels, words.wiring)}
      end={
        row.fits ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => studio.wiring.moves.pick({ key: row.key, count: row.count })}
          >
            {row.left > 0 ? offer.takePanels(panels - row.left) : offer.takeCount(row.count)}
          </Button>
        ) : null
      }
    />
  );
}

/** No inverter of the catalog carries this roof: the nearest ones, and what each would do (`E36`). */
export function NoneFits({ facts, offer, onAdd }: OfferFacts) {
  const { words, studio } = facts;
  const said = words.wiring.offer;
  const near = offer.none?.near ?? [];
  const takesAll = near.some((row) => row.fits && row.left === 0);
  return (
    <WiringCard
      facts={facts}
      part="none"
      title={said.noneFits(offer.panels, takesAll)}
      undo={false}
      onClose={studio.wiring.moves.closeOffer}
      foot={{
        hint: onAdd === null ? said.askOwner : null,
        act:
          onAdd === null ? null : (
            <Button variant="secondary" size="md" onClick={onAdd}>
              {said.addAnother}
            </Button>
          ),
      }}
    >
      <ul className="hg-wiring-list">
        {near.map((row) => (
          <NearRow key={row.key} {...{ row, facts }} panels={offer.panels} />
        ))}
      </ul>
    </WiringCard>
  );
}

/** Why there is nothing to offer, in two lines, and the one way on. */
export function noticeOf({ facts, offer, onAdd }: OfferFacts): {
  readonly title: TranslatedText;
  readonly line: TranslatedText;
  readonly act: { readonly label: TranslatedText; readonly onPress: () => void } | null;
} | null {
  const { moves } = facts.studio.wiring;
  const said = facts.words.wiring.offer;
  const again = { label: facts.words.tryAgain, onPress: moves.retry };
  if (offer.state === 'failed') return { title: said.failed, line: said.failedWhy, act: again };
  if (offer.state === 'no_air') {
    const act = { label: said.typeIt, onPress: () => moves.openNumber({ of: 'cold' }) };
    return { title: said.noAir, line: said.noAirWhy, act };
  }
  if (offer.alone !== null && offer.none?.why === 'no_model') {
    const { back, none, noneWhy } = facts.words.wiring.battery.alone;
    const act = { label: back, onPress: () => moves.offGrid(false) };
    return { title: none, line: noneWhy, act };
  }
  if (offer.state === 'few') return null;
  switch (offer.none?.why) {
    case 'no_model': {
      const act = onAdd === null ? null : { label: said.addYours, onPress: onAdd };
      // Someone who may not add an inverter is told who can.
      return { title: said.empty, line: act === null ? said.askOwner : said.emptyWhy, act };
    }
    case 'too_few':
      return {
        title: said.tooFew(offer.panels, offer.none.least),
        line: said.tooFewWhy(offer.none.least, offer.none.oneWay),
        act: { label: said.addPanels, onPress: moves.toPanels },
      };
    case 'no_place':
      return {
        title: said.noPlace,
        line: said.noPlaceWhy,
        act: { label: said.toRoof, onPress: moves.toRoof },
      };
    case 'full':
      return {
        title: said.full,
        line: said.fullWhy,
        act: { label: said.all, onPress: () => moves.openModels(null) },
      };
    case 'one_phase': {
      // Here no rule names the most a 1-phase meter takes: with one, its own card asks (`E07`).
      const { phases } = facts.words.wiring.meter;
      const act = { label: phases.three, onPress: () => moves.phase(ALL_PHASES) };
      return { title: said.onePhase, line: phases.threeWhy(offer.panels), act };
    }
    // The nearest inverters are a card of their own (`NoneFits`).
    case 'none_fits':
    case undefined:
      return null;
  }
}
