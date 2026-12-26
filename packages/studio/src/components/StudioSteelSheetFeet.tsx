'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { STEEL_FEET_CHOICES, type SteelFeetChoice, type SteelFeetView } from '@raylinea/data/react';
import {
  type FootReach,
  type MeasurementSystem,
  STEEL_SLAB_MM,
  type SteelStormNote,
  type SteelTiedWhy,
} from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, SegmentedControl, ShellGlyph, Switch, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { StudioSteelAskNumber } from './StudioSteelAskNumber';
import type { Marks } from './StudioSteelLengthBox';
import { OwnFoot } from './StudioSteelSheetFeetOwn';
import { SheetChoice, type SheetStudio, StudioSteelSheetFrame } from './StudioSteelSheetFrame';
import { StormSaid, stormActOf } from './StudioSteelStorm';
import { useNoteLine, useNoteWhy } from './steel-note-line';

/** The slab's picture: its room, its margins (the plate and its bolts' heads above), in its own units. */
const VIEW = { w: 320, h: 104, over: 20, foot: 8, edge: 4 } as const;
/** The plate's two bolts stand this far apart in the picture, and the plate this far past them. */
const BOLTS_APART = 76;
const PLATE_PAST = 20;
/** The plate's thickness in the picture, a bolt's head over it, and the slab slider's step in mm. */
const PLATE = 5;
const HEAD = { up: 4, wide: 7 } as const;
const SLAB_STEP_MM = 5;
/** A size line: where it stands in from its side, its end ticks, and its words beside it. */
const DIM = { in: 24, tick: 4, words: 6, past: 34 } as const;

/** A size line with its two ticks. */
const dimPath = (x: number, from: number, to: number) =>
  `M${x - DIM.tick} ${from}H${x + DIM.tick}M${x} ${from}V${to}M${x - DIM.tick} ${to}H${x + DIM.tick}`;

/**
 * The slab with the bolts or the bars in it, true to size: its thickness and their depth, each by its
 * size line and its words — "125 mm", "75 mm" — and the plate on top, or the block the bars run up into.
 */
function SlabPicture({
  of,
  slabMm,
  depthMm,
  slabSaid,
  depthSaid,
  said,
}: {
  of: FootReach;
  slabMm: number;
  depthMm: number;
  slabSaid: string;
  depthSaid: string;
  said: TranslatedText;
}) {
  const scale = (VIEW.h - VIEW.over - VIEW.foot) / Math.max(slabMm, depthMm, 1);
  const top = VIEW.over;
  const slab = slabMm * scale;
  const bolt = depthMm * scale;
  const left = (VIEW.w - BOLTS_APART) / 2;
  const right = left + BOLTS_APART;
  const deep = right + PLATE_PAST + DIM.past;
  const bars = of === 'bars';
  const tall = bars ? top - VIEW.edge : PLATE;
  const head = top - PLATE - HEAD.up;
  return (
    <svg className="hg-steel-slab" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} role="img" aria-label={said}>
      <rect
        className="hg-steel-slab-body"
        x={VIEW.edge}
        y={top}
        width={VIEW.w - VIEW.edge * 2}
        height={slab}
      />
      <rect
        className={bars ? 'hg-steel-slab-body' : 'hg-steel-slab-plate'}
        x={left - PLATE_PAST}
        y={top - tall}
        width={right - left + PLATE_PAST * 2}
        height={tall}
      />
      {[left, right].map((x) => (
        <path
          key={x}
          className="hg-steel-slab-bolt"
          d={`${bars ? '' : `M${x - HEAD.wide} ${head}H${x + HEAD.wide}`}M${x} ${head}V${top + bolt}`}
        />
      ))}
      <path className="hg-steel-slab-dim" d={dimPath(DIM.in, top, top + slab)} />
      <text className="hg-steel-slab-said" x={DIM.in + DIM.words} y={top + slab / 2}>
        {slabSaid}
      </text>
      <path className="hg-steel-slab-dim" d={dimPath(deep, top, top + bolt)} />
      <text className="hg-steel-slab-said" x={deep + DIM.words} y={top + bolt / 2}>
        {depthSaid}
      </text>
    </svg>
  );
}

