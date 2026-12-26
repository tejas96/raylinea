'use client';
import type {
  SteelCardLine,
  SteelCardView,
  SteelLineRoofs,
  SteelRoofMoves,
} from '@raylinea/data/react';
import { type CardFrame, FALL_THROUGH_CLEAR_M, type MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { SteelFrameArt } from './StudioSteelArt';
import { Working } from './StudioSteelTile';
import { frameKindNamed } from './steel-frame-name';
import { holdsWord } from './steel-holds-word';

/**
 * A line's roofs as the card names them (`R11`): its first roof's own name — "Roof 1", "Stair room" —
 * and how many more of its kind; its material only where the roof has no name.
 */
export function roofsWord(roofs: SteelLineRoofs, words: StudioCanvasWords) {
  const said = words.steel.roofs;
  if (roofs.roof === null) return said.material(roofs.material);
  return words.steel.barName(said.roofName(roofs.roof), roofs.others);
}

/**
 * The frame a line shows: the steel the yes keeps there as it stands (`SteelCardLine.kept`), else its
 * picked frame; `null` where the roof gets no steel.
 */
const lineFrameOf = (line: SteelCardLine): CardFrame | null =>
  line.kept === null ? line.picked : line.kept.frame;

/** A line's figures: its panels, what holds them and their kilos; the maker failing on it, said. */
function LineFigures({ line, words }: { line: SteelCardLine; words: StudioCanvasWords }) {
  const format = useFormat();
  const said = words.steel.roofs;
  if (line.made === 'failed') return <span data-tone="warns">{words.steel.card.tileFailed}</span>;
  const holds = holdsWord(line, lineFrameOf(line), words.steel);
  const kg = line.kg === null || line.kg <= 0 ? null : format.withUnit(Math.round(line.kg), 'kg');
  const figures =
    holds === null
      ? said.linePanels(line.panels)
      : kg === null
        ? words.steel.rows.list.line(line.panels, holds, false)
        : said.lineFigures(line.panels, holds, kg);
  return (
    <span aria-busy={line.made === 'coming'}>
      {figures}
      {line.made === 'coming' ? <Working now={line.before} /> : null}
    </span>
  );
}

/** What a line's frame is called: a roof that takes none says why, a kept one names its steel as the bar does. */
function lineFrameName(line: SteelCardLine, words: StudioCanvasWords) {
  const said = words.steel.roofs;
  if (line.none !== null) return line.none === 'asbestos' ? said.noDrill : said.noneLine;
  if (line.kept !== null) {
    const { frame } = line.kept;
    return frame === null ? said.noneLine : frameKindNamed({ ...line.kept, frame }, words.steel);
  }
  if (line.picked === null) return said.noneLine;
  return line.name ?? words.steel.frame(line.picked, line.material);
}

/**
 * One kind of roof: its frame as a picture, "Roof 1: C section", and its numbers — the steel it keeps
 * where the yes keeps it as it stands.
 */
function Line({
  line,
  roofs,
  words,
}: {
  line: SteelCardLine;
  roofs: SteelRoofMoves;
  words: StudioCanvasWords;
}) {
  const said = words.steel.roofs;
  const roof = roofsWord(line, words);
  const frame = lineFrameName(line, words);
  const art = line.none === null ? lineFrameOf(line) : null;
  return (
    <Pressable
      className={line.none === null ? 'hg-steel-line' : 'hg-steel-line hg-steel-line-none'}
      accessibilityLabel={said.open(roof)}
      onPress={() => roofs.openLine(line.key)}
    >
      <span className="hg-steel-line-art">
        {art === null ? null : <SteelFrameArt frame={art} />}
      </span>
      <span className="hg-steel-line-said">
        <b>{said.line(roof, frame)}</b>
        <LineFigures line={line} words={words} />
      </span>
      <ShellGlyph name="chevron-right" size="md" tone="current" />
    </Pressable>
  );
}

/** The kinds of roof of the design, one a line (`R11`): a press opens that roof's frames only. */
export function StudioSteelLines({
  card,
  roofs,
  words,
}: {
  card: SteelCardView;
  roofs: SteelRoofMoves;
  words: StudioCanvasWords;
}) {
  return (
    <div className="hg-steel-lines">
      {card.lines.map((line) => (
        <Line key={line.key} line={line} roofs={roofs} words={words} />
      ))}
    </div>
  );
}

/**
 * A roof that takes no steel (`R04`, `R07`): why, and one way on — an asbestos sheet's two (*Plan a
 * new metal sheet*, *I have a lab paper*), else *Back to Panels*. Alone it is the whole card; among
 * other roofs it stands in its line's place, and the yes is for the others.
 */
export function StudioSteelNone({
  line,
  roofs,
  words,
  units,
  footRef,
  alone,
  onClose,
}: {
  line: SteelCardLine;
  roofs: SteelRoofMoves;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  footRef: Ref<HTMLElement> | null;
  alone: boolean;
  /** × on the card alone: not now, nothing saved. */
  onClose: () => void;
}) {
  const format = useFormat();
  const said = words.steel.roofs;
  const none = line.none;
  if (none === null) return null;
  const asbestos = none === 'asbestos';
  const acts = asbestos ? (
    <>
      <Button variant="ghost" size="md" onClick={() => roofs.openAsk(line.key, 'asbestos')}>
        {said.labPaper}
      </Button>
      <Button variant="primary" size="md" onClick={() => roofs.newSheet(line.key)}>
        {said.newSheet}
      </Button>
    </>
  ) : (
    <Button variant="primary" size="md" onClick={roofs.toPanels}>
      {said.backToPanels}
    </Button>
  );
  const body = (
    <>
      <p className="hg-steel-none-why" data-warns={asbestos}>
        {asbestos ? <ShellGlyph name="alert-triangle" size="sm" tone="current" /> : null}
        {said.noneWhy(none, format.steelLength(FALL_THROUGH_CLEAR_M, units))}
      </p>
      <div className="hg-steel-none-acts">{acts}</div>
    </>
  );
  if (!alone) {
    return (
      <div className="hg-steel-none">
        <b className="hg-steel-none-title">{said.noneTitle(none)}</b>
        {body}
      </div>
    );
  }
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet"
      data-part="steel-none"
      aria-label={said.noneTitle(none)}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{said.noneTitle(none)}</span>
          </span>
          <IconButton label={words.closeCard} variant="ghost" onClick={onClose}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        {body}
      </div>
    </section>
  );
}
