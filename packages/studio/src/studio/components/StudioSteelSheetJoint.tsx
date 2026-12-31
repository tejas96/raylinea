'use client';
import type { SteelBoltOpen, SteelJointView } from '@raylinea/data/react';
import type { SteelBolt } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { StudioSteelAskNumber } from './StudioSteelAskNumber';
import { SheetChoice, type SheetStudio, StudioSteelSheetFrame } from './StudioSteelSheetFrame';

/** A bolt by its maker's name: `M12 × 30`. Never translated. */
export const boltName = (bolt: Pick<SteelBolt, 'd' | 'long'>): string =>
  `M${bolt.d} × ${bolt.long}`;

/**
 * One bolt open (`M20`): its thickness, its length — none too short for what it goes through — and how
 * many. A bolt of a leg's cleat plate is open by its side: a length chosen there is that side's alone,
 * the other side's length stays as it was.
 */
function BoltOpen({
  open,
  studio,
  words,
}: {
  open: SteelBoltOpen;
  studio: SheetStudio;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const own = words.steel.rows.bolt;
  const { moves } = studio.steel.hand;
  const { bolt, joint, side, stored, rafterSide } = open;
  const editable = studio.editing.kind === 'editor';
  const set = (next: Partial<Pick<SteelBolt, 'd' | 'long' | 'n'>>) => {
    const { long: picked, ...size } = next;
    const long = side === 'rafter' ? stored.long : (picked ?? bolt.long);
    // Each side of a leg's cleat plate keeps its own length: the rafter side's is always written (an
    // absent one reads as `long`), so a length chosen on the leg side never reaches the rafter.
    const rafterLong =
      side === 'rafter' ? (picked ?? rafterSide) : side === 'leg' ? rafterSide : undefined;
    moves.bolt(joint, {
      d: bolt.d,
      n: bolt.n,
      ...size,
      long,
      ...(rafterLong === undefined ? {} : { rafterLong }),
    });
  };
  return (
    <>
      <div className="hg-steel-hand-field">
        <span className="hg-steel-hand-row-name">{own.size}</span>
        <div className="hg-steel-sizes" role="radiogroup" aria-label={own.size}>
          {open.sizes.map((d) => (
            <SheetChoice key={d} on={d === bolt.d} disabled={!editable} onPress={() => set({ d })}>
              {`M${d}`}
            </SheetChoice>
          ))}
        </div>
      </div>
      <div className="hg-steel-hand-field">
        <span className="hg-steel-hand-row-name">{own.long}</span>
        <div className="hg-steel-sizes" role="radiogroup" aria-label={own.long}>
          {open.longs.map((long) => (
            <SheetChoice
              key={long}
              on={long === bolt.long}
              disabled={!editable}
              onPress={() => set({ long })}
            >
              {format.withUnit(long, 'mm')}
            </SheetChoice>
          ))}
        </div>
      </div>
      <StudioSteelAskNumber
        name={own.count}
        value={bolt.n}
        min={1}
        max={open.most}
        step={1}
        unit=""
        digits={0}
        precision={0}
        shownAs={(n) => format.number(n)}
        disabled={!editable}
        typeIt={words.typeIt(own.count)}
        slideIt={words.slideIt(own.count)}
        marks={words.steel.marks}
        onSet={(n) => {
          if (n !== bolt.n) set({ n });
        }}
      />
      <p className="hg-steel-hand-line">
        {own.torque(bolt.torqueNm === null ? null : format.withUnit(bolt.torqueNm, 'Nm'))}
      </p>
    </>
  );
}

/**
 * The bolts of a joint: each bolt, what it holds together and how many, the
 * clamp's torque; a tap on a bolt opens its sizes, where one too short for what it goes through is not
 * offered. *This joint · This row · All 11 rows*.
 */
export function StudioSteelSheetJoint({
  joint,
  studio,
  words,
  footRef,
}: {
  joint: SteelJointView;
  studio: SheetStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const own = words.steel.rows.bolt;
  const { moves } = studio.steel.hand;
  const { open } = joint;
  if (open !== null) {
    return (
      <StudioSteelSheetFrame
        name="bolt"
        title={own.joint(open.joint)}
        sub={own.named(boltName(open.bolt), open.side)}
        scope={joint.scope}
        part={words.steel.rows.scope.joint}
        back={{ label: own.back, onPress: () => moves.openBolt(null) }}
        {...{ studio, words, footRef }}
      >
        <BoltOpen open={open} studio={studio} words={words} />
      </StudioSteelSheetFrame>
    );
  }
  return (
    <StudioSteelSheetFrame
      name="joint"
      title={own.title}
      scope={joint.scope}
      part={words.steel.rows.scope.joint}
      {...{ studio, words, footRef }}
    >
      <div className="hg-steel-hand-list">
        {joint.bolts.map((line) => (
          <Pressable
            key={`${line.joint}|${line.side ?? ''}`}
            className="hg-steel-more-item"
            accessibilityLabel={own.change(own.named(boltName(line.bolt), line.side))}
            onPress={() => moves.openBolt(line.joint, line.side)}
          >
            <ShellGlyph name="nut" size="md" tone="current" />
            <span className="hg-steel-more-said">
              <b>{own.named(boltName(line.bolt), line.side)}</b>
              <span>{`${own.line(line.joint, line.bolt.n)} · ${own.finish(line.bolt.finish)}`}</span>
            </span>
            <ShellGlyph name="chevron-right" size="md" tone="current" />
          </Pressable>
        ))}
      </div>
      {joint.clampNm === null ? null : (
        <div className="hg-steel-hand-row">
          <ShellGlyph name="wrench" size="md" tone="current" />
          <span className="hg-steel-more-said">
            <b>{own.clampNm}</b>
            <span>{own.clampWhy}</span>
          </span>
          <b className="hg-steel-hand-value">{format.withUnit(joint.clampNm, 'Nm')}</b>
        </div>
      )}
    </StudioSteelSheetFrame>
  );
}
