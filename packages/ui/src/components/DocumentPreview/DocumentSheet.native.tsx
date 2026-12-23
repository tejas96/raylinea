import type { TranslatedText } from '@raylinea/contracts';
import { theme } from '@raylinea/theme';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../primitives/Color/colors';
import { Text } from '../../primitives/Text/Text.native';
import { TONE } from '../../primitives/Tone/tone.native';

/* The sheet's own vocabulary. Same split as DocumentPreview.css: every COLOUR is a theme token,
   while the type sizes (8–17dp) and paddings (20/28dp) are the print geometry of a 480dp design
   sheet that is scaled as a whole — a document's letterhead is not a card, so the app's 4dp
   spacing scale and 12dp type floor do not describe it. */

const sans = theme.type.families.sans;
const mono = theme.type.families.mono;
/* Titles on paper take the display face, as the web sheet's do. */
const display = theme.type.families.display;
const ink = colors['text-primary'];
const muted = colors['text-secondary'];
const faint = colors['text-tertiary'];

export const docStyles = StyleSheet.create({
  window: {
    borderRadius: theme.radius['r-lg'],
    overflow: 'hidden',
    // biome-ignore lint/plugin/raw-white: paper — a document, a drawing sheet, a QR code's quiet zone, a brand specimen
    backgroundColor: colors.surface,
    ...theme.elevation.e3,
  },
  sheet: {
    // biome-ignore lint/plugin/raw-white: paper — a document, a drawing sheet, a QR code's quiet zone, a brand specimen
    backgroundColor: colors.surface,
    flexDirection: 'column',
  },
  band: {
    paddingTop: 24,
    paddingBottom: 22,
    paddingHorizontal: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  bandWords: { flexShrink: 1, minWidth: 0 },
  company: {
    fontFamily: display,
    fontWeight: '400',
    fontSize: theme.type.document['doc-fs-stat'] * theme.type.documentPreviewScale,
    letterSpacing: -0.2,
  },
  tagline: {
    fontFamily: sans,
    fontWeight: '500',
    fontSize: theme.type.document['doc-fs'] * theme.type.documentPreviewScale,
    marginTop: 2,
  },
  address: {
    fontFamily: sans,
    fontSize: theme.type.document['doc-fs'] * theme.type.documentPreviewScale,
    lineHeight: 14,
    marginTop: 3,
  },
  lines: {
    fontFamily: sans,
    fontSize: theme.type.document['doc-fs-small'] * theme.type.documentPreviewScale,
    lineHeight: 13,
    marginTop: 2,
  },
  letterheadNode: { marginTop: 4 },
  logo: { height: 34, flexShrink: 0 },
  slot: {
    width: 90,
    height: 34,
    borderRadius: theme.radius['rf-sm'],
    backgroundColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  slotLabel: {
    fontFamily: mono,
    fontSize: theme.type.document['doc-fs-small'] * theme.type.documentPreviewScale,
    letterSpacing: 0.32,
    color: faint,
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  cover: {
    paddingTop: 22,
    paddingHorizontal: 28,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 20,
  },
  overline: {
    fontFamily: sans,
    fontWeight: '700',
    fontSize: theme.type.document['doc-fs-small'] * theme.type.documentPreviewScale,
    letterSpacing: 1.08,
    textTransform: 'uppercase',
    color: faint,
  },
  overlineSpaced: { marginTop: 12 },
  customerName: {
    fontFamily: display,
    fontWeight: '400',
    fontSize: theme.type.document['doc-fs-stat'] * theme.type.documentPreviewScale,
    letterSpacing: -0.18,
    marginTop: 5,
    color: ink,
  },
  customerMeta: {
    fontFamily: sans,
    fontSize: theme.type.document['doc-fs'] * theme.type.documentPreviewScale,
    color: muted,
    marginTop: 2,
  },
  metaBlock: { alignItems: 'flex-end' },
  docTitle: {
    fontFamily: display,
    fontWeight: '400',
    fontSize: theme.type.document['doc-fs-stat'] * theme.type.documentPreviewScale,
    letterSpacing: -0.17,
  },
  docNumber: {
    fontFamily: mono,
    fontSize: theme.type.document['doc-fs'] * theme.type.documentPreviewScale,
    color: muted,
    marginTop: 4,
  },
  docDate: {
    fontFamily: sans,
    fontSize: theme.type.document['doc-fs'] * theme.type.documentPreviewScale,
    color: faint,
    marginTop: 2,
  },
  body: { paddingTop: 20, paddingHorizontal: 28, flexDirection: 'column', gap: 18, flexGrow: 1 },
  rule: { height: 2, borderRadius: theme.radius['r-pill'] },
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 7, gap: 8 },
  rowFirst: { marginTop: 12 },
  cell: {
    fontFamily: sans,
    fontSize: theme.type.document['doc-fs-lead'] * theme.type.documentPreviewScale,
    color: ink,
    flexShrink: 1,
    flexGrow: 1,
  },
  amount: {
    fontFamily: mono,
    fontSize: theme.type.document['doc-fs-lead'] * theme.type.documentPreviewScale,
    color: ink,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  totalRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 16,
  },
  totalLabel: {
    fontFamily: sans,
    fontWeight: '700',
    fontSize: theme.type.document['doc-fs-lead'] * theme.type.documentPreviewScale,
    letterSpacing: -0.12,
  },
  totalValue: {
    fontFamily: mono,
    fontWeight: '700',
    fontSize: theme.type.document['doc-fs-stat'] * theme.type.documentPreviewScale,
    letterSpacing: -0.34,
    fontVariant: ['tabular-nums'],
  },
  subsidy: {
    fontFamily: sans,
    fontSize: theme.type.document['doc-fs'] * theme.type.documentPreviewScale,
    color: muted,
    textAlign: 'right',
    marginTop: 6,
  },
  sectionList: { marginTop: 8, flexDirection: 'column', gap: 5 },
  sectionItem: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  sectionIndex: {
    fontFamily: mono,
    fontSize: theme.type.document['doc-fs-small'] * theme.type.documentPreviewScale,
    color: faint,
    width: 14,
    flexShrink: 0,
  },
  sectionLabel: {
    fontFamily: sans,
    fontSize: theme.type.document['doc-fs-lead'] * theme.type.documentPreviewScale,
    color: ink,
    flexGrow: 1,
    flexShrink: 1,
  },
  sectionMeta: {
    fontFamily: sans,
    fontSize: theme.type.document['doc-fs-small'] * theme.type.documentPreviewScale,
    color: faint,
    flexShrink: 0,
  },
  trancheRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 8, gap: 8 },
  trancheIndex: {
    fontFamily: mono,
    fontSize: theme.type.document['doc-fs-small'] * theme.type.documentPreviewScale,
    color: faint,
    width: 18,
    flexShrink: 0,
  },
  trancheCell: { flexGrow: 1, flexShrink: 1 },
  trancheLabel: {
    fontFamily: sans,
    fontWeight: '700',
    fontSize: theme.type.document['doc-fs-lead'] * theme.type.documentPreviewScale,
    letterSpacing: -0.11,
  },
  trancheWhen: {
    fontFamily: sans,
    fontSize: theme.type.document['doc-fs'] * theme.type.documentPreviewScale,
    color: muted,
  },
  trancheShare: {
    fontFamily: sans,
    fontSize: theme.type.document['doc-fs'] * theme.type.documentPreviewScale,
    color: muted,
    textAlign: 'right',
  },
  trancheAmount: {
    fontFamily: mono,
    fontWeight: '700',
    fontSize: theme.type.document['doc-fs-lead'] * theme.type.documentPreviewScale,
    color: ink,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  /* Where the terms band sits. Its TYPE is RichTextView's — one read-only renderer. */
  terms: { marginTop: 8 },
  footer: {
    paddingTop: 14,
    paddingBottom: 20,
    paddingHorizontal: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  /* A stated line, so the mono run nested in it cannot raise the line to its own variant's. */
  footerText: {
    fontFamily: sans,
    fontSize: theme.type.document['doc-fs-small'] * theme.type.documentPreviewScale,
    lineHeight: 13,
    color: faint,
  },
  /* An identifier or a phone takes the mono face with tabular figures; its label does not. */
  figure: { fontFamily: mono, fontVariant: ['tabular-nums'] },
  footerNote: {
    fontFamily: sans,
    fontSize: theme.type.document['doc-fs-small'] * theme.type.documentPreviewScale,
    color: faint,
    textAlign: 'center',
    flexShrink: 1,
  },
  caption: { marginTop: theme.spacing['sp-2'] },
  captionNote: { color: TONE.warning.ink },
});

/** The brand rule that opens every band — full strength only when it clears the mark floor. */
export function DocumentRule({ colour, opaque }: { colour: string; opaque: boolean }) {
  return <View style={[docStyles.rule, { backgroundColor: colour, opacity: opaque ? 1 : 0.55 }]} />;
}

/**
 * The band's micro-label — drawn only when the caller has a word for it. 9dp is design-space type
 * inside a scaled sheet, not app type.
 */
export function DocumentOverline({
  children,
  spaced,
}: {
  children: TranslatedText | undefined;
  spaced?: boolean;
}) {
  if (children === undefined) {
    return null;
  }
  return (
    <Text style={[docStyles.overline, spaced === true ? docStyles.overlineSpaced : undefined]}>
      {children}
    </Text>
  );
}

/** The labelled placeholder slot that stands in until a logo arrives — the specimen's only. */
export function DocumentSlot({ label }: { label: TranslatedText }) {
  return (
    <View style={docStyles.slot}>
      <Text style={docStyles.slotLabel}>{label}</Text>
    </View>
  );
}
