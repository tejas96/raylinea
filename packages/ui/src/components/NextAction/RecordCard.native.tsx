import { theme } from '@raylinea/theme';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
/* Cross-component imports in a native half point at the NATIVE file — see NextAction.native.tsx. */
import { GroundProvider, tileSurface } from '../../primitives/Ground/Ground.native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
import { isPendingInFlight } from '../ListRow/ListRow.pending';
import { renderPending } from '../PendingAction/PendingAction.native';
import { TileActions } from '../TileActions/TileActions.native';
import type { RecordCardProps } from './NextAction.types';
import { RecordFace, RecordSlots } from './RecordCardSlots.native';

// web-only parts: ChipGroup, Provenance — the marks and the tier are drawn by its child RecordCardSlots.native.

interface NativeRecordCardProps extends RecordCardProps {
  style?: StyleProp<ViewStyle>;
}

/**
 * The name, alone as it always was; with a `badge` beside it on one wrapping line, or a `line`
 * under it, the two sit in a name block. Nothing is drawn around a slot that is absent.
 */
function nameBlock(name: string, badge: ReactNode, line: ReactNode): ReactNode {
  const named = (
    <Text variant="body" style={styles.name}>
      {name}
    </Text>
  );
  if (!badge && !line) return named;
  return (
    <View style={styles.who}>
      {badge ? (
        <View style={styles.title}>
          {named}
          {badge}
        </View>
      ) : (
        named
      )}
      {line ? (
        <Text variant="body-sm" color="secondary">
          {line}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * The phone form of a table row: a face, name + chip, mono meta, next action.
 *
 * Platform mapping: the web half's absolutely-positioned sibling button exists because an HTML
 * control may not nest inside a `role="button"`. React Native has no such rule — a nested
 * Pressable in `action` swallows its own touch — so the card IS the Pressable here, and a control
 * in a slot still fires only itself; a tap on `detail` reaches the card. The web half's
 * hover/focus ring has no touch equivalent; the Pressable primitive's pressed state is the
 * feedback.
 *
 * `inline` indents every slot beside the face; `stacked` makes the face and the name a head row
 * and gives every slot the full width under it, spaced by the card's gap.
 */
export function RecordCard({
  name,
  initials,
  avatarTone = colors.accent,
  avatar,
  badge,
  line,
  chip,
  marks,
  meta = [],
  detail,
  action,
  onClick,
  ariaLabel,
  provenance,
  pending,
  muted = false,
  density = 'expressive',
  layout = 'inline',
  actions,
  style,
}: NativeRecordCardProps) {
  const pend = renderPending(pending);
  const stacked = layout === 'stacked';
  const face = <RecordFace avatar={avatar} initials={initials} name={name} tone={avatarTone} />;
  const head = (
    <View style={styles.head}>
      {nameBlock(name, badge, line)}
      {chip}
    </View>
  );
  const lead = (
    <View style={styles.lead}>
      {face}
      <View style={styles.leadHead}>{head}</View>
    </View>
  );
  const slots = (
    <RecordSlots
      marks={marks}
      meta={meta}
      provenance={provenance}
      detail={detail}
      pending={pend}
      action={action}
      stacked={stacked}
    />
  );

  /* The card is a tile, so a control inside it turns white. */
  const body: ReactNode = (
    <GroundProvider ground="tile">
      {stacked ? (
        <>
          {lead}
          {slots}
        </>
      ) : (
        <>
          {face}
          <View style={styles.body}>
            {head}
            {slots}
          </View>
        </>
      )}
      {actions ? (
        <View style={stacked ? null : styles.actionsInline}>
          <TileActions>{actions}</TileActions>
        </View>
      ) : null}
    </GroundProvider>
  );

  const frame = [
    tileSurface,
    styles.card,
    stacked ? styles.stacked : null,
    density === 'functional' ? styles.functional : styles.expressive,
    muted ? styles.muted : null,
    style,
  ];
  if (!onClick) return <View style={frame}>{body}</View>;
  if (stacked && (action || actions)) {
    return (
      <StackedWithAct
        frame={frame}
        onClick={onClick}
        ariaLabel={ariaLabel}
        busy={isPendingInFlight(pending)}
        lead={lead}
        words={
          <RecordSlots
            marks={marks}
            meta={meta}
            provenance={provenance}
            detail={detail}
            pending={pend}
            stacked
          />
        }
        action={action}
        actions={actions}
      />
    );
  }
  return (
    /* AN ACT IN FLIGHT IS SAID, NOT ONLY DRAWN. The web half puts `aria-busy` on the card;
       here the card IS the target, so `busy` rides the primitive's `accessibilityState` and is
       announced beside the record's name. A card with no `onClick` has no element of its own to
       carry it — a `View` with neither `accessible` nor a role is not an accessibility element, so
       the state would be present in the source and announced nowhere — and there the `PendingAction`
       line is the whole answer: it is a live region and it names the act in words. */
    <Pressable
      onPress={onClick}
      accessibilityLabel={ariaLabel || name}
      accessibilityState={{ busy: isPendingInFlight(pending) }}
      style={frame}
    >
      {body}
    </Pressable>
  );
}

/**
 * A CONTROL NEVER SITS INSIDE THE PRESS TARGET. RN touchables are accessibility elements, so a
 * card-wide target folded *Deactivate* and its reason into the card's name for VoiceOver. The target
 * holds the words, named by them unless the caller names it — a label would replace all of them —
 * and the act stands beside it, reachable and announced on its own.
 */
function StackedWithAct({
  frame,
  onClick,
  ariaLabel,
  busy,
  lead,
  words,
  action,
  actions,
}: {
  frame: StyleProp<ViewStyle>;
  onClick: () => void;
  ariaLabel: string | undefined;
  busy: boolean;
  lead: ReactNode;
  words: ReactNode;
  action: ReactNode;
  actions: ReactNode;
}) {
  return (
    <View style={frame}>
      <GroundProvider ground="tile">
        <Pressable
          onPress={onClick}
          {...(ariaLabel ? { accessibilityLabel: ariaLabel } : {})}
          accessibilityState={{ busy }}
          style={styles.stackedTarget}
        >
          {lead}
          {words}
        </Pressable>
        <RecordSlots meta={[]} pending={null} action={action} stacked />
        {actions ? <TileActions>{actions}</TileActions> : null}
      </GroundProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  /* The tile's look is `tileSurface`, spread first in the frame. Inline, the body's
     basis is 0, so only the full-width `actions` foot ever wraps to a row of its own. */
  card: {
    position: 'relative',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    gap: theme.spacing['sp-3'],
    minHeight: 44,
  },
  stacked: { flexDirection: 'column', flexWrap: 'nowrap', alignItems: 'stretch' },
  expressive: {
    padding: theme.spacing['sp-4'],
    borderRadius: theme.radius['r-card-expressive'],
  },
  functional: {
    padding: theme.spacing['sp-3'],
    borderRadius: theme.radius['r-card-functional'],
  },
  /* `muted` is PARKED, and it is never the pending treatment. */
  muted: { opacity: 0.6 },
  body: { flex: 1, minWidth: 0 },
  lead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing['sp-3'],
    minWidth: 0,
  },
  leadHead: { flex: 1, minWidth: 0 },
  /* Stretched: the press target is a `Pressable`, which centres what it holds, and a lone role
     badge sat in the middle of the card while two or more sat at its start. */
  stackedTarget: { gap: theme.spacing['sp-3'], alignItems: 'stretch' },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  name: { fontWeight: '700', letterSpacing: -0.15 },
  /* The name block: the name and its badge on one wrapping line, the line 2 under it. */
  who: { flexShrink: 1, minWidth: 0, gap: theme.spacing['sp-0-5'] },
  title: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.spacing['sp-2'],
  },
  /* The tile's foot, full width under everything. */
  actionsInline: { flexBasis: '100%', minWidth: 0 },
});
