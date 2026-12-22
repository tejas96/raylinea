'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { ModelRow, OfferFigures, OfferTile, OfferView } from '@raylinea/data/react';
import { Button, Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { useRef } from 'react';
import { radioWalk } from '../hooks/radio-walk';
import { StudioPanelsNotice } from './StudioPanelsNotice';
import { WiringCard, type WiringFacts } from './StudioWiringCard';
import { InverterArt, WiringNote, WiringRow } from './StudioWiringParts';
import { inverterName, inverterSize } from './wiring-name';

interface OfferFacts {
  readonly facts: WiringFacts;
  readonly offer: OfferView;
  /** The catalog's own form for an inverter; `null` for a role that may not add one. */
  readonly onAdd: (() => void) | null;
}

/** One inverter, or so many, that carry the roof. */
function Tile({
  tile,
  facts,
  tabbable,
  onKey,
}: {
  tile: OfferTile;
  facts: WiringFacts;
  tabbable: boolean;
  onKey: (key: string) => boolean;
}) {
  const { studio, say } = facts;
  const words = facts.words.wiring;
  return (
    <Pressable
      className="hg-wiring-tile"
      accessibilityRole="radio"
      accessibilityState={{ checked: tile.picked }}
      focusGroup={{ tabbable, onKey }}
      onPress={() => studio.wiring.moves.pick(tile.pick)}
    >
      <InverterArt count={tile.count} />
      <span className="hg-wiring-said">
        <b>{inverterSize(tile, words, say, tile.count)}</b>
        <small>{tile.brand}</small>
      </span>
      <span className="hg-wiring-why" data-tag={tile.why !== 'half' && tile.why !== 'most'}>
        {words.offer.why(tile.why)}
      </span>
    </Pressable>
  );
}

const BONES = ['best', 'spare'] as const;

/** The inverters to pick from; their places stand, quiet, until the first answer is in. */
function Tiles({ facts, offer }: OfferFacts) {
  const words = facts.words.wiring.offer;
  const { moves } = facts.studio.wiring;
  const row = useRef<HTMLDivElement>(null);
  const waits = offer.state === 'coming' && offer.tiles.length === 0;
  const walk = radioWalk(
    row,
    offer.tiles.map(
      ({ pick }) =>
        () =>
          moves.pick(pick),
    ),
  );
  const stop = Math.max(
    0,
    offer.tiles.findIndex(({ picked }) => picked),
  );
  return (
    <div
      ref={row}
      className="hg-wiring-tiles"
      role="radiogroup"
      aria-label={words.title(offer.panels)}
      data-count={waits ? BONES.length : offer.tiles.length}
    >
      {waits
        ? BONES.map((bone) => (
            <span key={bone} className="hg-wiring-tile">
              <span className="hg-panel-bone hg-wiring-art-bone" />
              <span className="hg-wiring-said">
                <span className="hg-panel-bone" />
                <span className="hg-panel-bone" data-short />
              </span>
            </span>
          ))
        : offer.tiles.map((tile, i) => (
            <Tile
              key={`${tile.brand}:${tile.model}:${tile.count}`}
              {...{ tile, facts }}
              tabbable={i === stop}
              onKey={walk(i)}
            />
          ))}
      {facts.phone ? null : (
        <Pressable
          className="hg-wiring-tile hg-wiring-tile-all"
          onPress={() => moves.openModels(null)}
        >
          <ShellGlyph name="search" size="lg" tone="current" />
          <span className="hg-wiring-said">
            <b>{words.all}</b>
            <small>{words.inCatalog(offer.all)}</small>
          </span>
        </Pressable>
      )}
    </div>
  );
}

/** The four numbers from the sun to the meter: how many panels, strings, inverters, and the meter's phases. */
function Figures({ facts, offer, figures }: OfferFacts & { figures: OfferFigures }) {
  const { words, say, studio } = facts;
  const { offer: said, bar, meter } = words.wiring;
  const { moves } = studio.wiring;
  const picked = offer.tiles.find((tile) => tile.picked);
  const strings = bar.line(figures.strings, null);
  const inverter =
    picked === undefined
      ? say.kw(figures.acKw)
      : inverterSize(picked, words.wiring, say, picked.count);
  const phase =
    figures.phases === null ? said.phaseMaybe : figures.phases === 1 ? meter.one : meter.three;
  const line: readonly (readonly [ShellGlyphName, string])[] = [
    ['sun', say.kw(figures.panelKw)],
    ['string', strings],
    ['inverter', inverter],
    ['meter', phase],
  ];
  const asks = figures.phases === null;
  return (
    <Pressable
      className="hg-wiring-flow"
      accessibilityLabel={
        asks
          ? said.phaseAsk
          : said.figures({ panels: say.kw(figures.panelKw), strings, inverter, phase })
      }
      accessibilityState={{ busy: offer.working }}
      onPress={asks ? moves.phaseAsk : moves.openChecks}
    >
      {line.map(([glyph, value]) => (
        <span key={glyph} className="hg-wiring-flow-stop">
          <ShellGlyph name={glyph} size="md" tone="current" />
          <b>{value}</b>
        </span>
      ))}
      <ShellGlyph name="chevron-right" size="sm" tone="current" />
    </Pressable>
  );
}

/** What stands at the offer's foot in small: what comes off with the yes, what stays until it, or who signs. */
function hintOf({ off, over }: OfferView, words: WiringFacts['words']['wiring']['offer']) {
  if (off > 0) return words.fewer(off);
  return over ? words.over : words.engineer;
}

/** The whole wiring offered, with one yes (`A1`): while it is worked out its places stand quiet (`E19`). */
function OfferCard(props: OfferFacts) {
  const { facts, offer } = props;
  const { studio, words, phone, say } = facts;
  const { moves } = studio.wiring;
  const said = words.wiring.offer;
  const { note, figures } = offer;
  const noted =
    note === null
      ? null
      : words.wiring.fault.said(note.fault, offer.tiles.find((t) => t.picked)?.count ?? 1, say);
  return (
    <WiringCard
      facts={facts}
      part="offer"
      title={said.title(offer.panels)}
      wide
      undo={false}
      busy={offer.working}
      onClose={moves.closeOffer}
      foot={{
        hint: hintOf(offer, said),
        act: (
          <>
            {phone ? (
              <Button variant="secondary" size="md" onClick={() => moves.openModels(null)}>
                {said.all}
              </Button>
            ) : null}
            <Button
              variant="primary"
              size="md"
              disabled={offer.state !== 'offered' || offer.working}
              onClick={moves.use}
            >
              {said.use}
            </Button>
          </>
        ),
      }}
    >
      <Tiles {...props} />
      {figures === null ? (
        <span className="hg-panel-bone hg-wiring-flow-bone" />
      ) : (
        <Figures {...props} figures={figures} />
      )}
      {note === null || noted === null ? null : (
        <WiringNote
          tone={note.tone}
          title={noted.title}
          line={noted.line}
          onPress={offer.noteOpens ? () => moves.openFault(note.fault) : null}
        />
      )}
    </WiringCard>
  );
}

/** One of the nearest inverters: why it does not carry the whole roof, or how many of it do. */
function NearRow({ row, facts, panels }: { row: ModelRow; facts: WiringFacts; panels: number }) {
  const { words, say, studio } = facts;
  const { models, offer } = words.wiring;
  const line = row.fits
    ? row.left > 0
      ? models.most(panels - row.left, panels)
      : models.takesAll(panels)
    : models.why(row.why);
  return (
    <WiringRow
      lead={<InverterArt />}
      title={inverterName(row, words.wiring, say)}
      line={line}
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
function NoneFits({ facts, offer, onAdd }: OfferFacts) {
  const { words, studio } = facts;
  const said = words.wiring.offer;
  return (
    <WiringCard
      facts={facts}
      part="none"
      title={said.noneFits(offer.panels)}
      undo={false}
      onClose={studio.wiring.moves.closeOffer}
      foot={{
        act:
          onAdd === null ? null : (
            <Button variant="secondary" size="md" onClick={onAdd}>
              {said.addAnother}
            </Button>
          ),
      }}
    >
      <ul className="hg-wiring-list">
        {(offer.none?.near ?? []).map((row) => (
          <NearRow key={row.key} {...{ row, facts }} panels={offer.panels} />
        ))}
      </ul>
    </WiringCard>
  );
}

/** Why there is nothing to offer, in two lines, and the one way on. */
function noticeOf({ facts, offer, onAdd }: OfferFacts): {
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
  switch (offer.none?.why) {
    case 'no_model': {
      const act = onAdd === null ? null : { label: said.addYours, onPress: onAdd };
      return { title: said.empty, line: said.emptyWhy, act };
    }
    case 'too_few':
      return {
        title: said.tooFew(offer.panels),
        line: said.tooFewWhy(offer.none.least),
        act: { label: said.addPanels, onPress: moves.toPanels },
      };
    case 'no_place':
      return { title: said.noPlace, line: said.noPlaceWhy, act: again };
    case 'full':
      return { title: said.full, line: said.fullWhy, act: again };
    default:
      return null;
  }
}

/**
 * The offer of the Wiring step (`T-M05-006`): the best wiring for the roof and one yes, or the one thing that
 * stands in its way.
 */
export function StudioWiringOffer(props: OfferFacts) {
  const { facts, offer } = props;
  const notice = noticeOf(props);
  if (notice !== null) {
    const { act } = notice;
    return (
      <StudioPanelsNotice
        title={notice.title}
        lines={[notice.line]}
        words={facts.words}
        footRef={facts.footRef}
        onClose={facts.studio.wiring.moves.closeOffer}
        act={
          act === null ? null : (
            <Button variant="primary" size="md" onClick={act.onPress}>
              {act.label}
            </Button>
          )
        }
      />
    );
  }
  return offer.state === 'none' ? <NoneFits {...props} /> : <OfferCard {...props} />;
}
