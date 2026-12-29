import { theme } from '@raylinea/theme';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../primitives/Text/Text.native';
import { ShellGlyph } from '../AppShell/ShellGlyph.native';
import { Button } from '../Button/Button.native';
import { CardHeader } from '../Card/CardHeader.native';
import { ProposalPicture } from '../ProposalPicture/ProposalPicture.native';
import { type BlockInk, useBlockInk } from './block-ink.native';
import { type SunView, sunView } from './ProposalBlocks.sun';
import type { ProposalSunBlockProps } from './ProposalBlocks.types';
import { SunKey } from './SunKey.native';

type Words = ProposalSunBlockProps['words'];

/** How the parts of the block are drawn: in the ink of their ground, at the size of paper or of a phone. */
interface Drawn {
  readonly ink: BlockInk;
  readonly paper: boolean;
}

const DISC = theme.palettes.light.surface;

/** The roof from straight above with each panel in the colour of its sun; the page draws the way north over it. */
function SunRoof({
  roof,
  north,
  paper,
}: Pick<SunView, 'roof'> & Pick<Drawn, 'paper'> & { north: Words['north'] }) {
  return (
    <ProposalPicture {...roof} style={[styles.picture, paper ? styles.roofPaper : styles.roof]}>
      <View style={styles.north}>
        <View style={styles.northPoint} />
        <Text variant="caption" style={styles.northLetter}>
          {north}
        </Text>
      </View>
    </ProposalPicture>
  );
}

/** The figure, what it is of, and the colours the panels have. */
function SunSaid({ view, words, ink, paper }: Drawn & { view: SunView; words: Words }) {
  const caption = [{ color: ink.secondary }, paper ? styles.smallPaper : undefined];
  return (
    <>
      <Text
        variant="display"
        style={[styles.figure, { color: ink.text }, paper && styles.figurePaper]}
      >
        {view.figure}
      </Text>
      <Text variant="body" style={[{ color: ink.text }, paper && styles.reachesPaper]}>
        {words.reaches}
      </Text>
      <SunKey paper={paper} />
      <View style={[styles.keyEnds, paper && styles.keyEndsPaper]}>
        <Text variant="caption" style={caption}>
          {view.darkEnd}
        </Text>
        <Text variant="caption" style={caption}>
          {words.keyTo}
        </Text>
      </View>
    </>
  );
}

