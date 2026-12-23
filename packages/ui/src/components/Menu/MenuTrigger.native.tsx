import type { TranslatedText } from '@raylinea/contracts';
import { theme } from '@raylinea/theme';
import type { ReactElement } from 'react';
import { cloneElement } from 'react';
import { StyleSheet } from 'react-native';
import { useGround } from '../../primitives/Ground/Ground.native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { TONE } from '../../primitives/Tone/tone.native';
import { OverflowGlyph } from './MenuGlyphs.native';

/**
 * What the wrapper hands a caller-supplied trigger. Its own handler still runs first. The
 * handler is `onClick` on both platforms: that is every design-system control's contract
 * (Law 7), and a trigger handed `onPress` here was a dead control on the phone.
 */
type TriggerElement = ReactElement<{ disabled?: boolean; onClick?: () => void }>;

interface MenuTriggerProps {
  disabled: boolean;
  /** The menu's accessible name — also the default trigger's `accessibilityLabel`. */
  label: TranslatedText;
  onToggle: () => void;
  open: boolean;
  trigger?: ReactElement;
  /** The default trigger's look: bare, or on the control fill (`MenuProps['triggerLook']`). */
  look: 'plain' | 'surface';
}

/**
 * The trigger, in its own file the way the web half keeps it — so the one thing this control has to
 * announce is declared once per platform, in the same place.
 *
 * The web half also owns focus restore and the ArrowDown-to-open key; neither has a touch
 * counterpart, so the two acts here are tap-to-open and tap-to-close.
 */
export function MenuTrigger({ disabled, label, onToggle, open, trigger, look }: MenuTriggerProps) {
  const { controlFill } = useGround();
  if (trigger !== undefined) {
    return cloneElement(trigger as TriggerElement, {
      disabled,
      onClick: () => {
        (trigger as TriggerElement).props.onClick?.();
        onToggle();
      },
    });
  }

  return (
    <Pressable
      accessibilityLabel={label}
      /* THE MENU IS OPEN OR IT IS NOT, and the trigger says which — the web half's
         `aria-expanded={open}`. Without it the only channel is the tinted overflow dot. */
      accessibilityState={{ expanded: open }}
      disabled={disabled}
      onPress={onToggle}
      style={[
        styles.overflow,
        look === 'surface' ? { backgroundColor: controlFill } : undefined,
        open ? styles.overflowOpen : undefined,
      ]}
    >
      <OverflowGlyph />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overflow: {
    width: 44,
    height: 44,
    borderRadius: theme.radius['r-pill'],
  },
  overflowOpen: { backgroundColor: TONE.neutral.tint },
});
