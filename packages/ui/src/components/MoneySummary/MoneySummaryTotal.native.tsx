/* What the lines add up to (native) — or the reason they do not add up to a price. Same rules and
   the same words as the web half; `role="alert"` maps to an assertive live region.

   NO PRICE. A failed reconciliation is a defect and an unresolved line is not a zero,
   so on either the payable is not printed at all and `noPriceSentence` names the gap instead. */

import { theme } from '@raylinea/theme';
import type { TextStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../primitives/Text/Text.native';
import type { TextVariant } from '../../primitives/Text/Text.types';
import { TONE } from '../../primitives/Tone/tone.native';
import { useFormat } from '../MarketProvider/market-context';
import { renderProvenance } from '../Provenance/Provenance.native';
import { isPriceWithheld, noPriceSentence } from './MoneySummary.sentences';
import type { MoneySummaryProps, MoneySummaryWords, ResolvedMoney } from './MoneySummary.types';

/* The payable is one size on both surfaces here: the nearest screen role to `doc-fs-figure`, as the
   rows take `Text`'s screen variants. */
const figureStyle: TextStyle = {
  fontSize: theme.type.roles.h2.fontSize,
  lineHeight: theme.type.roles.h2.lineHeight,
  letterSpacing: theme.type.roles.h2.letterSpacing,
  fontWeight: '700',
};

const styles = StyleSheet.create({
  total: {
    marginTop: 10,
    paddingTop: theme.spacing['sp-3'],
    borderTopWidth: 1,
    borderTopColor: TONE.neutral.tint,
  },
  payable: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: theme.spacing['sp-4'],
  },
  payableLabel: { fontWeight: '700', letterSpacing: -0.15 },
  defect: { fontWeight: '500' },
  belowZero: { marginTop: 6 },
  provenance: { marginTop: 6 },
  reconciled: { marginTop: 6 },
  note: { marginTop: theme.spacing['sp-2'] },
});

export function MoneySummaryTotal({
  money,
  words,
  payableLabel,
  provenance,
  note,
  variant,
  smallVariant,
}: {
  /** The server's resolved equation — the one money path. */
  money: ResolvedMoney;
  words: MoneySummaryWords;
  payableLabel: string;
  provenance?: MoneySummaryProps['provenance'];
  note?: MoneySummaryProps['note'];
  /** The surface's own type step — `screen` or `document`, resolved once by the summary. */
  variant: TextVariant;
  smallVariant: TextVariant;
}) {
  const mkt = useFormat();

  return (
    <View style={styles.total}>
      {isPriceWithheld(money) ? (
        <View accessibilityRole="alert" accessibilityLiveRegion="assertive">
          <Text variant={variant} color="danger" style={styles.defect}>
            {noPriceSentence(money, mkt, words)}
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.payable}>
            <Text variant={variant} style={styles.payableLabel}>
              {payableLabel}
            </Text>
            <Text variant="mono" style={figureStyle}>
              {mkt.amount(money.payable)}
            </Text>
          </View>
          {money.zeroOrBelow ? (
            <View accessibilityRole="alert" accessibilityLiveRegion="assertive">
              <Text variant={smallVariant} color="warning" style={styles.belowZero}>
                {words.belowZero(mkt.amount(money.payable))}
              </Text>
            </View>
          ) : null}
          {provenance ? (
            <View style={styles.provenance}>{renderProvenance(provenance, { size: 12 })}</View>
          ) : null}
          {money.reconciliation?.agrees ? (
            <Text variant={smallVariant} color="secondary" style={styles.reconciled}>
              {words.reconciles(
                money.reconciliation.label,
                mkt.amount(money.reconciliation.amount),
              )}
            </Text>
          ) : null}
        </>
      )}
      {note ? (
        <Text variant={smallVariant} color="secondary" style={styles.note}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}
