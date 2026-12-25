import { theme } from '@raylinea/theme';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../primitives/Text/Text.native';
import { renderOverride } from '../FieldOverride/FieldOverride.native';
import { renderProvenance } from '../Provenance/Provenance.native';
import { renderAttribution } from '../ValueSource/ValueSource.native';
import { useNumberField } from './NumberField.state';
import type { NumberFieldProps } from './NumberField.types';
import { NumberFieldBox } from './NumberFieldBox.native';
import { NumberFieldMessage } from './NumberFieldMessage.native';

interface NativeNumberFieldProps extends NumberFieldProps {
  style?: StyleProp<ViewStyle>;
}

const styles = StyleSheet.create({
  label: { marginBottom: theme.spacing['sp-2'] },
  slot: { marginTop: theme.spacing['sp-2'], marginHorizontal: 2 },
  provenance: { marginTop: 6, marginHorizontal: 2 },
});

/**
 * Typed dimensions on touch. Commits once on blur or the keyboard's Done key, never per
 * keystroke unless the caller asks for `commits="as-typed"`; empty or invalid restores the last
 * good value.
 *
 * Escape has no touch equivalent — a cancel gesture would be invented UI, and blurring already
 * commits nothing when the draft is empty or invalid. ArrowUp/ArrowDown likewise: the +/− targets
 * ARE the nudge on touch, and each is a Pressable, so each is 44px.
 */
export function NumberField(props: NativeNumberFieldProps) {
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
    style,
  } = props;
  const { draft, showSteppers, danger } = useNumberField(props);

  const refused =
    draft.refusal === null
      ? null
      : (refusalMessage ?? (
          <Text variant="field-helper" color="danger">
            {draft.refusal}
            {refusalPath === undefined ? null : ' '}
            {refusalPath}
          </Text>
        ));

  return (
    <View style={style}>
      {label !== undefined && !labelSpokenOnly ? (
        <Text variant="field-label" color="secondary" style={styles.label}>
          {label}
        </Text>
      ) : null}
      <NumberFieldBox
        draft={draft}
        steppers={showSteppers}
        density={density}
        hero={hero}
        plain={plain}
        disabled={disabled}
        signed={props.min !== undefined && props.min < 0}
        danger={danger}
        name={label ?? ariaLabel}
        unit={unit}
        currency={currency}
        focusRequest={focusRequest}
        words={words}
      />
      <NumberFieldSlots
        override={override}
        attribution={attribution}
        // A tier says where a figure came from; an empty box holds no figure to say it of.
        provenance={props.value === undefined ? undefined : provenance}
        label={label}
      />
      <NumberFieldMessage
        refused={refused}
        error={error}
        correction={draft.correction}
        hint={hint}
      />
    </View>
  );
}

/**
 * Same two owners and the same slot rule as the web half. `FieldOverride` draws "a person replaced
 * the derived default", `ValueSource` draws "which layer supplied this", and
 * resolving the override first enforces ONE OF THE TWO, NEVER BOTH. Provenance is a different axis
 * and keeps its own slot below, directly under the value it qualifies and above the hint.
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
      {overrideNode === null ? null : <View style={styles.slot}>{overrideNode}</View>}
      {attributionNode === null ? null : <View style={styles.slot}>{attributionNode}</View>}
      {provenanceNode === null ? null : <View style={styles.provenance}>{provenanceNode}</View>}
    </>
  );
}
