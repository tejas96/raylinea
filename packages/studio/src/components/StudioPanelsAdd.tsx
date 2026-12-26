'use client';
import type { AddMoves, AddView, PanelsScreen } from '@raylinea/data/react';
import { BLOCK_SQUARES, PANEL_ADDS, type PanelAdd } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Pressable, SegmentedControl, useFormat } from '@raylinea/ui';
import { type PointerEvent, type ReactNode, type Ref, useId, useRef } from 'react';
import { useRadioKeys } from '../hooks/use-radio-panel';
import { StudioArtTile } from './StudioArtTile';
import { StudioPanelHead } from './StudioPanelHead';

/** A tile's drawing, and one panel on it from above, in the drawing's own units. */
const ART_SIZE = { wide: 64, tall: 40 } as const;
const PANEL_SIZE = { wide: 6, tall: 10, between: 2 } as const;
const BLOCK_SHOWN = { across: 4, up: 2 } as const;

/** Panels from above, each a small block: how many are added at once. */
const panelsArt = ({ across, up }: { across: number; up: number }): ReactNode => {
  const { wide, tall, between } = PANEL_SIZE;
  const left = (ART_SIZE.wide - across * (wide + between) + between) / 2;
  const top = (ART_SIZE.tall - up * (tall + between) + between) / 2;
  return Array.from({ length: across * up }, (_, i) => (
    <rect
      // biome-ignore lint/suspicious/noArrayIndexKey: a panel is its place in the drawing
      key={i}
      x={left + (i % across) * (wide + between)}
      y={top + Math.floor(i / across) * (tall + between)}
      width={wide}
      height={tall}
      className="hg-panels-add-panel"
    />
  ));
};
const ART: Readonly<Record<PanelAdd, ReactNode>> = {
  one: panelsArt({ across: 1, up: 1 }),
  block: panelsArt(BLOCK_SHOWN),
  area: <path d="m12 8 38-3 5 24-38 6z" strokeDasharray="4 3" className="hg-panels-add-area" />,
};

const WAYS = ['upright', 'sideways'] as const;
/** The tool that opens the card, which takes the focus back. */
const ADD_TOOL = '.hg-studio-objects-add';

/** The squares of a block: one slide over them says how many along the row and how many up it. */
function Squares({
  add,
  moves,
  words,
}: {
  add: AddView;
  moves: AddMoves;
  words: StudioCanvasWords['panel'];
}) {
  const sliding = useRef(false);
  const sizeAt = (event: PointerEvent<HTMLDivElement>) => {
    const under = document.elementFromPoint(event.clientX, event.clientY);
    const square = under?.closest<HTMLElement>('[data-across]');
    const { across, up } = square?.dataset ?? {};
    if (across !== undefined && up !== undefined) moves.sizeBlock(Number(across), Number(up));
  };
  return (
    <fieldset className="hg-panels-squares-box" aria-label={words.addBlock(add.up, add.across)}>
      <div className="hg-panels-add-line">
        <span>{words.addSlide}</span>
        <b aria-live="polite">{words.addBlock(add.up, add.across)}</b>
      </div>
      <div
        className="hg-panels-squares"
        onPointerDown={(event) => {
          sliding.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          sizeAt(event);
        }}
        onPointerMove={(event) => {
          if (sliding.current) sizeAt(event);
        }}
        onPointerUp={() => {
          sliding.current = false;
        }}
        onPointerCancel={() => {
          sliding.current = false;
        }}
      >
        {Array.from({ length: BLOCK_SQUARES.across * BLOCK_SQUARES.up }, (_, i) => {
          const across = (i % BLOCK_SQUARES.across) + 1;
          const up = Math.floor(i / BLOCK_SQUARES.across) + 1;
          const on = across <= add.across && up <= add.up;
          return (
            <span key={`${up}:${across}`} data-across={across} data-up={up}>
              <Pressable
                className="hg-panels-square"
                accessibilityLabel={words.addSquare(up, across)}
                accessibilityState={{ selected: on }}
                ripple="none"
                onPress={() => moves.sizeBlock(across, up)}
              />
            </span>
          );
        })}
      </div>
    </fieldset>
  );
}

/** What the roof waits for, or why the last tap put nothing there. */
function lineOf(
  { what, missed, fits }: AddView,
  words: StudioCanvasWords['panel'],
  shadePercent: number,
) {
  if (missed) return words.addMissed;
  if (what !== 'area' || fits === null) return words.addAsk(what);
  if (fits === 'looking') return words.placing;
  if (fits === 'failed') return words.placeFailed;
  if (fits === 'shade') return words.noFitShadeWhy(shadePercent);
  return fits === 0 ? words.addNone : null;
}

/**
 * Panels added by hand: one, or a block of a size one slide gives, goes where the roof
 * is tapped; a drawn area shows the panels it holds in glass, and one yes places them.
 */
export function StudioPanelsAdd({
  panels,
  words,
  at,
  footRef,
}: {
  panels: Pick<PanelsScreen, 'add' | 'addMoves' | 'moves'>;
  words: StudioCanvasWords;
  /** Beside its tool, or at an upright phone's foot, where `footRef` measures it. */
  at: 'beside' | 'foot';
  footRef: Ref<HTMLElement> | null;
}) {
  const { add, addMoves, moves } = panels;
  const panel = useRef<HTMLDivElement>(null);
  const title = useId();
  const format = useFormat();
  useRadioKeys(panel, add !== null, moves.close, () => document.querySelector(ADD_TOOL));
  if (add === null) return null;
  const { panel: said } = words;
  const line = lineOf(add, said, format.pack.panels.shadeLimitPercent);
  const { fits } = add;
  return (
    <section
      ref={footRef}
      className={`hg-studio-glass ${at === 'foot' ? 'hg-panels-card' : 'hg-studio-view-panel'} hg-panels-add`}
      data-at={at}
      data-side-room={at === 'beside' ? '' : undefined}
      aria-labelledby={title}
    >
      <StudioPanelHead
        id={title}
        title={said.addPanels}
        closeLabel={words.closeCard}
        onClose={moves.close}
      />
      <div ref={panel} className="hg-studio-object-grid">
        {PANEL_ADDS.map((what) => (
          <StudioArtTile
            key={what}
            name={said.addName(what)}
            on={add.what === what}
            onPress={() => addMoves.chooseAdd(what)}
          >
            {ART[what]}
          </StudioArtTile>
        ))}
      </div>
      {add.what === 'block' ? <Squares add={add} moves={addMoves} words={said} /> : null}
      {line === null ? null : (
        <p className="hg-panels-add-line" role="status" data-missed={add.missed}>
          {line}
        </p>
      )}
      <div className="hg-panels-add-foot">
        <SegmentedControl
          value={add.way}
          ariaLabel={said.wayHow}
          options={WAYS.map((way) => ({ value: way, label: said.way(way) }))}
          onChange={(value) => {
            const way = WAYS.find((one) => one === value);
            if (way !== undefined) addMoves.addWay(way);
          }}
        />
        {typeof fits === 'number' && fits > 0 ? (
          <Button variant="primary" size="md" onClick={addMoves.placeArea}>
            {said.place(fits)}
          </Button>
        ) : null}
      </div>
    </section>
  );
}
