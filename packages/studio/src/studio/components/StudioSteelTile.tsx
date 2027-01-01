'use client';
import type { SteelCardLine, SteelTile, SteelTileFigures } from '@raylinea/data/react';
import type { CardFrame, CodeSizes } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, useFormat } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { SteelSectionGlyph, SteelTileArt, sectionShown } from './StudioSteelArt';
import { codeShort } from './steel-code-short';
import { holdsWord } from './steel-holds-word';

/**
 * One tile of the Structure step's card: its picture, name, kilos and what
 * holds it, its honest words and tags, and the radio a press picks it with.
 */

type Words = StudioCanvasWords['steel'];

/** A weight still worked out: its place stands, quiet, until the number is in. */
const Bone = ({ short = false }: { short?: boolean }) => (
  <span className="hg-panel-bone" data-short={short} />
);

/**
 * A figure the maker works out again: a quiet ring beside it, never a fade. `now`: the figure is the one
 * shown before its steel changed, so the ring stands at once.
 */
export const Working = ({ now = false }: { now?: boolean }) => (
  <span className="hg-steel-spin" data-size="sm" data-now={now || undefined} aria-hidden="true" />
);

/** The orange number of what waits; while the steel it counts is made again, the ring beside it. */
export const WaitingCount = ({ count, coming }: { count: number; coming: boolean }) => (
  <span className="hg-steel-count" aria-hidden="true">
    {count}
    {coming ? <Working /> : null}
  </span>
);

/**
 * A frame's kilos and what holds it, each a quiet place until it is worked out; one shown from before
 * carries the working ring, at once where its steel changed (`before`). A frame whose steel weighs
 * nothing says no kilos.
 */
function TileLine({
  kg,
  holds,
  coming,
  before,
}: {
  kg: string | false | null;
  holds: string | null;
  coming: boolean;
  before: boolean;
}) {
  const waiting = kg === null;
  return (
    <span className="hg-steel-tile-line" aria-busy={waiting || coming}>
      {waiting ? (
        <Bone />
      ) : kg === false ? null : (
        <span className="hg-steel-tile-kg">
          <b>{kg}</b>
          {coming ? <Working now={before} /> : null}
        </span>
      )}
      {holds !== null ? <span>{holds}</span> : waiting ? <Bone short /> : null}
      {kg === false && coming ? <Working now={before} /> : null}
    </span>
  );
}

/** The kilos a tile says: `null` while worked out, `false` for a frame whose steel weighs nothing. */
function useKgSaid() {
  const format = useFormat();
  return (kg: number | null): string | false | null =>
    kg === null ? null : kg > 0 ? format.withUnit(Math.round(kg), 'kg') : false;
}

/** What one tile shows: a ready frame's, a company frame's, or a lead's on the card that changes it. */
export interface TileShown {
  readonly name: string;
  readonly frame: CardFrame | null;
  readonly figures: SteelTileFigures;
  /** Why it stands grey, in words; `null`: it may be picked. */
  readonly off: string | null;
  /** Its yes waits on a question its roof asks first: it has no figures yet. */
  readonly waits: boolean;
}

/** The roof stands with no steel: *As now* there names no frame and weighs nothing. */
const noSteelOf = ({ frame, figures }: TileShown): boolean => frame === null && figures.kg === 0;

/**
 * A tile's body, one for every tile: its picture, its name, then why it stands grey, that it could not
 * be made, or its kilos and what holds it; `more` after them (its honest word, its tags).
 */
export function TileBody({
  shown,
  words,
  phone,
  more = null,
}: {
  shown: TileShown;
  words: Words;
  phone: boolean;
  more?: ReactNode;
}) {
  const kgSaid = useKgSaid();
  const { figures, frame } = shown;
  const holds = holdsWord(figures, frame, words);
  const coming = figures.made === 'coming';
  let line: ReactNode = (
    <TileLine kg={kgSaid(figures.kg)} holds={holds} coming={coming} before={figures.before} />
  );
  if (figures.made === 'failed') {
    line = (
      <span className="hg-steel-tile-says" data-tone="warns">
        {words.card.tileFailed}
      </span>
    );
  } else if (shown.off !== null) line = <span className="hg-steel-tile-says">{shown.off}</span>;
  else if (noSteelOf(shown))
    line = <TileLine kg={false} holds={words.card.change.noneYet} coming={coming} before={false} />;
  else if (shown.waits)
    line = holds === null ? null : <span className="hg-steel-tile-line">{holds}</span>;
  else if (figures.unweighed !== null && figures.kg !== null)
    line = (
      <>
        {line}
        <span className="hg-steel-tile-says" data-tone="warns">
          {words.unweighed[figures.unweighed]}
        </span>
      </>
    );
  return (
    <>
      <SteelTileArt size={figures.size} frame={frame} />
      <span className="hg-steel-tile-name">
        {phone && figures.size !== null && sectionShown(frame) ? (
          <SteelSectionGlyph size={figures.size} />
        ) : null}
        <span>{shown.name}</span>
      </span>
      {line}
      {more}
    </>
  );
}

