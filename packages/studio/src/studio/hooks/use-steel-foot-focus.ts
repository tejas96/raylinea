'use client';
import { type Ref, type RefCallback, useCallback, useEffect, useRef } from 'react';
import { focusFor, useKeyLast } from './use-key-last';

/** What takes a key press. */
const CONTROLS = 'button, [href], input, select, textarea, [tabindex]';
/** A box a person types in: never given the focus, so a phone's keyboard never opens by itself. */
const TYPED = 'input:not([type="range"], [type="checkbox"], [type="radio"]), textarea';

/** A control as found again once its part is drawn anew: its name (`nameOf`), and which of that name. */
interface Spot {
  readonly name: string;
  readonly nth: number;
}

/** One part opened at the foot, and the control it was opened from. */
interface Opened {
  readonly part: string;
  readonly from: Spot | null;
}

/** `data-opener` around a control names it where its own name holds a figure, which the part it opens may change. */
const nameOf = (control: Element): string =>
  control.closest<HTMLElement>('[data-opener]')?.dataset.opener ??
  control.getAttribute('aria-label') ??
  control.textContent?.trim() ??
  '';

/** The controls the Tab key stops on, in their order, inside `within`. */
function tabStops(within: ParentNode): HTMLElement[] {
  return [...within.querySelectorAll<HTMLElement>(CONTROLS)].filter(
    (control) =>
      !control.matches(
        ':disabled, [tabindex="-1"], [aria-hidden="true"], [aria-hidden="true"] *',
      ) && control.getClientRects().length > 0,
  );
}

function spotOf(control: HTMLElement, studio: ParentNode): Spot {
  const name = nameOf(control);
  const named = tabStops(studio).filter((each) => nameOf(each) === name);
  return { name, nth: Math.max(0, named.indexOf(control)) };
}

const foundAt = (spot: Spot, studio: ParentNode): HTMLElement | null =>
  tabStops(studio).filter((each) => nameOf(each) === spot.name)[spot.nth] ?? null;

/** What a part is for, where it has one: a number's slider, the frame or the choice in force. */
const PICKS = 'input[type="range"], [role="slider"], [role="radio"][aria-checked="true"]';

/** What takes a sign back, and what makes a file: a key still held from the control that opened the part never presses it. */
const NEVER_HELD = '.hg-approval-card-acts *, [data-part="drawings"] .hg-side-foot *';

/**
 * Where the focus lands in a part that opens: under its head (its × and back arrow come after what the
 * part is for), its first slider or choice in force, else its first control.
 */
function firstOf(part: HTMLElement): HTMLElement | null {
  const stops = tabStops(part).filter((control) => !control.matches(`${TYPED}, ${NEVER_HELD}`));
  const head = part.querySelector('.hg-panels-head');
  const body = stops.filter((control) => head === null || !head.contains(control));
  return body.find((control) => control.matches(PICKS)) ?? body[0] ?? stops[0] ?? null;
}

/** Where the focus is moved, and whether the person's last act was a key: then it shows its ring. */
interface Moved {
  readonly studio: ParentNode;
  readonly keyed: boolean;
}

const QUIET: FocusOptions = { preventScroll: true };

/** The first control found again of the parts closed, the newest first; `false` with none. */
function givenBack(closed: readonly Opened[], { studio, keyed }: Moved): boolean {
  return [...closed].reverse().some((one) => {
    const control = one.from === null ? null : foundAt(one.from, studio);
    focusFor(control, keyed, QUIET);
    return control !== null;
  });
}

/**
 * The parts open at the foot once `node` stands there (`null`: none), and the focus moved to suit: into
 * a part that opened, back to the control a closed part came from where the focus was in it.
 */
function focusSettled(
  node: HTMLElement | null,
  opened: readonly Opened[],
  { from, inPart }: { readonly from: Spot | null; readonly inPart: boolean },
  moved: Moved,
): Opened[] {
  // Whatever took the dropped focus since (the map, the bar's blue button) took it by itself.
  if (node === null) {
    if (inPart) givenBack(opened, moved);
    return [];
  }
  const part = node.dataset.part ?? '';
  const at = opened.findIndex((one) => one.part === part);
  if (at >= 0) {
    // Back to a part opened before: the parts over it are closed.
    if (inPart && !givenBack(opened.slice(at + 1), moved)) {
      focusFor(firstOf(node), moved.keyed, QUIET);
    }
    return opened.slice(0, at + 1);
  }
  if (!node.contains(document.activeElement)) focusFor(firstOf(node), moved.keyed, QUIET);
  return [...opened, { part, from }];
}

/**
 * The keyboard's way through the Structure step's foot, the web's platform
 * adapter: a part that opens there — the card, a sheet, a view — takes the focus on its first slider or
 * choice, else its first control, so the arrows then move that control, never the map; closed, the focus
 * goes back to the control that opened it, found again where its part was drawn anew (All steel's row
 * after a row's sheet, the bar's place after a sheet). A focus the person moved elsewhere (a press on the
 * map) stays there; its ring shows only after a key (`focusFor`). The returned ref stands in for
 * `footRef` on the part.
 */
export function useSteelFootFocus(footRef: Ref<HTMLElement> | null): RefCallback<HTMLElement> {
  const shown = useRef<HTMLElement | null>(null);
  const keyed = useKeyLast();
  /** The part at the foot while it stands, kept across a moment with no ref. */
  const kept = useRef<HTMLElement | null>(null);
  const opened = useRef<Opened[]>([]);
  /** The control that held the focus last, and whether it stood in the part at the foot. */
  const last = useRef<{ readonly spot: Spot | null; readonly inPart: boolean }>({
    spot: null,
    inPart: false,
  });
  useEffect(() => {
    const onFocus = (event: FocusEvent) => {
      const control = event.target;
      if (!(control instanceof HTMLElement)) return;
      const studio = control.closest('.hg-studio');
      if (studio === null) return;
      const inPart = shown.current?.contains(control) ?? false;
      // The map takes the focus when it drops to the page: that is no control a part was opened from.
      if (control.classList.contains('hg-studio-scene')) {
        last.current = { spot: null, inPart };
        return;
      }
      last.current = { spot: spotOf(control, studio), inPart };
    };
    document.addEventListener('focusin', onFocus);
    return () => document.removeEventListener('focusin', onFocus);
  }, []);
  return useCallback(
    (node: HTMLElement | null) => {
      if (typeof footRef === 'function') footRef(node);
      else if (footRef !== null) footRef.current = node;
      shown.current = node;
      // The same part given again (its ref changed hands): nothing opened or closed.
      if (node !== null && node === kept.current) return;
      if (node !== null) kept.current = node;
      // Read now, before the map takes the focus the closed part dropped.
      const { spot: from, inPart } = last.current;
      const studio = (node ?? kept.current)?.closest('.hg-studio') ?? document;
      // A frame on: the part is laid out and the parts that stepped aside for it are back.
      requestAnimationFrame(() => {
        if (shown.current !== node) return;
        if (node === null) kept.current = null;
        opened.current = focusSettled(
          node,
          opened.current,
          { from, inPart },
          { studio, keyed: keyed.current },
        );
      });
    },
    [footRef, keyed],
  );
}