/** The blocks offered, each its size and own weight, and how they stand on the slab. */
function Blocks({
  feet,
  kind,
  title,
  studio,
  words,
}: {
  feet: SteelFeetView;
  kind: 'block' | 'tied';
  title: TranslatedText;
  studio: SheetStudio;
  words: StudioCanvasWords['steel']['rows']['feet'];
}) {
  const format = useFormat();
  const { moves } = studio.steel.hand;
  const editable = studio.editing.kind === 'editor';
  return (
    <>
      <div className="hg-steel-hand-blocks" role="radiogroup" aria-label={title}>
        {feet.blocks.map((block) => (
          <SheetChoice
            key={block.mm.join()}
            on={block.on}
            disabled={!editable}
            onPress={() => moves.foot(kind, block.mm)}
          >
            <span>{block.mm.join(' × ')}</span>
            <small>{format.withUnit(block.kg, 'kg')}</small>
          </SheetChoice>
        ))}
      </div>
      <p className="hg-steel-hand-line">
        {words.blocksSay}
        {/* On a slab nothing is drilled into, tying is no answer: plain blocks never speak of it. */}
        {feet.undrilled === null || kind === 'tied' ? ` ${words.tiedSay(feet.tiedBars)}` : null}
      </p>
      {feet.shared ? <p className="hg-steel-hand-line">{words.shared}</p> : null}
    </>
  );
}

/** How deep the bolts or the bars go, against the most the slab takes; a slab with no thickness said takes no verdict. */
function SlabDepth({
  slab: { of, depthMm, mostMm, sharePct },
  words,
}: {
  slab: NonNullable<SteelFeetView['slab']>;
  words: StudioCanvasWords['steel']['rows']['feet'];
}) {
  const format = useFormat();
  const mm = (value: number) => format.withUnit(value, 'mm');
  const deep = mm(depthMm);
  if (mostMm === null) return <p className="hg-steel-hand-line">{words.depthNotSaid(of, deep)}</p>;
  const past = depthMm > mostMm;
  return (
    <p className="hg-steel-hand-line" data-warn={past}>
      {past ? <ShellGlyph name="alert-triangle" size="sm" tone="current" /> : null}
      {past
        ? words.depthPast(of, deep, mm(mostMm), format.withUnit(sharePct, '%'))
        : words.depthFits(of, deep, mm(mostMm))}
    </p>
  );
}

/** The slab the foot goes into: drawn true to size, its thickness, and cables or hollows in it. */
function Slab({
  slab,
  studio,
  words,
  ask,
}: {
  slab: NonNullable<SteelFeetView['slab']>;
  studio: SheetStudio;
  words: StudioCanvasWords['steel']['rows']['feet'];
  ask: Pick<StudioCanvasWords, 'typeIt' | 'slideIt'> & { readonly marks: Marks };
}) {
  const format = useFormat();
  const { moves } = studio.steel.hand;
  const editable = studio.editing.kind === 'editor';
  const mm = (value: number) => format.withUnit(value, 'mm');
  const thick = slab.mm ?? slab.startMm;
  return (
    <>
      <SlabPicture
        of={slab.of}
        slabMm={thick}
        depthMm={slab.depthMm}
        slabSaid={mm(thick)}
        depthSaid={mm(slab.depthMm)}
        said={words.slabPicture(slab.of, mm(thick), mm(slab.depthMm))}
      />
      <SlabDepth slab={slab} words={words} />
      <StudioSteelAskNumber
        name={words.thickness}
        value={thick}
        min={STEEL_SLAB_MM.min}
        max={STEEL_SLAB_MM.max}
        step={SLAB_STEP_MM}
        unit="mm"
        digits={0}
        mark={slab.startMm}
        shownAs={mm}
        disabled={!editable}
        typeIt={ask.typeIt(words.thickness)}
        slideIt={ask.slideIt(words.thickness)}
        marks={ask.marks}
        onSet={(value) => moves.slab(value)}
      />
      {slab.mm === null ? (
        <span className="hg-steel-number-range">{words.notSaid(mm(slab.startMm))}</span>
      ) : null}
      <Switch
        checked={slab.has !== null}
        label={words.cables}
        description={words.cablesWhy}
        toggleAt="end"
        disabled={!editable}
        onChange={(on) => moves.slab(slab.mm, on ? 'cables' : null)}
      />
      {slab.has === null || !editable ? null : (
        <Button variant="secondary" size="md" onClick={() => moves.foot('block')}>
          {words.useBlocks}
        </Button>
      )}
    </>
  );
}

/** How the feet of the kind shown stand where the wind is high; `null` for feet that are no block. */
function windNoteOf(feet: SteelFeetView, why: SteelTiedWhy): SteelStormNote | null {
  if (feet.kind !== 'block' && feet.kind !== 'tied') return null;
  const { undrilled, count } = feet;
  const [plain, tied] = feet.kind === 'block' ? [count.feet, 0] : [0, count.feet];
  return { kind: 'cyclones', why, plain, tied, canTie: undrilled === null, start: false };
}

