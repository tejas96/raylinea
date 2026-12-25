'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { type SteelLengthTyping, steelLengthTypingOf } from '@raylinea/data/react';
import type { LengthTyped, SteelRange } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, Input, useFormat } from '@raylinea/ui';
import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { typedRefused, useRefusalStands } from '../hooks/use-done-keeps';
import { usePressLeaves } from '../hooks/use-press-away';

/*
 * The box a length is typed in beside its slider — of the steel, a thing, a row, a roof's sheet —: in
 * metres or in feet and inches, what is typed while it is in hand, and the blue *Done* beside it on a
 * phone. A roof's height and a side's length have the entry boxes of `StudioEntryBoxes`.
 */

/** The head of a card, a sheet or a length's own box: its × and its way back. */
const HEAD = '.hg-panels-head, .hg-roof-sheet-head, .hg-length-box-head';

/** A length this near the one standing is the same: nothing is saved. */
const SAME_M = 1e-4;

/** Two lengths in metres that are the same to the steel: setting one over the other saves nothing. */
export const sameLength = (a: number, b: number): boolean => Math.abs(a - b) <= SAME_M;
const SIGNS = ['′', '″'] as const;

export type Marks = StudioCanvasWords['steel']['marks'];

/**
 * A length as typed in its box: the text in hand (`null`: none typed), and whether it read as no length
 * inside the range.
 */
export interface LengthDraft {
  readonly draft: string | null;
  readonly wrong: boolean;
  /** The length the box holds now, as typed or as it stands; `null` for a text that is none, or one past the ends. */
  readonly now: number | null;
  readonly type: (text: string) => void;
  /** The typed length, set where it reads as one inside the range; `false` where it does not. */
  readonly keep: () => boolean;
  /** The typing taken back. */
  readonly back: () => void;
}

/**
 * A length as read, where it is one inside its range, else `null`. An end typed as it is said is that end:
 * said in whole inches or centimetres, it may read a hair past.
 */
export function lengthInside(
  read: number | null,
  { min, max }: SteelRange,
  { text }: SteelLengthTyping,
): number | null {
  if (read === null) return null;
  const end = Math.min(max, Math.max(min, read));
  return end === read || text(end) === text(read) ? end : null;
}

/** The text typed in a length's box, read in the reader's units when it is kept inside `typed`. */
export function useLengthDraft(
  metres: number,
  typed: SteelRange,
  typing: SteelLengthTyping,
  onSet: (metres: number) => void,
  /** Typed before the box was drawn: the digit that opened it from its slider. */
  start: string | null = null,
): LengthDraft {
  const [draft, setDraft] = useState<string | null>(start);
  // The length a refused text was typed over; `null` with none refused.
  const [refusedOver, setRefusedOver] = useState<number | null>(null);
  const wrong = refusedOver !== null;
  // Set from elsewhere since (Undo, its way back): the refused text goes, and the new length shows.
  if (wrong && !sameLength(refusedOver, metres)) {
    setDraft(null);
    setRefusedOver(null);
  }
  const now = draft === null ? metres : lengthInside(typing.read(draft), typed, typing);
  return {
    draft,
    wrong,
    now,
    type: (text) => {
      // The reason was about the text before this one.
      setRefusedOver(null);
      setDraft(text);
    },
    keep: () => {
      if (draft === null) return true;
      setRefusedOver(now === null ? metres : null);
      if (now === null) return false;
      setDraft(null);
      if (!sameLength(now, metres)) onSet(now);
      return true;
    },
    back: () => {
      setDraft(null);
      setRefusedOver(null);
    },
  };
}

/**
 * The blue *Done* beside a box being typed, drawn only while the phone's keyboard is up (`M24`): the
 * phone's decimal pad has no return key, so this is the way to keep what was typed.
 */
export function TypedDone({ label, onDone }: { label: TranslatedText; onDone: () => void }) {
  return (
    <span className="hg-steel-typed-done">
      <Button variant="primary" size="md" onClick={onDone}>
        {label}
      </Button>
    </span>
  );
}

/**
 * What may be typed, said under a box being typed (`M24`): with Enter and Esc where a keyboard is, short
 * on a touch screen.
 */
export function TypedRange({ range, marks }: { range: readonly [string, string]; marks: Marks }) {
  return (
    <>
      <span className="hg-steel-number-range">{marks.range(...range, false)}</span>
      <span className="hg-steel-number-range-short">{marks.range(...range, true)}</span>
    </>
  );
}

/**
 * A press on the box's own buttons (′, ″, *Done*) leaves the focus in the box: the phone's keyboard
 * stays up, and the sheet keeps its one row while the press lands.
 */
export const keepFocusInBox = (event: MouseEvent<HTMLElement>) => {
  if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
};

/**
 * The box a length is typed in: metres, or feet and inches with ′ and ″ beside it. It opens with the
 * length selected, so what is typed replaces it. Enter, *Done*, leaving it or a press outside it sets the
 * length; one past the range says the range, but × closes at once, the typing taken back. Esc takes the
 * typing back, or with nothing typed goes back to the slider: never the whole sheet.
 */
