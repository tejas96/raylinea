import { useT } from '@raylinea/i18n/react';
import { useEffect, useId, useRef, useState } from 'react';
import { fieldBox } from '../../primitives/FieldBox';
import { cn } from '../../shadcn/cn';
import { FIELD_LABEL, FieldMessage } from '../../shadcn/field';
import { SegmentedControl } from '../SegmentedControl/SegmentedControl';
import { DrawnLine } from './DrawnLine';
import { InkActs } from './InkActs';
import { drawn, typed } from './SignaturePad.logic';
import type { Signature, SignaturePadProps, SignatureStroke } from './SignaturePad.types';

type Way = Signature['kind'];
const NO_INK: readonly SignatureStroke[] = [];

export function SignaturePad({
  label,
  value,
  onChange,
  disabled = false,
  helper,
  error,
}: SignaturePadProps) {
  const t = useT();
  const id = useId();
  const pad = useRef<HTMLDivElement>(null);
  /** The way in view while nothing is signed. */
  const [turned, setTurned] = useState<Way>('drawn');
  const way = value?.kind ?? turned;
  const [focus, setFocus] = useState(false);
  /** What the other way held, so a look at it loses nothing. */
  const aside = useRef<Signature | null>(null);
  const sent = useRef(value);
  useEffect(() => {
    // The caller emptied it: what was put aside is the last person's too.
    if (value === null && sent.current !== null) aside.current = null;
    sent.current = value;
  }, [value]);
  const send = (next: Signature | null, by: Way) => {
    sent.current = next;
    setTurned(by);
    onChange(next);
  };
  const strokes = value?.kind === 'drawn' ? value.strokes : NO_INK;
  const name = value?.kind === 'typed' ? value.name : '';
  const turnTo = (next: Way) => {
    // The switch also tells of a press on the way that is in view.
    if (next === way) return;
    const kept = aside.current;
    aside.current = value;
    send(kept?.kind === next ? kept : null, next);
  };
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset draws a box and a legend of its own
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={(error ?? helper) === undefined ? undefined : `${id}-note`}
      className="max-w-md min-w-0"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-4">
        <span id={`${id}-label`} className={FIELD_LABEL}>
          {label}
        </span>
        {disabled ? null : (
          <SegmentedControl
            ariaLabel={t('signature.way')}
            value={way}
            onChange={turnTo}
            options={[
              { value: 'drawn', label: t('signature.draw'), glyph: 'signature' },
              { value: 'typed', label: t('signature.type'), glyph: 'keyboard' },
            ]}
            className="mb-1.5"
          />
        )}
      </div>
      <div
        ref={pad}
        tabIndex={-1}
        data-slot="signature-pad"
        className="relative aspect-2/1 w-full overflow-hidden text-foreground outline-none"
        {...fieldBox({
          focused: focus,
          tone: error === undefined ? 'none' : 'error',
          disabled,
          density: 'expressive',
        })}
      >
        {/* The line to sign on. */}
        <span
          aria-hidden="true"
          className="absolute inset-x-[5%] top-[74%] border-0 border-t border-solid border-input"
        />
        {way === 'drawn' ? (
          <>
            <span
              aria-hidden="true"
              className={cn(
                'absolute inset-x-[5%] bottom-[30%] text-sm text-placeholder transition-opacity',
                strokes.length > 0 && 'opacity-0',
              )}
            >
              {disabled ? null : t('signature.drawHint')}
            </span>
            <DrawnLine
              {...{ strokes, disabled }}
              onStroke={(stroke) => send(drawn([...strokes, stroke]), 'drawn')}
            />
            <InkActs
              show={strokes.length > 0 && !disabled}
              pad={pad}
              onUndo={() => send(drawn(strokes.slice(0, -1)), 'drawn')}
              onClear={() => send(null, 'drawn')}
            />
          </>
        ) : (
          <input
            aria-label={t('signature.typeHint')}
            placeholder={t('signature.typeHint')}
            autoComplete="name"
            value={name}
            disabled={disabled}
            className="rl-text absolute inset-x-[5%] bottom-[26%] w-[90%] border-0 bg-transparent p-0 pb-1 text-ellipsis outline-none!"
            data-variant="display"
            onChange={(event) => send(typed(event.target.value), 'typed')}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
          />
        )}
      </div>
      <FieldMessage id={`${id}-note`} error={error} helper={helper} />
    </div>
  );
}
