import { theme } from '@raylinea/theme';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { useGround } from '../../primitives/Ground/Ground.native';
import { Text } from '../../primitives/Text/Text.native';
import { BrandBloom } from '../BrandBloom/BrandBloom.native';
import { EmptyScene } from '../EmptyScene/EmptyScene.native';
import { EMPTY_STATE_BLOOM, type EmptyStateProps } from './EmptyState.types';

interface NativeEmptyStateProps extends EmptyStateProps {
  style?: StyleProp<ViewStyle>;
}

/** Empty state: a calm line drawing, or a soft brand bloom behind a circular icon. */
export function EmptyState({
  icon,
  scene,
  title,
  description,
  action,
  glow = true,
  style,
}: NativeEmptyStateProps) {
  /* The icon well is the opposite of what holds it — see the web half. */
  const { controlFill } = useGround();
  return (
    <View style={[styles.root, style]}>
      <View style={styles.art}>
        {glow && scene === undefined ? <BrandBloom size={EMPTY_STATE_BLOOM} /> : null}
        {/* No glyph, no circle — see the web half. */}
        {scene === undefined ? null : <EmptyScene name={scene} />}
        {icon && scene === undefined ? (
          <View style={[styles.icon, { backgroundColor: controlFill }]}>{icon}</View>
        ) : null}
      </View>
      <Text variant="figure" align="center" style={styles.title}>
        {title}
      </Text>
      {description === undefined ? null : (
        <Text variant="body-sm" color="secondary" align="center" style={styles.description}>
          {description}
        </Text>
      )}
      {action === undefined ? null : <View style={styles.action}>{action}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  /* `flexGrow` centres the state in the room its page gives it; in a list's content, which does
     not grow, it stays where the rows would start. */
  root: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: theme.spacing['sp-12'],
    paddingHorizontal: theme.spacing['sp-6'],
    gap: theme.spacing['sp-2'],
  },
  art: {
    marginBottom: theme.spacing['sp-3'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 72,
    height: 72,
    borderRadius: theme.radius['r-pill'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: colors['text-primary'],
  },
  description: {
    maxWidth: 320,
  },
  action: {
    marginTop: theme.spacing['sp-4'],
  },
});