/** How a screen reader says a tile once its kilos are in: `kg` and `holds` already in its words. */
type Spoken = (kg: string, holds: string | null) => string;

/**
 * A tile as a screen reader says it: its name, then its kilos and what holds it once they are in, in
 * the tile's own words where it has them (*As now*).
 */
export function useTileSaid(words: Words) {
  const kgSaid = useKgSaid();
  return (shown: TileShown & { spoken?: Spoken }): string => {
    const { name, figures, frame, spoken } = shown;
    if (noSteelOf(shown)) return words.card.change.noneYetSaid;
    const kg = kgSaid(figures.kg);
    if (kg === null || kg === false || figures.made === 'coming') return name;
    const holds = holdsWord(figures, frame, words);
    const weighed =
      figures.unweighed === null ? kg : `${kg}, ${words.unweighed[figures.unweighed]}`;
    return spoken === undefined ? words.pickNamed(name, weighed, holds) : spoken(weighed, holds);
  };
}

/** The amber line of a steel under the market's sizes for its height; `null` for any other. */
export function underLine(sizes: CodeSizes | null, words: Words, code: string | null) {
  if (sizes !== 'under' || code === null) return null;
  return (
    <span className="hg-steel-tile-says" data-tone="warns">
      {words.roofs.underCode(code)}
    </span>
  );
}

/**
 * A frame's honest words, in amber: under the market's sizes for its height, it says so first; else the
 * first its roof says of a ready frame — a roof garden's wet soil with its kilos at its depth (`soil`).
 */
export function TileSays({
  tile,
  words,
  code,
  soil,
}: {
  tile: SteelTile;
  words: Words;
  /** `SteelCardView.sizesCode`. */
  code: string | null;
  soil: SteelCardLine['soil'];
}) {
  const format = useFormat();
  if (tile.kind === 'ready' && tile.off !== null) return null;
  const [said] = tile.kind === 'ready' ? tile.says : [];
  const soilSaid =
    soil === null
      ? undefined
      : {
          kg: format.withUnit(Math.round(soil.kgM2), 'kg'),
          depth: format.withUnit(soil.mm, 'mm'),
        };
  const under = underLine(tile.sizes, words, code);
  if (under !== null || said === undefined) return under;
  return (
    <span className="hg-steel-tile-says" data-tone="warns">
      {words.roofs.says(said, soilSaid)}
    </span>
  );
}

/**
 * *Lightest*, on the tile that is, naming the market's table where it meets it: a lighter tile beside it
 * is under that table, or of a shape it does not name.
 */
export function LightestTag({
  tile,
  words,
  code,
}: {
  tile: Pick<SteelTile, 'lightest' | 'sizes'>;
  words: Words;
  /** `SteelCardView.sizesCode`. */
  code: string | null;
}) {
  if (!tile.lightest) return null;
  const met = tile.sizes === 'meets' && code !== null ? codeShort(code) : null;
  return <span className="hg-steel-tag">{words.lightest(met)}</span>;
}

/** A frame says *Lightest*; a company frame also *Saved*, and when it is past a signed limit. */
export function TileTags({
  tile,
  words,
  code,
}: {
  tile: SteelTile;
  words: Words;
  /** `SteelCardView.sizesCode`. */
  code: string | null;
}) {
  const lightest = <LightestTag tile={tile} words={words} code={code} />;
  if (tile.kind === 'ready') return lightest;
  return (
    <>
      {tile.past > 0 ? (
        <span className="hg-steel-tile-says" data-tone="warns">
          {words.card.ownPast}
        </span>
      ) : null}
      {lightest}
      <span className="hg-steel-tag">{words.follow.frames.saved}</span>
    </>
  );
}

/**
 * A tile before the frames, on the card that changes the steel (`M18`): *As now*, *Fewer legs*. A grey
 * one says why and is never picked.
 */
export interface TileLead extends TileShown {
  readonly key: string;
  readonly picked: boolean;
  /** It weighs least of the tiles that may be picked: *Lightest*. */
  readonly lightest: boolean;
  /** As a frame's tile (`SteelTile.sizes`). */
  readonly sizes: CodeSizes | null;
  readonly pick: () => void;
  /** Its own words for a screen reader; else "Use {name}: {kg}, {holds}". */
  readonly spoken?: Spoken;
}

/** One tile to press: a radio of the card's one group, picked through its own act. */
export function TileButton({
  picked,
  off,
  said,
  onKey,
  onPress,
  children,
}: {
  picked: boolean;
  off: boolean;
  said: string;
  onKey: (key: string) => boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      className="hg-steel-tile"
      accessibilityRole="radio"
      accessibilityState={{ checked: picked, disabled: off }}
      accessibilityLabel={said}
      disabled={off}
      focusGroup={{ tabbable: picked, onKey }}
      onPress={onPress}
    >
      {children}
    </Pressable>
  );
}
