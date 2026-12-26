'use client';
import type { SteelRowLine, SteelRowsView } from '@raylinea/data/react';
import { CARD_FRAMES } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Checkbox, IconButton, Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import { type Ref, useId, useState } from 'react';
import { ROW_OPENS, useRowEnterOpens } from '../hooks/use-row-enter';
import { SteelSectionGlyph } from './StudioSteelArt';
import type { SheetStudio } from './StudioSteelSheetFrame';
import { holdsWord } from './steel-holds-word';

/** One row of All steel: its frame's section, its number, its panels and what holds them, its kilos. */
function RowLine({
  line,
  rows,
  studio,
  words,
}: {
  line: SteelRowLine;
  rows: SteelRowsView;
  studio: SheetStudio;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const own = words.steel.rows.list;
  const { moves } = studio.steel.hand;
  const { picked } = rows;
  const box = useId();
  const name = words.steel.rows.row.title(line.name);
  // Its legs, its rails or rail-less's brackets; a maker's kit or cable is said by its own name.
  const frame =
    line.ready === null ? null : (CARD_FRAMES.find((kind) => kind === line.ready) ?? null);
  const holds =
    holdsWord(line, line.ready, words.steel, line.postsOf) ??
    (frame === null ? words.steel.legs(line.legs) : words.steel.frame(frame));
  const said = own.line(line.panels, holds, line.changed);
  const kg = line.kg === null || line.kg === 0 ? null : format.withUnit(line.kg, 'kg');
  const body = (
    <>
      {line.size === null ? null : <SteelSectionGlyph size={line.size} />}
      <span className="hg-steel-more-said">
        <b>{name}</b>
        <span>{said}</span>
      </span>
      {kg === null ? null : <span className="hg-steel-hand-value">{kg}</span>}
    </>
  );
  if (picked !== null) {
    const on = picked.includes(line.table);
    return (
      <div className="hg-steel-hand-pick" data-on={on}>
        <Checkbox
          id={box}
          checked={on}
          ariaLabel={own.pick(line.name)}
          onChange={(next) =>
            moves.pickRows(next ? [...picked, line.table] : picked.filter((t) => t !== line.table))
          }
        />
        <label htmlFor={box} className="hg-steel-hand-line-press">
          {body}
        </label>
      </div>
    );
  }
  const lit = rows.lit === line.table;
  return (
    <div className="hg-steel-hand-pick" data-on={lit} {...{ [ROW_OPENS]: line.table }}>
      <Pressable
        className="hg-steel-hand-line-press"
        accessibilityState={{ selected: lit }}
        onPress={() => moves.lightRow(line.table)}
      >
        {body}
      </Pressable>
      <IconButton label={own.open} variant="ghost" onClick={() => moves.openRow(line.table, true)}>
        <ShellGlyph name="chevron-right" size="md" />
      </IconButton>
    </div>
  );
}

/** The walkway offer put off with *Not now* (`E26`, `E11`): it waits here, said once over the rows. */
function WalkLater({ studio, words }: { studio: SheetStudio; words: StudioCanvasWords }) {
  const own = words.steel.rows.list;
  const editable = studio.editing.kind === 'editor';
  return (
    <div className="hg-steel-hand-later">
      <ShellGlyph name="walkway" size="md" tone="current" />
      <span>{own.walkLater}</span>
      {editable ? (
        <Button variant="ghost" size="sm" onClick={studio.steel.walks.moves.open}>
          {own.walkOffer}
        </Button>
      ) : null}
    </div>
  );
}

/**
 * All steel: every row with its legs and kilos, grouped by roof; a tap lights
 * the row on the roof and in the list, the arrow — or Enter on the row — opens its numbers. *Undo my
 * changes…* asks first how many rows it takes back. *Pick many* ticks rows; *Change them* opens a row's
 * sheet whose one change goes to each picked row as its own, in one Undo.
 */
export function StudioSteelSheetRows({
  rows,
  studio,
  words,
  footRef,
}: {
  rows: SteelRowsView;
  studio: SheetStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const [asking, setAsking] = useState(false);
  const own = words.steel.rows.list;
  const { moves } = studio.steel.hand;
  useRowEnterOpens((table) => moves.openRow(table, true));
  const editable = studio.editing.kind === 'editor';
  const { picked } = rows;
  const all = rows.groups.flatMap((group) => group.rows.map((line) => line.table));
  const title = picked === null ? own.title : words.steel.rows.row.picked(picked.length);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet hg-steel-hand-sheet"
      data-part="steel-rows"
      aria-label={title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{title}</span>
            {picked === null ? (
              <span className="hg-steel-hand-sub">{own.rows(rows.count)}</span>
            ) : null}
          </span>
          <IconButton
            label={words.closeCard}
            variant="ghost"
            onClick={() => (picked === null ? studio.steel.moves.close() : moves.pickRows(null))}
          >
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        <div className="hg-steel-leg-body">
          {rows.walkLater && picked === null ? <WalkLater studio={studio} words={words} /> : null}
          {rows.groups.map((group) => (
            <div key={group.rows[0]?.table ?? 0} className="hg-steel-hand-list">
              {rows.groups.length > 1 ? (
                <h3 className="hg-steel-more-head">
                  {group.roof === null ? own.noRoof : words.steel.roofs.roofName(group.roof)}
                </h3>
              ) : null}
              {group.rows.map((line) => (
                <RowLine key={line.table} {...{ line, rows, studio, words }} />
              ))}
            </div>
          ))}
        </div>
        {asking ? (
          <div className="hg-steel-hand-ask" role="alertdialog" aria-label={own.ask(rows.changed)}>
            <p>
              <b>{own.ask(rows.changed)}</b> {own.askWhy}
            </p>
            <span className="hg-panels-acts">
              <Button variant="ghost" size="md" onClick={() => setAsking(false)}>
                {own.keep}
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  moves.allAutomatic();
                  setAsking(false);
                }}
              >
                {own.takeBack}
              </Button>
            </span>
          </div>
        ) : null}
        {editable ? (
          <div className="hg-panels-foot">
            {picked === null ? (
              <Button
                variant="ghost"
                size="md"
                disabled={rows.changed === 0}
                onClick={() => setAsking(true)}
              >
                {own.undo}
              </Button>
            ) : (
              <Button variant="ghost" size="md" onClick={() => moves.pickRows(all)}>
                {own.pickAll}
              </Button>
            )}
            <span className="hg-panels-acts">
              {picked === null ? (
                <Button variant="primary" size="md" onClick={() => moves.pickRows([])}>
                  {own.pickMany}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  disabled={!rows.changes}
                  onClick={moves.changeThem}
                >
                  {own.change}
                </Button>
              )}
            </span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
