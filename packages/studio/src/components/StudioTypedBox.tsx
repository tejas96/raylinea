'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { FigureTyped, NumberTyped } from '@raylinea/domain';
import { numberFieldWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { NumberField } from '@raylinea/ui';
import { useRef } from 'react';
import { typedRefused, useDoneKeeps } from '../hooks/use-done-keeps';
import { keepFocusInBox, type Marks, TypedDone, TypedLength } from './StudioSteelLengthBox';

interface BoxFacts {
  readonly name: TranslatedText;
  readonly marks: Marks;
  /** Each new number lands the focus in the box; 0 leaves it where it is. */
  readonly focus: number;
  /** The digit that opened the box from its slider. */
  readonly start?: string | null;
  /** − and + beside the figure; off where its slider keeps them. */
  readonly steppers?: boolean;
  /** Why a figure past its ends is refused, said after the ends; `null`: the ends say it. */
  readonly why?: TranslatedText | null;
  /** Places after the point the box keeps: 0 for a count. */
  readonly precision?: number;
  /** The number set, in the unit it is stored in. */
  readonly onSet: (value: number) => void;
  /**
   * Back to the slider: *Done*, and Esc. `null` where the number has none now (it stands past the
   * slider's ends): *Done* leaves the box, and Esc with nothing typed goes on to the sheet.
   */
  readonly onClose: (() => void) | null;
}

/**
 * The box a number is typed in beside its slider, in every step of the studio: a length in the design's
 * own units, else the figure with its unit. What is no such number, or lies past its ends, changes nothing
 * and says why; *Done* stands beside it while the phone's keyboard is up.
 */
export function StudioTypedBox({ typed, ...facts }: BoxFacts & { readonly typed: NumberTyped }) {
  if (typed.of === 'length') return <TypedLength typed={typed} {...facts} />;
  return <TypedFigure typed={typed} {...facts} />;
}

/** With no slider to go back to, the box itself stays. */
const STAYS = () => undefined;

function TypedFigure({
  name,
  typed,
  marks,
  focus,
  start = null,
  steppers = true,
  precision,
  why = null,
  onSet,
  onClose,
}: BoxFacts & { readonly typed: FigureTyped }) {
  const t = useTranslate();
  const done = useDoneKeeps(onClose ?? STAYS);
  // Something was typed since the box was entered, or as it opened: Esc is for that first.
  const typing = useRef(start !== null);
  return (
    <fieldset
      className="hg-steel-number-typed"
      onMouseDown={keepFocusInBox}
      onInput={() => {
        typing.current = true;
      }}
      onKeyDown={(event) => {
        // The field took its typing back on Esc (`NumberField`); then the slider, never the whole card.
        if (event.key !== 'Escape' || (onClose === null && !typing.current)) return;
        event.preventDefault();
        typing.current = false;
        onClose?.();
      }}
    >
      <NumberField
        label={name}
        labelSpokenOnly
        value={typed.value}
        min={typed.min}
        max={typed.max}
        step={typed.step}
        unit={typed.unit}
        steppers={steppers}
        density="functional"
        outOfRange="refuse"
        words={numberFieldWords(t)}
        focusRequest={focus}
        {...(precision === undefined ? {} : { precision })}
        {...(start === null ? {} : { startDraft: start })}
        {...(why === null ? {} : { refusalPath: why })}
        onRefused={typedRefused}
        onCommit={(value) => {
          typing.current = false;
          onSet(typed.back(value));
        }}
      />
      <TypedDone label={marks.done} onDone={done} />
    </fieldset>
  );
}
