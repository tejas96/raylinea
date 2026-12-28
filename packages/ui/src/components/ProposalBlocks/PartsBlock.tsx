import type { CSSProperties, ReactNode } from 'react';
import { classNames } from '../../primitives/class-names';
import { Pressable } from '../../primitives/Pressable';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { categoryHueOf } from '../Avatar/Avatar.logic';
import { HueTile } from '../HueTile';
import { type PartKindView, partKindViews, partRows } from './ProposalBlocks.facts';
import { brandLetter, riseOrder } from './ProposalBlocks.logic';
import type { ProposalPartsWords } from './ProposalBlocks.parts.types';
import type { ProposalPartsBlockProps } from './ProposalBlocks.types';

type TileVars = CSSProperties & Record<`--${string}`, number>;

function Brands({ kind, words }: { kind: PartKindView; words: ProposalPartsWords }) {
  return (
    <span className="hg-pb-part-brands">
      {kind.brands.map(({ brand, name, after }) => (
        <span key={name} className="hg-pb-part-brand">
          {after === null ? null : <em className="hg-pb-part-or">{words[after]}</em>}
          <span className="hg-pb-mark hg-hue" data-hue={categoryHueOf(brand)} aria-hidden="true">
            {brandLetter(brand)}
          </span>
          {name}
        </span>
      ))}
    </span>
  );
}

function KindWords({
  kind,
  words,
  empty,
}: {
  kind: PartKindView;
  words: ProposalPartsWords;
  /** The line an empty kind reads; absent for a kind that has its brands. */
  empty?: ReactNode;
}) {
  return (
    <div className="hg-pb-part-words">
      <span className="hg-pb-part-kind">
        {kind.name}
        {kind.count === null ? null : <span className="hg-pb-part-count">{kind.count}</span>}
      </span>
      {empty === undefined ? (
        <>
          <Brands kind={kind} words={words} />
          {kind.details.map((detail) => (
            <span key={detail} className="hg-pb-part-spec">
              {detail}
            </span>
          ))}
          {kind.description === null ? null : (
            <span className="hg-pb-part-spec">{kind.description}</span>
          )}
        </>
      ) : (
        <span className="hg-pb-part-none">{empty}</span>
      )}
    </div>
  );
}

function Flag({ flag }: { flag: string }) {
  return (
    <span className="hg-pb-flag">
      <ShellGlyph name="shield-check" size="sm" tone="success" />
      {flag}
    </span>
  );
}

/** What a tile ends with: the certification its brands hold, else what a press does. */
function TileEnd({ kind, empty }: { kind: PartKindView; empty: boolean }) {
  if (empty) {
    return (
      <span className="hg-pb-part-add">
        <ShellGlyph name="plus" size="sm" tone="inverse" />
      </span>
    );
  }
  if (kind.flag !== null) return <Flag flag={kind.flag} />;
  return (
    <span className="hg-pb-part-go">
      <ShellGlyph name="chevron-right" size="sm" />
    </span>
  );
}

function AppTile({
  kind,
  words,
  onPick,
  order,
}: {
  kind: PartKindView;
  words: ProposalPartsWords;
  onPick: ProposalPartsBlockProps['onPick'];
  order: number;
}) {
  const empty = kind.brands.length === 0;
  const vars: TileVars = { '--i': riseOrder(order) };
  const inside = (
    <>
      <HueTile glyph={kind.glyph} hue={empty ? 'danger' : 'ocean'} size={40} />
      <KindWords kind={kind} words={words} empty={empty ? words.pick : undefined} />
      {onPick === undefined ? (
        kind.flag === null ? null : (
          <Flag flag={kind.flag} />
        )
      ) : (
        <TileEnd kind={kind} empty={empty} />
      )}
    </>
  );
  const className = classNames(
    'hg-pb-part hg-pb-part-tile',
    empty ? 'hg-pb-part-empty' : undefined,
  );
  if (onPick === undefined) {
    return (
      <div className={className} style={vars}>
        {inside}
      </div>
    );
  }
  return (
    <Pressable
      className={className}
      style={vars}
      onPress={() => onPick(kind.category)}
      accessibilityHint={words.pickKind(kind.name)}
    >
      {inside}
    </Pressable>
  );
}

/** A kind on paper and on the customer's page. */
function FlatPart({ kind, words }: { kind: PartKindView; words: ProposalPartsWords }) {
  const empty = kind.brands.length === 0;
  return (
    <div className={classNames('hg-pb-part', empty ? 'hg-pb-part-empty' : undefined)}>
      <HueTile glyph={kind.glyph} hue={empty ? 'neutral' : 'ocean'} size={40} />
      <KindWords kind={kind} words={words} empty={empty ? words.notPicked : undefined} />
      {empty || kind.flag === null ? null : <Flag flag={kind.flag} />}
    </div>
  );
}

/**
 * What goes on the roof: one row per kind — its brands, read as alternatives where a person picked two
 * or three and as all of the system where the design holds them, the specification and warranty, and the
 * certification mark — and last what comes along with it. On a tight page up to three brief kinds share a row.
 * In the builder a kind is a tile that opens its picker, and an empty one is drawn in the danger
 * tint with its line; on paper an empty kind says it is left out; on the customer's page it is
 * simply absent — no placeholder is ever sent.
 */
export function ProposalPartsBlock({
  mode,
  tight = false,
  categories,
  components,
  words,
  onPick,
  extras = [],
}: ProposalPartsBlockProps) {
  const kinds = partKindViews(categories, components, words);
  const shown = mode === 'link' ? kinds.filter((kind) => kind.brands.length > 0) : kinds;
  return (
    <div className="hg-pb hg-pb-parts" data-mode={mode} data-tight={tight ? '' : undefined}>
      <div className="hg-pb-parts-list">
        {mode === 'app'
          ? shown.map((kind, index) => (
              <AppTile
                key={kind.category}
                kind={kind}
                words={words}
                onPick={onPick}
                order={index}
              />
            ))
          : partRows(shown, tight).map((row) => (
              <div className="hg-pb-part-row" key={row[0]?.category}>
                {row.map((kind) => (
                  <FlatPart key={kind.category} kind={kind} words={words} />
                ))}
              </div>
            ))}
        {extras.length === 0 ? null : (
          <div className="hg-pb-part-row">
            <div className="hg-pb-part">
              <HueTile glyph="plus" hue="ocean" size={40} />
              <div className="hg-pb-part-words">
                <span className="hg-pb-part-kind">{words.also}</span>
                <span className="hg-pb-part-extras">{extras.join(', ')}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
