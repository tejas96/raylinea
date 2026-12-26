'use client';
import type { TranslatedText } from '@raylinea/contracts';
import {
  type SteelCardView,
  type SteelMoves,
  type SteelRoofMoves,
  type SteelStormSaid,
  steelLengthTypingOf,
} from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph, useFormat } from '@raylinea/ui';
import { StudioSteelNumber } from './StudioSteelNumber';
import type { TileLead } from './StudioSteelTile';
import { holdsWord } from './steel-holds-word';

type Change = NonNullable<SteelCardView['change']>;

/**
 * The card over steel that stands: *As now* the first tile and picked as it opens,
 * *Fewer legs* beside it, the legs apart at most the new steel takes, and a yes that names the legs
 * before and after, or waits while nothing would change. Nothing is saved before the yes.
 */

/**
 * The two tiles before the frames: *As now*, the steel as it stands, and the same steel with its legs
 * moved apart — at the spacing set on the open roof, else at the most before a sag rod, grey where that takes
 * no leg away or where the spacing set makes the steel as it stands. Each is drawn as a frame's tile is
 * (`StudioSteelTiles`), *Lightest* where it weighs least.
 */
export function useChangeLeads(
  change: Change | null,
  words: StudioCanvasWords['steel'],
  moves: Pick<SteelMoves, 'cardNow'>,
  units: MeasurementSystem,
): readonly TileLead[] {
  const format = useFormat();
  if (change === null) return [];
  const said = words.card.change;
  const { now, fewer } = change;
  const asNow: TileLead = {
    key: 'now',
    name: now.anew === null ? said.asNow : said.anew,
    frame: now.frame,
    figures: now,
    picked: change.shown === 'now',
    off: null,
    waits: false,
    lightest: change.lightest === 'now',
    sizes: change.sizes.now,
    pick: () => moves.cardNow(null),
    spoken: (kg, holds) =>
      now.anew === null ? said.asNowSaid(kg, holds ?? '') : said.anewSaid(kg, holds ?? ''),
  };
  if (fewer === null) return [asNow];
  return [
    asNow,
    {
      key: 'fewer',
      name: said.respaced(fewer.legsAre, format.steelLength(fewer.metres, units)),
      frame: now.frame,
      figures: fewer,
      picked: change.shown === 'fewer',
      off: fewer.off === null ? null : fewer.off === 'fewest' ? said.fewest : said.same,
      waits: false,
      lightest: change.lightest === 'fewer',
      sizes: change.sizes.fewer,
      pick: () => moves.cardNow(fewer.metres),
    },
  ];
}

/** What stands now, said once where the first tile is that frame made new: "Now: 768 kg, 22 legs". */
export function ChangeStands({
  change,
  words,
}: {
  change: Change;
  words: StudioCanvasWords['steel'];
}) {
  const format = useFormat();
  const { anew, frame } = change.now;
  const stands = anew?.stands ?? null;
  const holds = stands === null ? null : holdsWord(stands, frame, words);
  if (stands?.kg == null || holds === null) return null;
  return (
    <div className="hg-steel-notes-row">
      <ShellGlyph name="info" size="md" />
      <span className="hg-steel-notes-said">
        <span>{words.card.change.stands(format.withUnit(Math.round(stands.kg), 'kg'), holds)}</span>
      </span>
    </div>
  );
}

/**
 * The legs apart at most the open roof's new steel takes, with *Now* marked where it stands (`M18`);
 * nothing where a spacing moves no leg (`SteelChangeView.span`).
 */
export function ChangeSpan({
  change,
  moves,
  words,
  units,
}: {
  change: Change;
  moves: Pick<SteelMoves, 'cardSpan'>;
  words: StudioCanvasWords;
  units: MeasurementSystem;
}) {
  const { span } = change;
  if (span === null) return null;
  return (
    <StudioSteelNumber
      name={words.steel.marks.number('span')}
      length={span}
      units={units}
      typing={steelLengthTypingOf(units)}
      words={{ ...words, marks: words.steel.marks }}
      ticks={[{ value: span.now, label: words.steel.card.change.now }]}
      onSet={moves.cardSpan}
      onAuto={() => moves.cardSpan(null)}
    />
  );
}

