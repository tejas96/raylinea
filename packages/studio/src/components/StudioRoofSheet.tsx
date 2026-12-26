'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { SheetRowKey, SteadyStudio, StudioScreen } from '@raylinea/data/react';
import type { RoofSheetRows, RoofSheetView } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { type FocusAfter, IconButton, landFocusOn, ShellGlyph, useFormat } from '@raylinea/ui';
import { type KeyboardEvent, type Ref, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { StudioDone } from './StudioDone';
import { StudioFaceRows } from './StudioFaceRows';
import { SheetMapFar, StudioSheetFit } from './StudioSheetFit';
import type { SheetFacts } from './StudioSheetRow';
import { StudioSheetRows } from './StudioSheetRows';
import { StudioSideRows } from './StudioSideSheet';

/**
 * A roof's sheet: one row per value — what it is, what it
 * is made of, its shape, its height, its slope and the shape's own numbers, its setback, and its
 * parapet with everything about its wall under the switch. A side tapped on the model shows its
 * own sheet in the roof's place, as does a face drawn by hand on an Any-shape roof; Back returns to
 * the roof's. It opens from the foot in the bar's place on every screen, at
 * most 40 % of the screen high, its rows scrolling inside; the camera frames above it. Delete sits at
 * the start of the foot, away from × and Done. A reader sees the values and no control.
 */
export function StudioRoofSheet({
  footRef,
  covered,
  sheet,
  studio,
  steady,
  words,
  map,
  phone,
}: {
  /** The sheet takes the bar's place at the foot: the camera frames above it. `null` while a panel covers it. */
  footRef: Ref<HTMLDivElement> | null;
  /** The material picker opened from it stands in its place: the sheet waits, unseen, to come back. */
  covered: boolean;
  sheet: RoofSheetView;
  studio: StudioScreen;
  /** What a height in hand does not move: the rows that do not show it take only this. */
  steady: SteadyStudio;
  words: StudioCanvasWords;
  /** The map, where focus goes when the sheet closes. */
  map: FocusAfter;
  phone: boolean;
}) {
  const format = useFormat();
  const { moves, sheetRows: rows, sheetPart: part, rowTapped, units } = studio;
  const title = useRef<HTMLSpanElement>(null);
  const body = useRef<HTMLDivElement>(null);
  // A sheet opened, or shown again as the picker that covered it closes, lands focus on its title,
  // so a keyboard or a screen reader starts there; one opened for a number of it, on that number.
  // biome-ignore lint/correctness/useExhaustiveDependencies: each roof or side opened is a new place to land
  useEffect(() => {
    if (covered) return;
    const asked = rowTapped?.focus === true ? rowControl(body.current, rowTapped.key) : null;
    (asked ?? title.current)?.focus();
  }, [sheet.roof, part, covered]);
  useLayoutEffect(() => {
    if (body.current !== null && rowTapped !== null) showRow(body.current, rowTapped.key);
  }, [rowTapped]);
  const facts = useMemo(() => ({ studio: steady, units, words }), [steady, units, words]);
  if (rows === null) return null;
  const heading = headingOf(studio, rows, words, (metres) => format.roofHeight(metres, units));
  const back = backOf(studio);
  const waits = waitsOf(studio, rows);
  const close = () => {
    moves.closeRoof();
    landFocusOn(map);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // A box had the Esc: it took its typing back, or went back to its slider.
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.stopPropagation();
    // Esc goes back one sheet, as the phone's back does; on the roof's own sheet it closes.
    if (part.kind !== 'roof') moves.backToRoof();
    else close();
  };
  return (
    <div
      ref={footRef}
      hidden={covered}
      className="hg-studio-glass hg-roof-sheet"
      data-room={phone ? 'phone' : 'desktop'}
      data-part={part.kind}
      role="dialog"
      aria-label={heading.title}
      onKeyDown={onKeyDown}
    >
      {part.kind === 'roof' ? (
        <SheetMapFar studio={studio} sheet={sheet} words={words} after={title} />
      ) : null}
      <div className="hg-roof-sheet-head">
        {back === null ? null : (
          <IconButton label={words.sheetBack} variant="ghost" onClick={back}>
            <ShellGlyph name="chevron-left" size="md" />
          </IconButton>
        )}
        <span className="hg-roof-sheet-names">
          <span ref={title} className="hg-roof-sheet-title hg-focus-target" tabIndex={-1}>
            {heading.title}
          </span>
          <span className="hg-roof-sheet-line">{heading.line}</span>
          {part.kind === 'roof' ? (
            <span className="hg-roof-sheet-area">{format.area(rows.areaM2, units)}</span>
          ) : null}
        </span>
        <span className="hg-roof-sheet-close">
          <IconButton label={words.sheetClose} variant="ghost" onClick={close}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </span>
      </div>
      {/* A side's sheet, a face's or the roof's: each slides in when it takes the place, at its
            top. Another roof's is new too: no scroll and no field's note goes with it. */}
      <div
        key={`${sheet.roof}-${partKeyOf(part)}`}
        ref={body}
        className="hg-roof-sheet-rows"
        data-part={part.kind}
      >
        <PartRows facts={facts} studio={studio} rows={rows} sheet={sheet} />
        {waits ? (
          <p className="hg-sheet-check">
            <span className="hg-sheet-dot" aria-hidden="true" />
            {words.checkOnSite}
          </p>
        ) : null}
        {part.kind === 'roof' ? (
          <StudioSheetFit studio={studio} sheet={sheet} words={words} />
        ) : null}
      </div>
      <SheetFoot
        studio={studio}
        rows={rows}
        words={words}
        onDone={(then) => {
          if (!moves.done()) return;
          then?.();
          landFocusOn(map);
        }}
        onDelete={() => {
          moves.deleteRoofAt(rows.roof);
          landFocusOn(map);
        }}
      />
    </div>
  );
}

/** What sets a row: its slider, or its box. */
const rowControl = (rows: HTMLElement | null, key: SheetRowKey) =>
  rows?.querySelector<HTMLElement>(`[data-row="${key}"] input`) ?? null;

/**
 * The row a tap on the model asks for goes to the top of the rows, at once and with no motion —
 * unless its name and its control already show: then nothing moves.
 */
function showRow(rows: HTMLElement, key: SheetRowKey): void {
  const row = rows.querySelector(`[data-row="${key}"]`);
  if (row === null) return;
  const room = rows.getBoundingClientRect();
  const control = row.querySelector('input') ?? row;
  const named = row.getBoundingClientRect().top >= room.top;
  if (named && control.getBoundingClientRect().bottom <= room.bottom) return;
  row.scrollIntoView({ block: 'start' });
}

/** What a part's rows slide in by: a new key each time another part takes the place. */
function partKeyOf(part: StudioScreen['sheetPart']): string {
  if (part.kind === 'side') return `side-${part.side}`;
  return part.kind === 'face' ? `face-${part.face}` : part.kind;
}

/** Whether the part shown waits for a person: its sheet then says once "Check it on site." */
function waitsOf(studio: StudioScreen, rows: RoofSheetRows): boolean {
  const part = studio.sheetPart;
  if (part.kind === 'side') return studio.sideRows?.waits ?? false;
  return part.kind === 'face' ? false : rows.waits;
}

/** The rows of the part shown: a side's, a face's or the roof's own. */
function PartRows({
  facts,
  studio,
  rows,
  sheet,
}: {
  facts: SheetFacts;
  studio: StudioScreen;
  rows: RoofSheetRows;
  sheet: RoofSheetView;
}) {
  const part = studio.sheetPart;
  if (part.kind === 'side' && studio.sideRows !== null) {
    return <StudioSideRows facts={facts} side={studio.sideRows} />;
  }
  if (part.kind === 'face' && studio.faceRows !== null) {
    return <StudioFaceRows facts={facts} face={studio.faceRows} />;
  }
  return (
    <StudioSheetRows facts={facts} rows={rows} sheet={sheet} heightEntry={studio.heightEntry} />
  );
}

/** The sheet's head: the roof's name and where it sits, or a side's way. */
function headingOf(
  studio: StudioScreen,
  rows: RoofSheetRows,
  words: StudioCanvasWords,
  heightOf: (metres: number) => string,
): { title: TranslatedText; line: TranslatedText } {
  const name = words.sheetRoof(rows.name);
  const { sheetPart: part, sideRows: side } = studio;
  if (part.kind === 'side' && side !== null) {
    return { title: words.thisSide, line: words.sideOf(side.name, side.faces) };
  }
  // A face Undo took away leaves the roof's own sheet, as its rows do.
  if (part.kind === 'face' && studio.faceRows !== null) {
    return { title: words.faceDrawing(part.face + 1), line: name };
  }
  return { title: name, line: words.rowSits(rows.sits, heightOf) };
}

/** Back: a side's sheet or a face's to the roof's; a sheet opened from Roofs, to Roofs. */
function backOf(studio: StudioScreen): (() => void) | null {
  if (studio.sheetPart.kind !== 'roof') return studio.moves.backToRoof;
  return studio.sheetFromRoofs ? studio.moves.backToRoofs : null;
}

/** Delete at the start of the foot, on the roof's own sheet; Done at its end. A reader has neither. */
function SheetFoot({
  studio,
  rows,
  words,
  onDone,
  onDelete,
}: {
  studio: StudioScreen;
  rows: RoofSheetRows;
  words: StudioCanvasWords;
  /** The sheet's numbers are kept and it closes; `then`: where it leads, once it has. */
  onDone: (then?: () => void) => void;
  onDelete: () => void;
}) {
  if (studio.editing.kind !== 'editor') return null;
  return (
    <div className="hg-roof-sheet-acts">
      {studio.sheetPart.kind === 'roof' ? (
        <IconButton label={words.rowDelete(rows.name)} variant="ghost" onClick={onDelete}>
          <ShellGlyph name="trash" size="md" tone="danger" />
        </IconButton>
      ) : null}
      {studio.panels.leadsBack ? (
        <StudioDone
          label={words.panel.backToPanels}
          onDone={() => onDone(studio.panels.moves.comeBack)}
        />
      ) : (
        <StudioDone
          label={words.sheetDone}
          icon={<ShellGlyph name="check" size="sm" />}
          onDone={() => onDone()}
        />
      )}
    </div>
  );
}
