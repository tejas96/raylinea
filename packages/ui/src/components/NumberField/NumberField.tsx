import type { CSSProperties } from 'react';
import { useId } from 'react';
import { classNames } from '../../primitives/class-names';
import { renderOverride } from '../FieldOverride';
import { renderProvenance } from '../Provenance';
import { renderAttribution } from '../ValueSource';
import { useNumberField } from './NumberField.state';
import type { NumberFieldProps } from './NumberField.types';
import { NumberFieldBox } from './NumberFieldBox';
import { NumberFieldMessage } from './NumberFieldMessage';

interface WebNumberFieldProps extends NumberFieldProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * Typed dimensions in the display unit that COMMIT ONCE on blur or Enter, never per keystroke
 * unless the caller asks for `commits="as-typed"`.
 * Empty or invalid never commits — the last good value returns. Escape cancels the edit.
 *
 * Money is not a dimension: `outOfRange="refuse"` writes nothing and states the constraint, and
 * `currency` drops the steppers. Precedence in the message slot: refusal → error → correction → hint.
 */
export function NumberField(props: WebNumberFieldProps) {
  const {
    words,
    focusRequest,
    label,
    labelSpokenOnly = false,
    ariaLabel,
    unit,
    hint,
    disabled = false,
    density = 'expressive',
    hero = false,
    plain = false,
    currency = false,
    provenance,
    override,
    attribution,
    refusalMessage,
    refusalPath,
    error,
    className,
    style,
  } = props;
  const autoId = useId();
  const { draft, showSteppers, danger } = useNumberField(props);

  const refused =
    draft.refusal === null
      ? null
      : (refusalMessage ?? (
          <>
            {draft.refusal}
            {refusalPath === undefined ? null : ' '}
            {refusalPath}
          </>
        ));
  const errId = `${autoId}-err`;
  const describedBy = error !== undefined && draft.refusal === null ? errId : undefined;

  return (
    <div className={classNames('hg-number-field', className)} style={style}>
      {label !== undefined ? (
        <label
          htmlFor={autoId}
          className={classNames(
            'hg-number-field-label',
            labelSpokenOnly ? 'hg-spoken-only' : undefined,
          )}
        >
          {label}
        </label>
      ) : null}
      <NumberFieldBox
        id={autoId}
        draft={draft}
        steppers={showSteppers}
        density={density}
        hero={hero}
        plain={plain}
        disabled={disabled}
        signed={props.min !== undefined && props.min < 0}
        danger={danger}
        label={label}
        ariaLabel={label === undefined ? ariaLabel : undefined}
        unit={unit}
        currency={currency}
        focusRequest={focusRequest}
        words={words}
        describedBy={describedBy}
      />
      <NumberFieldSlots
        override={override}
        attribution={attribution}
        // A tier says where a figure came from; an empty box holds no figure to say it of.
        provenance={props.value === undefined ? undefined : provenance}
        label={label}
      />
      <NumberFieldMessage
        errId={errId}
        refused={refused}
        error={error}
        correction={draft.correction}
        hint={hint}
      />
    </div>
  );
}

/**
 * The two lines between the box and its message, each owned by the component that draws it
 * everywhere else: `FieldOverride` for "a person replaced the derived default", and
 * `ValueSource` for "which layer supplied this".
 *
 * ONE OF THOSE TWO, NEVER BOTH — an overridden value's own line already says "yours, not the
 * layer's", and two markers under one number make the reader work out which is speaking. Resolving
 * the override first is the enforcement: whatever it returns occupies the slot.
 *
 * Provenance is a DIFFERENT AXIS and keeps its own slot below, directly under the value it
 * qualifies and above the hint — the same adjacency rule StatCard applies, so an edited number and
 * a displayed one read identically.
 */
function NumberFieldSlots({
  override,
  attribution,
  provenance,
  label,
}: Pick<NumberFieldProps, 'override' | 'attribution' | 'provenance' | 'label'>) {
  const overrideNode = renderOverride(override);
  const attributionNode =
    overrideNode === null ? renderAttribution(attribution, { fieldName: label }) : null;
  const provenanceNode = renderProvenance(provenance, { size: 12 });

  return (
    <>
      {overrideNode === null ? null : <div className="hg-number-field-slot">{overrideNode}</div>}
      {attributionNode === null ? null : (
        <div className="hg-number-field-slot">{attributionNode}</div>
      )}
      {provenanceNode === null ? null : (
        <div className="hg-number-field-provenance">{provenanceNode}</div>
      )}
    </>
  );
}
