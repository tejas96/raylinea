'use client';
import type { SteelCardLine, SteelCardView, SteelMoves, SteelTile } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { useRef } from 'react';
import { radioWalk } from '../hooks/radio-walk';
import { usePickedInView } from '../hooks/use-picked-in-view';
import { useTallestHeld } from '../hooks/use-tallest-held';
import {
  LightestTag,
  TileBody,
  TileButton,
  type TileLead,
  TileSays,
  type TileShown,
  TileTags,
  underLine,
  useTileSaid,
} from './StudioSteelTile';

type Words = StudioCanvasWords['steel'];

interface TileFacts {
  readonly words: Words;
  readonly moves: SteelMoves;
  readonly phone: boolean;
  /** The kind of roof the frames stand on: a frame's name follows its material. */
  readonly line: SteelCardLine;
}

/** A tile picked: a company frame's by its id, a ready frame's by its kind. */
function pickTile({ moves, line }: TileFacts, tile: SteelTile) {
  if (tile.kind === 'ready') moves.pick(line.key, tile.ready);
  else moves.pickOwn(line.key, tile.id);
}

/** A ready frame or a company frame as the tiles show it. */
function frameShown(tile: SteelTile, { words, line }: TileFacts): TileShown {
  const ready = tile.kind === 'ready';
  return {
    name: ready ? words.frame(tile.ready, line.material) : tile.name,
    frame: tile.ready,
    figures: tile,
    off: ready && tile.off !== null ? words.roofs.off(tile.off) : null,
    waits: ready && tile.waits,
  };
}

/** What a tile before the frames says under its figures, as a frame's tile does. */
function LeadSays({
  lead,
  words,
  code,
}: {
  lead: TileLead;
  words: TileFacts['words'];
  code: string | null;
}) {
  if (lead.off !== null) return null;
  return (
    underLine(lead.sizes, words, code) ?? <LightestTag tile={lead} words={words} code={code} />
  );
}

/**
 * On the card that changes the steel, *As now* and *Fewer legs* first (`M18`); then the ready frames
 * side by side (`A1`), then the company's own frames that suit the line, each *Saved*:
 * on a phone they slide sideways, the picked one whole in view. The lightest says so on one line once
 * every weight is in.
 */
export function StudioSteelTiles({
  card,
  leads = [],
  ...facts
}: TileFacts & {
  card: SteelCardView;
  /** The tiles before the frames on the card that changes the steel (`M18`); none on the first card. */
  leads?: readonly TileLead[];
}) {
  const row = useRef<HTMLDivElement>(null);
  // The frames keep their tallest height while the card's spacing remakes their figures: its top stays.
  useTallestHeld(row, facts.line.key);
  const said = useTileSaid(facts.words);
  const picked = leads.find((lead) => lead.picked) ?? card.tiles.find((tile) => tile.picked);
  usePickedInView(
    row,
    picked === undefined
      ? null
      : 'pick' in picked
        ? picked.key
        : picked.kind === 'own'
          ? picked.id
          : picked.ready,
  );
  const tiles = card.tiles.map((tile) => ({ tile, shown: frameShown(tile, facts) }));
  // One walk over the leads, then the frames: each may be picked unless it stands grey.
  const all = [
    ...leads.map((lead) => (lead.off === null ? lead.pick : null)),
    ...tiles.map(({ tile, shown }) => (shown.off === null ? () => pickTile(facts, tile) : null)),
  ];
  const walk = radioWalk(row, all);
  const { words, phone } = facts;
  return (
    <div
      ref={row}
      className="hg-steel-tiles"
      role="radiogroup"
      aria-label={words.which}
      data-count={all.length}
    >
      {leads.map((lead, i) => (
        <TileButton
          key={lead.key}
          picked={lead.picked}
          off={lead.off !== null}
          said={said(lead)}
          onKey={walk(i)}
          onPress={lead.pick}
        >
          <TileBody
            shown={lead}
            words={words}
            phone={phone}
            more={<LeadSays lead={lead} words={words} code={card.sizesCode} />}
          />
        </TileButton>
      ))}
      {tiles.map(({ tile, shown }, i) => (
        <TileButton
          key={tile.kind === 'own' ? tile.id : tile.ready}
          picked={tile.picked}
          off={shown.off !== null}
          said={said(shown)}
          onKey={walk(leads.length + i)}
          onPress={() => pickTile(facts, tile)}
        >
          <TileBody
            shown={shown}
            words={words}
            phone={phone}
            more={
              <>
                <TileSays
                  {...{ tile, words, code: card.sizesCode }}
                  soil={card.open?.soil ?? null}
                />
                <TileTags tile={tile} words={words} code={card.sizesCode} />
              </>
            }
          />
        </TileButton>
      ))}
    </div>
  );
}