/** What the feet shown stand on that a person must know: a slab nothing is drilled into, the wind, a storm fact not read. */
function FeetSaid({
  feet,
  studio,
  words,
  onSite,
}: {
  feet: SteelFeetView;
  studio: SheetStudio;
  words: StudioCanvasWords;
  onSite: (() => void) | null;
}) {
  const onAgain = studio.steel.moves.weatherAgain;
  const act = stormActOf(feet.storm, { onAgain, onSite }, words);
  const lineOf = useNoteLine(words.steel, studio.units);
  const whyOf = useNoteWhy(words.steel, studio.units);
  // The notes' own line, of the feet of this kind: "High wind here: 12 blocks are not tied to the slab".
  const wind = feet.tied === null ? null : windNoteOf(feet, feet.tied);
  return (
    <>
      {feet.undrilled !== null && feet.drills ? (
        <p className="hg-steel-hand-line" data-warn="true">
          <ShellGlyph name="alert-triangle" size="sm" tone="current" />
          {words.steel.rows.feet.undrilled[feet.undrilled]}
        </p>
      ) : null}
      {wind === null ? null : <p className="hg-steel-hand-line">{lineOf(wind)}</p>}
      {wind === null || wind.plain === 0 ? null : (
        <p className="hg-steel-hand-line">{whyOf(wind)}</p>
      )}
      {/* A plain start for want of a storm fact says which, as the card does, with what to do
       about it, so the person need not go back to the card. */}
      {feet.storm === null || feet.tied !== null || feet.kind === 'bolt' ? null : (
        <div className="hg-steel-hand-line hg-steel-hand-storm" role="status">
          <StormSaid storm={feet.storm} act={act} words={words.steel} />
        </div>
      )}
    </>
  );
}

/** The line beside *Undo*: the blocks and their weight on the roof, or the feet on bolts. */
function useCountSaid(
  feet: SteelFeetView,
  kind: SteelFeetChoice | null,
  words: StudioCanvasWords['steel']['rows']['feet'],
  units: MeasurementSystem,
): string | null {
  const format = useFormat();
  const { count } = feet;
  if (kind === 'bolt')
    return words.boltsCount(count.feet, format.steelLength(count.longerM, units));
  return count.kg === null ? null : words.blocksCount(count.feet, format.withUnit(count.kg, 'kg'));
}

/**
 * What a leg stands on: blocks, tied blocks or bolts, a block's size and
 * its own weight; on bolts or tied blocks the slab drawn with them in true size, its thickness, and whether
 * cables or hollows run in it — then plain blocks are offered. *This foot · This row · All 11
 * rows*; blocks or bolts for a row or all write the row's hold with its steel.
 */
export function StudioSteelSheetFeet({
  feet,
  studio,
  words,
  footRef,
  onSite,
}: {
  feet: SteelFeetView;
  studio: SheetStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
  /** Site details, where the site's district is set; `null` for a reader who may not change it. */
  onSite: (() => void) | null;
}) {
  const own = words.steel.rows.feet;
  const { moves } = studio.steel.hand;
  const editable = studio.editing.kind === 'editor';
  const kind = STEEL_FEET_CHOICES.find((one) => one === feet.kind) ?? null;
  const said = useCountSaid(feet, kind, own, studio.units);
  const onSlab = feet.choices.length > 0;
  const title = own.title;
  return (
    <StudioSteelSheetFrame
      name="feet"
      title={title}
      scope={onSlab ? feet.scope : null}
      part={words.steel.rows.scope.foot}
      said={said}
      {...{ studio, words, footRef }}
    >
      {onSlab ? (
        <SegmentedControl
          ariaLabel={title}
          fill
          value={kind ?? ''}
          options={feet.choices.map((one) => ({ value: one, label: own.kind[one] }))}
          onChange={(value) => {
            const choice = STEEL_FEET_CHOICES.find((one) => one === value);
            if (choice !== undefined && editable) moves.foot(choice);
          }}
        />
      ) : (
        <OwnFoot feet={feet} studio={studio} words={words} />
      )}
      <FeetSaid {...{ feet, studio, words, onSite }} />
      {kind === 'block' || kind === 'tied' ? (
        <Blocks feet={feet} kind={kind} title={title} studio={studio} words={own} />
      ) : null}
      {feet.slab === null ? null : (
        <Slab
          slab={feet.slab}
          studio={studio}
          words={own}
          ask={{ ...words, marks: words.steel.marks }}
        />
      )}
    </StudioSteelSheetFrame>
  );
}
