import { theme } from '@raylinea/theme';
import { useEffect, useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { Portal } from '../../primitives/Portal/Portal.native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { focusScreenReaderOn } from '../../primitives/screen-reader-focus.native';
import { useCloseOnBack } from '../../primitives/use-close-on-back.native';
import { explainerGeometry, INERT_TRIGGER } from './Explainer.logic';
import type { ExplainerProps, ExplainerTriggerProps } from './Explainer.types';
import { ExplainerBubble } from './ExplainerBubble.native';
import { InfoGlyph } from './ExplainerParts.native';
import { useExplainer } from './use-explainer';
import { useExplainerPlace } from './use-explainer-place.native';

type NativeExplainerProps = ExplainerProps & {
  style?: StyleProp<ViewStyle>;
};

/**
 * The ask, the same object as the web half — a bubble anchored to its "i", never a sheet.
 *
 * WEB BEHAVIOURS MAPPED FOR TOUCH:
 * · Hover has no touch equivalent; the `hover` prop is not read here, and tap is the way in.
 * · The document's outside-tap listener becomes a transparent catcher over the window, as `Menu`'s
 *   scrim is. React Native has no window scroll event, so a scroll that starts outside the bubble
 *   closes it as an outside touch.
 * · Escape is the Android back button and VoiceOver's escape gesture. DOM focus is the screen reader's: it moves into the bubble
 *   on a tap and back to the trigger on closing; iOS hears each new page announced.
 * · `position: absolute` beside the trigger becomes the trigger measured where it rests plus the `Portal`, so nothing
 *   above the ask can clip it; `within` is measured the same way.
 * · A host's control given as `trigger` sits in the same measured wrapper the "i" does, so it opens,
 *   closes and places the bubble exactly as the "i"; the screen reader's focus returns to the
 *   host's own control, which hands itself over through `ref`.
 */
export function Explainer(props: NativeExplainerProps) {
  const { label, density = 'expressive', inset = false, glyph } = props;
  const ask = useExplainer(props);
  const trigger = useRef<View>(null);
  /* The host's own control, when one is the trigger: focus returns to it, not to the wrapper. */
  const host = useRef<object | null>(null);
  const bubble = useRef<View>(null);
  const geometry = explainerGeometry(density);
  const { placed, cap, onLayout } = useExplainerPlace({
    isOpen: ask.isOpen,
    content: ask.content,
    trigger,
    within: props.within,
    placement: props.placement ?? 'bottom',
    density,
    maxWidth: props.maxWidth,
  });

  const close = (reason: 'trigger' | 'outside' | 'escape') => {
    ask.hide(reason);
    focusScreenReaderOn(() => host.current ?? trigger.current);
  };

  useCloseOnBack(ask.isOpen, () => close('escape'));

  const isPlaced = placed !== null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: moves the reader in once, as the bubble lands; `openedBy` is a ref.
  useEffect(() => {
    if (isPlaced && ask.openedBy.current === 'trigger') focusScreenReaderOn(() => bubble.current);
  }, [isPlaced]);

  const position = ask.pager?.position;
  const spoken = typeof ask.content === 'string' ? ask.content : undefined;
  useEffect(() => {
    if (position !== undefined) {
      AccessibilityInfo.announceForAccessibility(
        spoken === undefined ? position : `${spoken} ${position}`,
      );
    }
  }, [position, spoken]);

  const press = () => (ask.isOpen ? close('trigger') : ask.show('trigger'));
  const triggerProps: ExplainerTriggerProps = {
    onPress: press,
    expanded: ask.isOpen,
    ref: (node) => {
      host.current = node;
    },
  };

  /* A host's control is the host's act, not an ask for nothing: it stays, with no bubble behind it. */
  if (ask.empty) return props.trigger === undefined ? null : props.trigger(INERT_TRIGGER);
  return (
    <View ref={trigger} collapsable={false} style={[styles.wrap, props.style]}>
      {props.trigger === undefined ? (
        <Pressable
          accessibilityLabel={label}
          accessibilityState={{ expanded: ask.isOpen }}
          onPress={press}
          style={[
            styles.trigger,
            ask.isOpen ? styles.triggerOpen : undefined,
            inset ? { margin: -(44 - geometry.visual) / 2 } : undefined,
          ]}
        >
          {glyph ?? (
            <InfoGlyph
              size={geometry.glyph}
              color={ask.isOpen ? colors.accent : colors['text-secondary']}
            />
          )}
        </Pressable>
      ) : (
        props.trigger(triggerProps)
      )}
      {ask.isOpen ? (
        <Portal>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            onTouchStart={() => close('outside')}
            style={styles.catcher}
          />
          <ExplainerBubble
            bubbleRef={bubble}
            label={label}
            title={props.title}
            density={density}
            placed={placed}
            cap={cap}
            onLayout={onLayout}
            content={ask.content}
            pager={ask.pager}
            action={props.action}
            showsAction={ask.showsAction}
            onMove={ask.move}
            onEscape={() => close('escape')}
          />
        </Portal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'flex-start' },
  trigger: {
    width: 44,
    height: 44,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius['r-pill'],
  },
  triggerOpen: { backgroundColor: colors['accent-subtle'] },
  catcher: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
});