function SunRows({ rows, ink, paper }: Drawn & Pick<SunView, 'rows'>) {
  const size = paper ? styles.bodyPaper : undefined;
  return (
    <View style={paper ? styles.rowsPaper : undefined}>
      {rows.map(({ name, value }) => (
        <View
          key={name}
          style={[styles.row, { borderTopColor: ink.lineSoft }, paper && styles.rowPaper]}
        >
          <Text variant="body" style={[styles.rowName, { color: ink.secondary }, size]}>
            {name}
          </Text>
          <Text variant="body" style={[styles.rowValue, { color: ink.text }, size]}>
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
}

function SunDays({ days, ink, paper }: Drawn & Pick<SunView, 'days'>) {
  const size = paper ? styles.smallPaper : undefined;
  return days.map(({ title, hours }) => (
    <View key={title} style={styles.day}>
      <Text variant="body" style={[styles.strong, { color: ink.text }, paper && styles.bodyPaper]}>
        {title}
      </Text>
      <View style={paper ? styles.hoursPaper : styles.hours}>
        {hours.map(({ picture, source, when, said }) => (
          <View key={picture} style={paper ? styles.hourPaper : styles.hour}>
            <ProposalPicture
              {...source}
              style={[styles.picture, styles.hourPicture, paper ? undefined : styles.hourBeside]}
            />
            <View style={paper ? styles.saidPaper : styles.said}>
              <Text variant="body-sm" style={[{ color: ink.secondary }, size]}>
                {when}
              </Text>
              <Text variant="body-sm" style={[styles.strong, { color: ink.text }, size]}>
                {said}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  ));
}

/**
 * The sun and the shade on the customer's panels. In the link the hours open under it, or where `onHours` says.
 *
 * WEB → RN MAPPING: the web's card puts the picture beside its figure where it is wide; a phone's stays one column.
 */
export function ProposalSunBlock({ mode, sun, words, imagery, onHours }: ProposalSunBlockProps) {
  const [open, setOpen] = useState(false);
  const paper = mode === 'paper';
  const drawn = { ink: useBlockInk(mode), paper };
  const { ink } = drawn;
  const hours = open && !onHours;
  const view = sunView(sun, words);
  const roof = <SunRoof roof={view.roof} north={words.north} paper={paper} />;
  const how = (lines: readonly string[]) => (
    <Text
      variant="body-sm"
      style={[{ color: ink.secondary }, paper && [styles.smallPaper, styles.howPaper]]}
    >
      {lines.join(' ')}
    </Text>
  );
  if (paper) {
    return (
      <View style={styles.paper}>
        <View style={styles.topPaper}>
          {roof}
          <View style={styles.saidTop}>
            <SunSaid view={view} words={words} {...drawn} />
            <SunRows rows={view.rows} {...drawn} />
          </View>
        </View>
        <SunDays days={view.days} {...drawn} />
        {how(sun.googleMap ? [...view.how, imagery] : view.how)}
      </View>
    );
  }
  return (
    <View style={styles.block}>
      {roof}
      <View>
        <CardHeader title={words.title} face="display" />
        <SunSaid view={view} words={words} {...drawn} />
      </View>
      <Button
        variant="secondary"
        icon={<ShellGlyph name="sun" />}
        {...(onHours ? { onClick: onHours } : { expanded: hours, onClick: () => setOpen(!open) })}
      >
        {hours ? words.hide : words.see}
      </Button>
      {hours ? (
        <>
          <SunRows rows={view.rows} {...drawn} />
          <SunDays days={view.days} {...drawn} />
          {how(view.how)}
        </>
      ) : null}
      {sun.googleMap ? (
        <Text variant="caption" style={{ color: ink.secondary }}>
          {imagery}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: theme.spacing['sp-4'] },
  // `flex: 1` would hide the block's own height, and the page could not fit it.
  paper: { flexGrow: 1, gap: 22 },
  picture: { borderRadius: theme.radius['r-sm'] },
  roof: { aspectRatio: 1.1 },
  roofPaper: { width: 360, aspectRatio: 1.1 },
  north: {
    position: 'absolute',
    top: 18,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: theme.radius['r-pill'],
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DISC,
  },
  // A point of nothing but its own borders: it stands on the disc.
  northPoint: {
    position: 'absolute',
    top: -6,
    left: 10,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderBottomWidth: 9,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: DISC,
  },
  northLetter: { fontWeight: '600', color: theme.palettes.light['text-primary'] },
  topPaper: { flexDirection: 'row', gap: 30 },
  saidTop: { flex: 1, minWidth: 0 },
  figure: {
    fontFamily: theme.type.families.display,
    fontWeight: '400',
    fontSize: theme.type.roles['hero-phone'].fontSize,
    lineHeight: 60,
  },
  figurePaper: { fontSize: theme.type.document['doc-fs-cover'], lineHeight: 84 },
  reachesPaper: { marginTop: 10, fontSize: theme.type.document['doc-fs-lead'], lineHeight: 26 },
  keyEnds: { marginTop: 6, flexDirection: 'row', justifyContent: 'space-between' },
  keyEndsPaper: { marginBottom: 10 },
  smallPaper: { fontSize: theme.type.document['doc-fs-small'], lineHeight: 20 },
  bodyPaper: { fontSize: theme.type.document['doc-fs'], lineHeight: 24 },
  rowsPaper: { marginTop: 'auto' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing['sp-4'],
    paddingVertical: theme.spacing['sp-3'],
    borderTopWidth: 1,
  },
  rowPaper: { paddingVertical: 8 },
  rowName: { flexShrink: 0 },
  rowValue: { flexShrink: 1, fontWeight: '600', textAlign: 'right' },
  strong: { fontWeight: '600' },
  day: { gap: theme.spacing['sp-2'] },
  hours: { gap: theme.spacing['sp-3'] },
  hoursPaper: { flexDirection: 'row', gap: 14 },
  hour: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing['sp-3'] },
  hourPaper: { flex: 1, gap: 6 },
  hourPicture: { aspectRatio: 1.5 },
  hourBeside: { flex: 3 },
  said: { flex: 2 },
  saidPaper: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 4 },
  howPaper: { marginTop: 'auto', marginBottom: 12 },
});
