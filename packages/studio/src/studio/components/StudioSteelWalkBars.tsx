'use client';
import type { WalksDrawing } from '@raylinea/data/react';
import { STEEL_WALKS_MAX, WALK_PIECES, WALK_SPLIT_LEAST_M } from '@raylinea/domain';
import { Button, ShellGlyph, useFormat } from '@raylinea/ui';
import { useId } from 'react';
import type { WalksFacts } from './walks-facts';

/**
 * The walkway bars at the foot: drawing one by taps along the roof, and shaping
 * one — its ends and corners pulled in the 3D, a corner added, split with a piece between, deleted. One
 * white pill on a laptop; full width on a phone, the blue button beside the words and the other acts in
 * a row under them.
 */
export function StudioSteelWalkBars(facts: WalksFacts) {
  const { walks, words, footRef } = facts;
  const own = words.steel.walks;
  const format = useFormat();
  const { moves } = walks;
  const metres = (value: number) => format.steelLength(value, facts.units);
  const drawing = walks.drawing;
  const drawingSaid = ({ elsewhere, points, lengthM }: WalksDrawing) => {
    if (elsewhere) return own.drawing.elsewhere;
    return points === 0 ? own.drawing.tap : own.drawing.points(points, metres(lengthM));
  };
  if (drawing !== null) {
    return (
      <section
        ref={footRef}
        className="hg-studio-glass hg-walks-bar"
        data-part="steel-walk-draw"
        aria-label={own.draw}
      >
        <ShellGlyph name="walkway" size="md" tone="current" />
        <span className="hg-walks-bar-said">
          <b>{own.draw}</b>
          <span className="hg-panels-line" role="status">
            {drawingSaid(drawing)}
          </span>
        </span>
        <span className="hg-walks-bar-acts">
          <Button
            variant="ghost"
            size="md"
            disabled={drawing.points === 0}
            onClick={moves.drawBack}
            icon={<ShellGlyph name="undo" size="md" tone="current" />}
          >
            {own.drawing.back}
          </Button>
          <Button variant="ghost" size="md" onClick={moves.open}>
            {own.notNow}
          </Button>
        </span>
        <Button variant="primary" size="md" disabled={drawing.points < 2} onClick={moves.drawDone}>
          {own.add(1, 'floor')}
        </Button>
      </section>
    );
  }
  const shape = walks.shape;
  if (shape === null) return null;
  const title = own.one.title(shape.number);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-walks-bar"
      data-part="steel-walk-shape"
      aria-label={title}
    >
      <ShellGlyph name="walkway" size="md" tone="current" />
      <span className="hg-walks-bar-said">
        <b>{title}</b>
        <span className="hg-panels-line hg-walks-bar-lines">
          <span>{own.shape.corners(shape.corners, metres(shape.lengthM))}</span>
          {shape.joins.map((n) => (
            <span key={n}>{own.shape.joins(n)}</span>
          ))}
        </span>
      </span>
      {shape.splitting ? (
        <SplitActs facts={facts} />
      ) : (
        <span className="hg-walks-bar-acts">
          <Button
            variant="ghost"
            size="md"
            disabled={!shape.canAdd}
            onClick={moves.cornerAdd}
            icon={<ShellGlyph name="plus" size="md" tone="current" />}
          >
            {own.shape.add}
          </Button>
          <Button
            variant="ghost"
            size="md"
            onClick={() => moves.split(true)}
            icon={<ShellGlyph name="trim" size="md" tone="current" />}
          >
            {own.shape.split}
          </Button>
          <Button
            variant="ghost"
            size="md"
            disabled={!facts.canUndo}
            onClick={facts.undo}
            icon={<ShellGlyph name="undo" size="md" tone="current" />}
          >
            {words.undo}
          </Button>
          <Button
            variant="ghost"
            size="md"
            onClick={moves.remove}
            icon={<ShellGlyph name="trash" size="md" tone="current" />}
          >
            {own.one.remove}
          </Button>
        </span>
      )}
      {shape.splitting ? null : (
        <Button variant="primary" size="md" onClick={moves.close}>
          {words.steel.done}
        </Button>
      )}
    </section>
  );
}

/**
 * *Split here*: where it cuts is asked by a tap on the walkway (or a corner pressed); a point too near an
 * end, or a design with no room for the second stretch, says why and offers no piece; else the piece
 * between is asked. *Back* leaves it as it was.
 */
function SplitActs({ facts }: { facts: WalksFacts }) {
  const { walks, words } = facts;
  const own = words.steel.walks;
  const format = useFormat();
  const { moves } = walks;
  const asks = useId();
  const cut = walks.shape?.cut ?? null;
  const said =
    cut === null
      ? own.shape.splitWhere
      : cut.refused === null
        ? own.shape.joinedBy
        : own.shape.refused(
            cut.refused,
            format.steelLength(WALK_SPLIT_LEAST_M, facts.units),
            STEEL_WALKS_MAX,
          );
  return (
    // A fieldset's legend stands outside its row and pushes the buttons down.
    // biome-ignore lint/a11y/useSemanticElements: a fieldset cannot lay its legend out in the row
    <div role="group" aria-labelledby={asks} className="hg-walks-bar-acts hg-walks-pieces">
      <span id={asks} className="hg-walks-label" aria-live="polite">
        {said}
      </span>
      {cut === null || cut.refused !== null
        ? null
        : WALK_PIECES.map((piece) => (
            <Button key={piece} variant="secondary" size="md" onClick={() => moves.piece(piece)}>
              {own.shape.pieces[piece]}
            </Button>
          ))}
      <Button variant="ghost" size="md" onClick={() => moves.split(false)}>
        {words.back}
      </Button>
    </div>
  );
}
