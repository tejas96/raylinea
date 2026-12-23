import { theme } from '@raylinea/theme';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { GroundProvider, tileSurface, useGround } from '../../primitives/Ground/Ground.native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
/* Cross-component imports in a native half point at the NATIVE file: a folder barrel re-exports
   `./<Name>`, which tsc's bundler resolution reads as the WEB half even in the native project. */
import { renderActorClass } from '../ActorClass/ActorClass.native';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import { renderPending } from '../PendingAction/PendingAction.native';
import { materialsLineOf, stepStateOf } from './Checklist.logic';
import type { ChecklistItem, ChecklistRowProps, ChecklistWords } from './Checklist.types';

/* Off-scale design-system measurements: the box, its radius, and the row's own rhythm. */
const BOX = 22;
const BOX_RADIUS = 7;

/* A step is one tile: `tileSurface` draws its grey and its flat rest, and it keeps only
   its radius and padding — the web half's `.hg-checklist-row` on `Ground.css`'s tiles list. */
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: theme.spacing['sp-1'],
    alignItems: 'flex-start',
    paddingLeft: theme.spacing['sp-1'],
    paddingRight: theme.spacing['sp-3'],
    borderRadius: theme.radius['r-card-functional'],
  },
  rowDocument: {
    flexDirection: 'row',
    gap: theme.spacing['sp-3'],
    alignItems: 'flex-start',
    padding: theme.spacing['sp-3'],
    borderRadius: theme.radius['r-card-functional'],
  },
  /* The 44dp floor and the centring belong to the Pressable primitive; only the row-level fact
     that this column never shrinks is this component's to say. */
  toggle: { flexShrink: 0 },
  rowBody: { flex: 1, minWidth: 0, paddingVertical: 11 },
  box: {
    width: BOX,
    height: BOX,
    borderRadius: BOX_RADIUS,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /* RN has no inset shadow, so the resting box's `inset 0 0 0 1.5px --mark-subtle` ring is a
     real border of the same weight and colour. */
  boxResting: { borderWidth: 1.5, borderColor: colors['mark-subtle'] },
  boxDone: { backgroundColor: colors.success },
  boxWaiting: { opacity: 0.55 },
  body: { flex: 1, minWidth: 0, flexDirection: 'column', gap: 5 },
  titleRow: { flexDirection: 'row', gap: theme.spacing['sp-2'], alignItems: 'baseline' },
  evidence: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  attribution: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
});

function TickBox({
  done,
  waiting,
  printable,
}: {
  done: boolean;
  waiting?: boolean;
  printable?: boolean;
}) {
  const filled = done && printable !== true;
  /* The opposite of what holds it: white inside the step's tile. */
  const { controlFill } = useGround();
  return (
    <View
      style={[
        styles.box,
        { backgroundColor: controlFill },
        filled ? styles.boxDone : styles.boxResting,
        waiting === true ? styles.boxWaiting : null,
      ]}
    >
      {filled ? (
        <ShellGlyph
          name="check"
          size="dense"
          // biome-ignore lint/plugin/raw-white: on-accent — a knob or a mark on the accent or the dark fill
          ink={colors['text-inverse']}
        />
      ) : null}
    </View>
  );
}

function Body({
  item,
  number,
  words,
}: {
  item: ChecklistItem;
  number: string | number;
  words: ChecklistWords;
}) {
  /* Attribution is ActorClass's job — the same four classes the stream and the task list use.
     Only a DONE item has anyone to name. */
  const attribution =
    item.done === true ? renderActorClass(item.doneBy, { form: 'stream', size: 12 }) : null;
  const materials = materialsLineOf(item);
  return (
    <View style={styles.body}>
      <View style={styles.titleRow}>
        <Text variant="mono" color="tertiary" style={{ fontWeight: '700' }}>
          {String(number)}
        </Text>
        <Text variant="body" style={{ fontWeight: '600', letterSpacing: -0.15 }}>
          {item.title}
        </Text>
      </View>
      {item.detail === undefined ? null : (
        <Text variant="body-sm" color="secondary">
          {item.detail}
        </Text>
      )}
      {materials === null ? null : (
        <Text variant="caption" color="tertiary">
          <Text variant="caption" color="tertiary" style={{ fontWeight: '600' }}>
            {words.materials}{' '}
          </Text>
          {materials}
        </Text>
      )}
      {/* The proof. `href` cannot be followed from inside the design system — opening a URL
          is the host's act, not a component's — so the touch form fires `onOpen` and the caller
          decides where it goes. */}
      {item.evidence === undefined ? null : (
        <Pressable onPress={item.evidence.onOpen} style={styles.evidence}>
          <Text variant="body-sm" color="accent" style={{ fontWeight: '500' }}>
            {item.evidence.label ?? words.evidence}
          </Text>
          <ShellGlyph name="arrow-up-right" size="sm" ink={colors.accent} />
        </Pressable>
      )}
      {attribution !== null || item.doneAt !== undefined ? (
        <View style={styles.attribution}>
          {attribution}
          {attribution !== null && item.doneAt !== undefined ? (
            <Text variant="caption" color="tertiary">
              {'·'}
            </Text>
          ) : null}
          {item.doneAt}
        </View>
      ) : null}
      {/* The write in flight — PendingAction's line, never an optimistic flip of the box. */}
      {renderPending(item.pending, { size: 12 })}
    </View>
  );
}

/**
 * One step. **A tick is a server write, not a checkbox flip** — the box holds its previous state,
 * `item.pending` names the act, the row stays operable, and only confirmed data flips it.
 */
export function ChecklistRow({ item, number, onToggle, surface, words }: ChecklistRowProps) {
  const { done, waiting, tickLabel } = stepStateOf(item, words);

  if (surface === 'document') {
    return (
      /* Paper, not a tile: a printed checklist's rows lie on the sheet (`Ground.css`). */
      <View role="listitem" style={styles.rowDocument}>
        <TickBox done={done} printable />
        <Body item={item} number={number} words={words} />
      </View>
    );
  }

  return (
    /* The web half's row is an `<li>` in the group's `<ul>`, so the native row is a `listitem`. */
    <View role="listitem" style={[tileSurface, styles.row]}>
      <GroundProvider ground="tile">
        {/* The primitive carries the role AND the checked state, so this control says what it is
            without dropping to RN's own Pressable — and the 44dp floor comes with it. */}
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done, busy: waiting }}
          accessibilityLabel={tickLabel}
          onPress={() => onToggle?.(item, !done)}
          style={styles.toggle}
        >
          <TickBox done={done} waiting={waiting} />
        </Pressable>
        <View style={styles.rowBody}>
          <Body item={item} number={number} words={words} />
        </View>
      </GroundProvider>
    </View>
  );
}
