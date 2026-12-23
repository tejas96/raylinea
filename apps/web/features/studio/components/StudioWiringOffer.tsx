'use client';
import type { OfferFigures, OfferTile, OfferView, SiteSaveFailure } from '@raylinea/data/react';
import { Button, Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { useRef } from 'react';
import { radioWalk } from '../hooks/radio-walk';
import { StudioPanelsNotice } from './StudioPanelsNotice';
import { AloneCard } from './StudioWiringAlone';
import { WiringCard, type WiringFacts } from './StudioWiringCard';
import { NoneFits, noticeOf, type OfferFacts } from './StudioWiringNone';
import { InverterArt, WiringNote } from './StudioWiringParts';
import { StudioWiringFew } from './StudioWiringSmall';
import { stringsAndLines } from './StudioWiringStrings';
import { inverterSize } from './wiring-name';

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
      <InverterArt count={tile.count} small={tile.small === true} />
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
            {offer.all === null ? null : <small>{words.inCatalog(offer.all)}</small>}
          </span>
        </Pressable>
      )}
    </div>
  );
}

/** The four numbers from the sun to the meter: how many panels, strings, inverters, and the meter's phases. */
function Figures({ facts, offer, figures }: OfferFacts & { figures: OfferFigures }) {
  const { words, say, studio } = facts;
  const { offer: said, meter } = words.wiring;
  const { moves } = studio.wiring;
  const picked = offer.tiles.find((tile) => tile.picked);
  const strings = stringsAndLines(figures.strings, figures.lines, words.wiring);
  const inverter =
    picked === undefined
      ? say.kw(figures.acKw)
      : inverterSize(picked, words.wiring, say, picked.count);
  const phase =
    figures.phases === null ? said.phaseMaybe : figures.phases === 1 ? meter.one : meter.three;
  const pairs: readonly (readonly (readonly [ShellGlyphName, string])[])[] = [
    [
      ['sun', say.kw(figures.panelKw)],
      ['string', strings],
    ],
    [
      ['inverter', inverter],
      ['meter', phase],
    ],
  ];
  // A house no line comes to has no meter to ask about.
  const asks = figures.phases === null && offer.alone === null;
  return (
    <Pressable
      className="hg-wiring-flow"
      accessibilityLabel={said.figures(
        { panels: say.kw(figures.panelKw), strings, inverter },
        asks ? null : phase,
      )}
      accessibilityState={{ busy: offer.working }}
      onPress={asks ? moves.phaseAsk : moves.openChecks}
    >
      <span className="hg-wiring-flow-line">
        {pairs.map((pair) => (
          <span key={pair[0]?.[0]} className="hg-wiring-flow-pair">
            {pair.map(([glyph, value]) => (
              <span key={glyph} className="hg-wiring-flow-stop">
                <ShellGlyph name={glyph} size="md" tone="current" />
                <b>{value}</b>
              </span>
            ))}
          </span>
        ))}
      </span>
      <ShellGlyph name="chevron-right" size="sm" tone="current" />
    </Pressable>
  );
}

/** What stands at the offer's foot in small: what stays until the yes, or who signs. */
function hintOf(
  { off, over, state, heights }: OfferView,
  words: WiringFacts['words']['wiring']['offer'],
) {
  // The card's look brings it in late: a small roof is done before it is read.
  if (state === 'coming') return heights ? words.heights : words.slow;
  if (off > 0) return null;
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
      : words.wiring.fault.said(note, offer.tiles.find((t) => t.picked)?.count ?? 1, say);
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
      {offer.off > 0 ? <WiringNote tone="info" title={said.fewer(offer.off)} line={null} /> : null}
      {offer.off === 0 && offer.bare ? (
        <WiringNote tone="info" title={said.bare} line={null} />
      ) : null}
      <Tiles {...props} />
      {figures === null ? (
        <span className="hg-panel-bone hg-wiring-flow-bone">
          {/* A phone's foot has no room for words beside its two buttons. */}
          {phone && offer.state === 'coming' ? (
            <span className="hg-panels-line">{said.slow}</span>
          ) : null}
        </span>
      ) : (
        <Figures {...props} figures={figures} />
      )}
      {note === null || noted === null ? null : (
        <WiringNote
          tone={note.tone}
          title={noted.title}
          line={noted.line}
          onPress={offer.noteOpens ? () => moves.openFault(note) : null}
        />
      )}
    </WiringCard>
  );
}

/**
 * The offer of the Wiring step (`T-M05-006`): the best wiring for the roof and one yes, or the one thing that
 * stands in its way.
 */
export function StudioWiringOffer({
  pending,
  failure,
  ...props
}: OfferFacts & {
  /** The meter's phase, changed on a notice of the offer: it is saved on the lead. */
  pending: boolean;
  failure: SiteSaveFailure | null;
}) {
  const { facts, offer } = props;
  const notice = noticeOf(props);
  if (notice !== null) {
    const { act } = notice;
    return (
      <StudioPanelsNotice
        title={notice.title}
        lines={[
          notice.line,
          ...(failure === null ? [] : [facts.words.wiring.meter.notSaved(failure)]),
        ]}
        words={facts.words}
        footRef={facts.footRef}
        onClose={facts.studio.wiring.moves.closeOffer}
        act={
          act === null ? null : (
            <Button variant="primary" size="md" loading={pending} onClick={act.onPress}>
              {act.label}
            </Button>
          )
        }
      />
    );
  }
  if (offer.state === 'few') return <StudioWiringFew facts={facts} offer={offer} />;
  if (offer.state === 'none') return <NoneFits {...props} />;
  const { alone } = offer;
  return alone === null ? <OfferCard {...props} /> : <AloneCard {...{ facts, offer, alone }} />;
}
