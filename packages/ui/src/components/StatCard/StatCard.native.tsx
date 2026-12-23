/* StatCard (native) — same adjacency rule, same figure rule, same two delta facts.

   THE ADJACENCY RULE: the tier renders in the component's own `provenance` slot — directly under
   the value, above the delta and above `children`. Never in `children`.

   The web half's hover ring has no touch equivalent; the Pressable primitive's pressed state is
   what a finger gets instead, and it already owns the 44px floor (which a whole card clears many
   times over).

   Same decomposition as the web half: the two delta facts are `StatCardDelta`, and how the figure
   is written is `StatCard.format`, shared by both halves so the two print the same number. */

import { theme } from '@raylinea/theme';
import { useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { GroundProvider, glassTileSurface } from '../../primitives/Ground/Ground.native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
import { renderBand } from '../BandedFigure/BandChip.native';
import { useFormat } from '../MarketProvider';
import { renderGap } from '../NamedGap/NamedGap.native';
import { renderProvenance } from '../Provenance/Provenance.native';
import { retryOf, surfaceStateOf } from '../UnavailableNote/UnavailableNote.read';
import { formatStatValue } from './StatCard.format';
import type { StatCardProps } from './StatCard.types';
import { DELTA_DEFAULTS } from './StatCardDelta.logic';
import { StatCardDelta } from './StatCardDelta.native';
import { StatCardStates } from './StatCardStates.native';

const styles = StyleSheet.create({
  /* The tile's look is `glassTileSurface`, spread first in every frame. */
  card: {
    borderRadius: theme.radius['r-card-expressive'],
    padding: theme.spacing['sp-6'],
    overflow: 'hidden',
  },
  button: { alignItems: 'stretch', justifyContent: 'flex-start', width: '100%' },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: theme.spacing['sp-1'],
    marginTop: 10,
  },
  value: { fontWeight: '700' },
  band: { alignSelf: 'center', marginLeft: theme.spacing['sp-1'] },
  slot: { marginTop: 6 },
  gap: { marginTop: 10 },
});

interface NativeStatCardProps extends StatCardProps {
  style?: StyleProp<ViewStyle>;
}

export function StatCard({
  label,
  words,
  value,
  unit,
  money = false,
  compact = false,
  gap,
  delta,
  deltaDir = DELTA_DEFAULTS.dir,
  deltaSentiment = DELTA_DEFAULTS.sentiment,
  sentimentLabel,
  band,
  provenance,
  onClick,
  ariaLabel,
  read,
  emptyMessage,
  errorMessage,
  retryLabel,
  unavailableTitle,
  unavailableMessage,
  style,
  children,
}: NativeStatCardProps) {
  const state = surfaceStateOf(read);
  const onRetry = retryOf(read);
  /* The card's frame outlives its states, so focus lands on it once the retry has left. */
  const frame = useRef<View>(null);
  const f = useFormat();
  const gapNode = renderGap(gap, { scale: 'headline' });
  const shown = formatStatValue(value, { money, compact, format: f });
  const prov = gapNode ? null : renderProvenance(provenance, { size: 12 });
  const bandNode = gapNode ? null : renderBand(band, { size: 12 });

  const overline = (
    <Text variant="overline" color="tertiary">
      {label}
    </Text>
  );

  /* Every non-ready state returns here, and none of them prints a figure. */
  if (state !== 'ready') {
    return (
      <View ref={frame} style={[glassTileSurface, styles.card, style]}>
        <GroundProvider ground="tile">
          {overline}
          <StatCardStates
            state={state}
            loadingLabel={words.loading(label)}
            emptyMessage={emptyMessage}
            errorMessage={errorMessage}
            onRetry={onRetry}
            retryLabel={retryLabel}
            focusAfter={frame}
            unavailableTitle={unavailableTitle}
            unavailableMessage={unavailableMessage}
          />
        </GroundProvider>
      </View>
    );
  }

  /* The card is a tile, so a control inside it turns white. */
  const body = (
    <GroundProvider ground="tile">
      {overline}
      {/* An absent figure is named in the value's own footprint — never a dash, never a zero. */}
      {gapNode ? (
        <View style={styles.gap}>{gapNode}</View>
      ) : (
        <View style={styles.valueRow}>
          <Text variant="h1" style={styles.value}>
            {shown}
          </Text>
          {unit ? (
            <Text variant="body" color="secondary">
              {unit}
            </Text>
          ) : null}
          {bandNode ? <View style={styles.band}>{bandNode}</View> : null}
        </View>
      )}
      {/* The slot. Directly under the value, above everything else. Never beside a gap. */}
      {prov ? <View style={styles.slot}>{prov}</View> : null}
      <StatCardDelta
        delta={delta}
        dir={deltaDir}
        sentiment={deltaSentiment}
        sentimentLabel={sentimentLabel}
        words={words}
        suppressed={Boolean(gapNode)}
      />
      {children}
    </GroundProvider>
  );

  if (onClick) {
    return (
      <Pressable
        hostRef={frame}
        onPress={onClick}
        accessibilityLabel={ariaLabel}
        style={[glassTileSurface, styles.card, styles.button, style]}
      >
        {body}
      </Pressable>
    );
  }
  return (
    <View ref={frame} style={[glassTileSurface, styles.card, style]}>
      {body}
    </View>
  );
}
