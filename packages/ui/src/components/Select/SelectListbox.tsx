import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { renderActionReason } from '../ActionReason';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import type { SelectOption } from './Select.types';
import { middleOf, openingIndex } from './select-options';

interface SelectListboxProps {
  /** Index the trigger's `aria-activedescendant` points at. */
  activeIndex: number;
  /** `${autoId}-o${index}` builds each option id; the trigger points at the walked one. */
  idPrefix: string;
  labelText?: string;
  listId: string;
  /** Tallest the list may be inside the space that is actually visible. */
  maxHeight: number;
  onActivate: (index: number) => void;
  onCommit: (index: number) => void;
  options: readonly SelectOption[];
  up: boolean;
  value?: string;
}

/**
 * The e4 popover listbox. An option is a press tall, a disabled one keeps `aria-disabled` and a readable
 * label, and its reason is the SECOND LINE of the row — never a tooltip, never the label.
 *
 * The reason goes through `ActionReason`, which owns the barred-circle second channel and the
 * `--text-secondary` words: one treatment for every host that states why a control is off.
 */
export function SelectListbox({
  activeIndex,
  idPrefix,
  labelText,
  listId,
  maxHeight,
  onActivate,
  onCommit,
  options,
  up,
  value,
}: SelectListboxProps) {
  const list = useRef<HTMLUListElement>(null);
  const pointed = useRef<number | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the picked option stands in the middle as the list opens and as its room is measured — never as its options change.
  useLayoutEffect(() => {
    const box = list.current;
    const picked = box?.children[openingIndex(options, value)];
    if (box === null || !(picked instanceof HTMLElement)) return;
    box.scrollTop = middleOf(picked.offsetTop, picked.offsetHeight, box.clientHeight);
  }, [maxHeight]);
  // A key walks past the edge of a long list; the pointer is on an option that is in view already.
  useEffect(() => {
    const byHand = pointed.current === activeIndex;
    // For this move alone: a key may come back to the option the pointer rests on.
    pointed.current = null;
    if (!byHand) list.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);
  return (
    <ul
      ref={list}
      className="hg-select-list"
      id={listId}
      // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the reference markup is a <ul role="listbox"> — the combobox's popup, whose keys are handled on the trigger.
      role="listbox"
      tabIndex={-1}
      aria-label={labelText}
      data-up={up}
      style={{ maxHeight }}
    >
      {options.map((option, index) => {
        const selected = option.value === value;
        const disabled = option.disabled === true;
        const reason: ReactNode = disabled ? renderActionReason(option.disabledReason) : null;
        const hasReason = reason !== null;
        return (
          // biome-ignore lint/a11y/useKeyWithClickEvents: keys are handled on the combobox trigger, which never loses focus.
          // biome-ignore lint/a11y/useFocusableInteractive: an aria-activedescendant listbox must NOT put its options in the tab order — the trigger keeps focus and points at the walked option.
          <li
            key={option.value}
            className="hg-select-option"
            id={`${idPrefix}-o${index}`}
            // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the reference markup is a <li role="option"> inside the listbox.
            role="option"
            aria-selected={selected}
            aria-disabled={disabled ? true : undefined}
            data-active={index === activeIndex && !disabled}
            data-reason={hasReason}
            data-selected={selected}
            // A list that scrolls under a still pointer brings it over another option: only a hand moves it.
            onMouseMove={({ movementX, movementY }) => {
              if (movementX === 0 && movementY === 0) return;
              pointed.current = index;
              onActivate(index);
            }}
            onClick={() => onCommit(index)}
          >
            <span className="hg-select-option-line">
              <span className="hg-select-option-label">{option.label}</span>
              {selected ? (
                <span className="hg-select-tick">
                  <ShellGlyph name="check" size="sm" tone="current" />
                </span>
              ) : null}
            </span>
            {/* The reason is the second line — never the label, and never a tooltip. */}
            {reason}
          </li>
        );
      })}
    </ul>
  );
}