/**
 * The yes over steel that stands: "Nothing to change" while *As now* keeps every row, "Take back 2
 * rows" with them let go, "Change 46 to 52 legs" where the legs change; `null`: the card's own words.
 */
export function useChangeYes(
  change: Change | null,
  words: StudioCanvasWords['steel'],
): TranslatedText | null {
  const format = useFormat();
  const yes = change?.yes;
  const said = words.card.change;
  if (yes === undefined || yes.kind === 'use') return null;
  if (yes.kind === 'same') return said.same;
  if (yes.kind === 'back') return said.back(yes.rows);
  return said.legs(format.number(yes.from), yes.to);
}

/**
 * Why block feet start plain while a storm fact is not in: still read, not read, or not known once the
 * weather is in — then which fact, and the source that would hold it. The card and the feet's sheet
 * say it alike.
 */
export function StormSaid({
  storm,
  words,
}: {
  storm: SteelStormSaid;
  words: StudioCanvasWords['steel'];
}) {
  if (storm.kind !== 'unknown') {
    return (
      <span className="hg-steel-notes-said">
        <span>{words.card.storm(storm.kind === 'failed')}</span>
      </span>
    );
  }
  return (
    <span className="hg-steel-notes-said">
      <span>{words.card.stormUnknown(storm.fact)}</span>
      {storm.source === null ? null : <small>{storm.source}</small>}
    </span>
  );
}

/**
 * What the card says while a part of it is not in, each with its *Try again*: the company's frames not
 * read, so only ready frames show; the storm facts not read, so block feet start plain; a frame the
 * maker could not make, so the yes waits. Storm facts still read or not known join the foot's line. A
 * pick that needs more frames than a design keeps is refused here, with what to do instead.
 */
export function CardSaid({
  card,
  moves,
  roofs,
  words,
}: {
  card: SteelCardView;
  moves: Pick<SteelMoves, 'weatherAgain' | 'retry'>;
  roofs: Pick<SteelRoofMoves, 'makersAgain'>;
  words: StudioCanvasWords['steel'];
}) {
  return (
    <>
      {card.ownsFailed ? (
        <div className="hg-steel-notes-row" role="status">
          <ShellGlyph name="cloud-off" size="md" />
          <span className="hg-steel-notes-said">
            <span>{words.card.ownsFailed}</span>
          </span>
          <Button variant="ghost" size="sm" onClick={roofs.makersAgain}>
            {words.retry}
          </Button>
        </div>
      ) : null}
      {card.storm?.kind === 'failed' ? (
        <div className="hg-steel-notes-row" role="status">
          <ShellGlyph name="cloud-off" size="md" />
          <StormSaid storm={card.storm} words={words} />
          <Button variant="ghost" size="sm" onClick={moves.weatherAgain}>
            {words.retry}
          </Button>
        </div>
      ) : null}
      {card.yesState === 'failed' ? (
        <div className="hg-steel-notes-row hg-steel-asks" role="alert">
          <ShellGlyph name="alert-triangle" size="md" tone="current" />
          <span className="hg-steel-notes-said">
            <b>{words.card.yesWaits}</b>
          </span>
          <Button variant="ghost" size="sm" onClick={moves.retry}>
            {words.retry}
          </Button>
        </div>
      ) : null}
      {card.framesPast === null ? null : (
        <div className="hg-steel-notes-row hg-steel-asks" role="alert">
          <ShellGlyph name="alert-triangle" size="md" tone="current" />
          <span className="hg-steel-notes-said">
            <b>{words.card.framesPast(card.framesPast, card.change !== null)}</b>
          </span>
        </div>
      )}
    </>
  );
}
