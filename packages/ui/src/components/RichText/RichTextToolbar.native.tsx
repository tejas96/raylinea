import type { TranslatedText } from '@raylinea/contracts';
import { theme } from '@raylinea/theme';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { FIELD_BOX_EDGE } from '../../primitives/FieldBox/FieldBox.native';
import { useGround } from '../../primitives/Ground/Ground.native';
import { Pressable } from '../../primitives/Pressable/Pressable.native';
import { Text } from '../../primitives/Text/Text.native';
import type { ShellGlyphName } from '../AppShell/AppShell.types';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import type { ToolCommand } from './RichText.commands';
import { CMD, LINK_GLYPH } from './RichText.commands';
import type { RichTextTemplate, RichTextWords } from './RichText.types';

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 2,
    /* The bar's top and sides meet the well's always-drawn edge (FIELD_BOX_EDGE), so they give
       up its width and the buttons sit where the web's do. */
    paddingTop: 6 - FIELD_BOX_EDGE,
    paddingBottom: 6,
    paddingHorizontal: theme.spacing['sp-2'] - FIELD_BOX_EDGE,
    /* The tools sit on their own band, joined to the text box under it by one hairline. */
    backgroundColor: colors.fill,
    borderBottomWidth: 1,
    borderBottomColor: colors['line-strong'],
  },
  tool: { minWidth: 44, height: 44, borderRadius: theme.radius['r-pill'] },
  toolWide: { paddingHorizontal: theme.spacing['sp-3'] },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: colors['canvas-sunken'],
    marginHorizontal: 6,
  },
  templates: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 2 },
});

interface ToolButtonProps {
  active?: boolean;
  label: TranslatedText;
  glyph?: ShellGlyphName;
  /** The words drawn beside the glyph — a toolbar word, or a saved template's name. */
  word?: string;
  onPress: () => void;
}

/** Every toolbar target is a Pressable, so every one of them is 44px. */
function ToolButton({ active = false, label, glyph, word, onPress }: ToolButtonProps) {
  const tint = active ? colors['text-primary'] : colors['text-secondary'];
  /* A mark that is on: the control fill and ink, as the web's toolbar toggle. */
  const { controlFill } = useGround();
  return (
    <Pressable
      accessibilityLabel={label}
      /* WHETHER THE MARK IS ON, said rather than tinted: the filled pill is the
         sighted channel and `selected` is the spoken one — the web half's `aria-pressed={active}`,
         which the primitive maps to `accessibilityState.selected` here. */
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[
        styles.tool,
        word !== undefined ? styles.toolWide : null,
        active ? { backgroundColor: controlFill } : null,
      ]}
    >
      {word === undefined ? (
        glyph === undefined ? null : (
          <ShellGlyph name={glyph} size="sm" ink={tint} />
        )
      ) : (
        <Text variant="body-sm" color={active ? 'primary' : 'secondary'}>
          {word}
        </Text>
      )}
    </Pressable>
  );
}

interface RichTextToolbarProps {
  words: RichTextWords;
  marks: Partial<Record<ToolCommand['key'], boolean>>;
  disabled: boolean;
  hasLogo: boolean;
  linking: boolean;
  /** `RichTextProps.marksOnly`: the link and the logo are not offered. */
  marksOnly?: boolean;
  templates?: RichTextTemplate[];
  saveTemplateLabel: TranslatedText | undefined;
  onRun: (c: ToolCommand) => void;
  onToggleLink: () => void;
  onToggleLogo: () => void;
  onLoadTemplate?: (id: string) => void;
  onSaveAsTemplate?: () => void;
}

/**
 * The touch toolbar. Same closed mark set, same icons.
 *
 * The web half's `<select>` of saved templates has no RN equivalent that keeps a 44px target, so
 * the templates are a row of named Pressables — the same round trip, one tap instead of two.
 */
export function RichTextToolbar({
  words,
  marks,
  disabled,
  hasLogo,
  linking,
  marksOnly = false,
  templates,
  saveTemplateLabel,
  onRun,
  onToggleLink,
  onToggleLogo,
  onLoadTemplate,
  onSaveAsTemplate,
}: RichTextToolbarProps) {
  return (
    <View style={styles.bar} accessibilityRole="toolbar" accessibilityLabel={words.formatting}>
      {CMD.map((c) => (
        <ToolButton
          key={c.key}
          label={words[c.word]}
          glyph={c.glyph}
          active={marks[c.key] === true}
          onPress={() => onRun(c)}
        />
      ))}
      {marksOnly ? null : (
        <>
          <ToolButton
            label={words.link}
            glyph={LINK_GLYPH}
            active={linking}
            onPress={onToggleLink}
          />
          <View style={styles.divider} />
          <ToolButton
            label={hasLogo ? words.removeTheLogo : words.addTheLogo}
            word={hasLogo ? words.logoOn : words.addLogo}
            active={hasLogo}
            onPress={onToggleLogo}
          />
        </>
      )}
      {templates !== undefined && templates.length > 0 ? (
        <View style={styles.templates}>
          {templates.map((t) => (
            <ToolButton
              key={t.id}
              label={words.loadTemplateNamed(t.name)}
              word={t.name}
              onPress={() => {
                if (!disabled) onLoadTemplate?.(t.id);
              }}
            />
          ))}
        </View>
      ) : null}
      {onSaveAsTemplate !== undefined && saveTemplateLabel !== undefined ? (
        <ToolButton label={saveTemplateLabel} word={saveTemplateLabel} onPress={onSaveAsTemplate} />
      ) : null}
    </View>
  );
}