export function LengthBox({
  name,
  metres,
  range,
  typing,
  box,
  marks,
  focus,
  onClose,
  onDone = onClose,
}: {
  name: TranslatedText;
  metres: number;
  range: readonly [string, string];
  typing: SteelLengthTyping;
  box: LengthDraft;
  marks: Marks;
  /** Each new number lands the focus in the box; 0 leaves it where it is. */
  focus: number;
  /**
   * Back to the slider (or out of the box): after *Done* and Esc with nothing typed. `null` where there is
   * no slider now: *Done* leaves the box, and that Esc goes on to the sheet.
   */
  onClose: (() => void) | null;
  /** *Done* where it is not the way back: a length that has still to be set. */
  onDone?: (() => void) | null;
}) {
  const [signs, setSigns] = useState(0);
  // A length kept by Enter stands picked, as it did when the box opened: the next typed takes its place.
  const [kept, setKept] = useState(0);
  useEffect(() => {
    if (kept > 0) holder.current?.querySelector('input')?.select();
  }, [kept]);
  // On touch a press on the sheet's *Done*, a step's name or anything else outside never leaves the box
  // first, and the sheet it closes takes its row with it: the box is left before the press acts, so what
  // was typed is set.
  const holder = useRef<HTMLFieldSetElement>(null);
  useRefusalStands(holder, box.wrong);
  // Why it was refused comes under the box, which may stand at the edge of a card that scrolls.
  useEffect(() => {
    if (box.wrong) holder.current?.scrollIntoView({ block: 'nearest' });
  }, [box.wrong]);
  // A press on the head of the card or sheet (its ×, its way back) puts it aside: what was typed is
  // set where it reads as a length in range, else taken back with no word, so the one press closes.
  const closing = useRef(false);
  const leave = () => {
    if (box.keep()) return;
    if (closing.current) box.back();
    else typedRefused();
  };
  usePressLeaves(holder, box.draft !== null, (pressed) => {
    closing.current = pressed.closest(HEAD) !== null;
    const at = document.activeElement;
    // Drawn before the button pressed hears its click, so it goes on with the length just set.
    flushSync(() => {
      if (at instanceof HTMLElement && holder.current?.contains(at)) at.blur();
      else leave();
    });
    closing.current = false;
  });
  const onKey = (event: KeyboardEvent<HTMLFieldSetElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (box.keep()) setKept((times) => times + 1);
    }
    if (event.key === 'Escape' && (box.draft !== null || onClose !== null)) {
      event.preventDefault();
      if (box.draft === null) onClose?.();
      else box.back();
    }
  };
  // A press on ′ or ″ keeps the length half typed; leaving the box altogether sets it.
  const onLeave = (event: FocusEvent<HTMLFieldSetElement>) => {
    const to = event.relatedTarget;
    if (event.currentTarget.contains(to)) return;
    if (to instanceof Element && to.closest(HEAD) !== null) closing.current = true;
    leave();
    closing.current = false;
  };
  const text = box.draft ?? typing.text(metres);
  return (
    <fieldset
      ref={holder}
      className="hg-steel-number-typed"
      onKeyDown={onKey}
      onBlur={onLeave}
      onMouseDown={keepFocusInBox}
    >
      <Input
        label={name}
        labelSpokenOnly
        type="decimal"
        density="functional"
        value={text}
        onChange={box.type}
        focusRequest={focus + signs}
        selectOnFocus={box.draft === null}
        {...(box.wrong && { error: marks.notLength(...range) })}
        {...(typing.feet ? {} : { trailing: <span className="hg-steel-number-unit">m</span> })}
      />
      {typing.feet
        ? SIGNS.map((sign, at) => (
            <IconButton
              key={sign}
              label={at === 0 ? marks.feet : marks.inches}
              variant="ghost"
              onClick={() => {
                box.type(`${text}${sign}`);
                setSigns((times) => times + 1);
              }}
            >
              <span className="hg-steel-number-sign" aria-hidden="true">
                {sign}
              </span>
            </IconButton>
          ))
        : null}
      <TypedDone
        label={marks.done}
        onDone={() => {
          if (!box.keep()) return;
          if (onDone === null) holder.current?.querySelector('input')?.blur();
          else onDone();
        }}
      />
    </fieldset>
  );
}

/**
 * The box of a length beside a slider, whole: typed in the design's units, with what may be typed said
 * under it. The heading and the box never show two units.
 */
export function TypedLength({
  name,
  typed,
  marks,
  focus,
  start = null,
  onSet,
  onClose,
}: {
  name: TranslatedText;
  typed: LengthTyped;
  marks: Marks;
  /** Each new number lands the focus in the box; 0 leaves it where it is. */
  focus: number;
  /** The digit that opened the box from its slider. */
  start?: string | null;
  onSet: (metres: number) => void;
  /** Back to the slider; `null` where the length has none now (`LengthBox`). */
  onClose: (() => void) | null;
}) {
  const format = useFormat();
  const { metres, min, max, units } = typed;
  const typing = steelLengthTypingOf(units);
  const box = useLengthDraft(metres, typed, typing, onSet, start);
  const range = [format.steelLength(min, units), format.steelLength(max, units)] as const;
  return (
    <>
      <LengthBox {...{ name, metres, range, typing, box, marks, focus, onClose }} />
      {box.wrong ? null : <TypedRange range={range} marks={marks} />}
    </>
  );
}
