'use client';
import type { WalkEdgeChoice, WalkOneView } from '@raylinea/data/react';
import { WALK_UPS } from '@raylinea/domain';
import { Button, Checkbox, SegmentedControl, useFormat } from '@raylinea/ui';
import { StudioSteelPartFoot } from './StudioSteelPartFoot';
import { FaultLine, KindChoice, MadeChoice, WalkNumber } from './StudioSteelWalkChoices';
import type { WalksFacts } from './walks-facts';

/**
 * One walkway's choices: its kind — only those that fit this roof, the rest behind
 * *Other kinds* with their reason —, what it is made of, its width and height, each edge on its own, its way
 * up and what holds it, under its faults. Each change stands at once and is one Undo; *This walkway · All
 * walkways* stays pinned above *Undo* and *Done*, and starts on this walkway each time.
 */

/** An edge's switch: no rail, a rail, or the lifeline; a rail's toe board is its own tick under it. */
const EDGE_CHOICES = ['none', 'rail', 'lifeline'] as const;
const UPS = [...WALK_UPS, 'none'] as const;

/** One edge: its switch, a rail's toe board, and the Panels step's rail where it stands on that side. */
function EdgeChoice({
  side,
  one,
  facts,
}: {
  side: 'left' | 'right';
  one: WalkOneView;
  facts: WalksFacts;
}) {
  const own = facts.words.steel.walks;
  const { moves } = facts.walks;
  const now = one.edges[side];
  const railed = now === 'rail' || now === 'toe';
  const options = EDGE_CHOICES.map((value) => ({
    value,
    label: { none: own.one.noRail, rail: own.one.rail, lifeline: own.one.lifeline }[value],
  }));
  return (
    <div className="hg-walks-group">
      <SegmentedControl
        label={side === 'left' ? own.one.left : own.one.right}
        value={railed ? 'rail' : now}
        options={options}
        fill
        onChange={(choice) => moves.edge(side, choice as WalkEdgeChoice)}
      />
      {railed ? (
        <Checkbox
          label={own.one.toe}
          checked={now === 'toe'}
          onChange={(toe) => moves.edge(side, toe ? 'toe' : 'rail')}
        />
      ) : null}
      {one.guarded[side] ? <span className="hg-panels-line">{own.one.guarded}</span> : null}
    </div>
  );
}

/** Each edge on its own, the ends of a raised one, and its way up with what the rule asks of it. */
function EdgesAndUp({ one, facts }: { one: WalkOneView; facts: WalksFacts }) {
  const own = facts.words.steel.walks;
  const format = useFormat();
  const { moves } = facts.walks;
  const metres = (value: number) => format.steelLength(value, facts.units);
  const upOptions = UPS.map((value) => ({
    value,
    label: {
      ladder: own.one.ladder,
      stairs: own.one.stairs,
      door: own.one.door,
      none: own.one.noUp,
    }[value],
  }));
  const closed = one.edges.start === 'rail' && one.edges.end === 'rail';
  const guarded = one.up !== null && one.up.guard !== 'none' && one.guardFrom !== null;
  return (
    <>
      {(['left', 'right'] as const).map((side) => (
        <EdgeChoice key={side} side={side} one={one} facts={facts} />
      ))}
      {one.heightM === null ? null : (
        <SegmentedControl
          label={own.one.ends}
          fill
          value={closed ? 'closed' : 'open'}
          options={[
            { value: 'closed', label: own.one.closed },
            { value: 'open', label: own.one.open },
          ]}
          onChange={(value) => moves.end('both', value === 'closed')}
        />
      )}
      <div className="hg-walks-group">
        <SegmentedControl
          label={own.one.up}
          fill
          value={one.up?.kind ?? 'none'}
          options={upOptions}
          onChange={(value) => moves.up(WALK_UPS.find((up) => up === value) ?? null)}
        />
        {guarded && one.up !== null && one.guardFrom !== null ? (
          <span className="hg-panels-line">
            {own.one.guard(
              one.up.guard === 'cage',
              metres(one.guardFrom.fromM),
              one.guardFrom.source,
            )}
          </span>
        ) : null}
        {!guarded && one.up?.gate === true ? (
          <span className="hg-panels-line">{own.one.gate}</span>
        ) : null}
      </div>
    </>
  );
}

/** What the roof's slope asks, and the legs that carry a raised walkway on brackets. */
function SlopeAndLegs({ one, facts }: { one: WalkOneView; facts: WalksFacts }) {
  const own = facts.words.steel.walks.one;
  const format = useFormat();
  const { count, slope } = one;
  return (
    <>
      {slope.deg > 0 ? (
        <span className="hg-walks-slope hg-panels-line">
          <span>{own.slope(format.number(Math.round(slope.deg)))}</span>
          {slope.cleats ? <span>{own.cleats}</span> : null}
          {slope.steps ? <span>{own.steps}</span> : null}
          {slope.railBeside ? <span>{own.railBeside}</span> : null}
        </span>
      ) : null}
      {one.onLegs && count.legKg !== null ? (
        <p className="hg-panels-line">
          {own.onLegs(count.legs, format.withUnit(Math.round(count.legKg), 'kg'))}
        </p>
      ) : null}
    </>
  );
}

/** A fault by its kind, and by its side, its row, its rod or its thing where a walkway may have more than one. */
const faultKeyOf = (fault: WalkOneView['faults'][number]): string => {
  if (fault.kind === 'no_rail') return `no_rail:${fault.side}`;
  if (fault.kind === 'under_glass') return `under_glass:${fault.row}`;
  if (fault.kind === 'thing_in') return `thing_in:${fault.thing}`;
  return fault.kind === 'rod_in' ? `rod_in:${fault.rod}` : fault.kind;
};

export function StudioSteelWalkOne({ one, ...facts }: WalksFacts & { one: WalkOneView }) {
  const { walks, words, footRef } = facts;
  const own = words.steel.walks;
  const format = useFormat();
  const { moves } = walks;
  const title = own.one.title(one.number);
  const metres = (value: number) => format.steelLength(value, facts.units);
  const { count, built } = one;
  const kg = format.withUnit(Math.round(count.kg), 'kg');
  const grating = count.stringerLines > 0 || count.shortRails > 0 || count.clamps > 0;
  const length = metres(count.metres);
  // A path on the floor names what is built on it; any other kind, its kilos counted.
  const counted =
    built !== null
      ? own.one.built(length, built, kg)
      : own.one.counted(length, one.kind === 'path' ? null : kg, grating);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet hg-walks-sheet"
      data-part="steel-walk"
      aria-label={title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{title}</span>
            <span className="hg-panels-line">{own.one.where(one.said, one.where)}</span>
          </span>
        </div>
        <div className="hg-walks-scroll">
          {one.faults.length === 0 ? null : (
            <ul className="hg-walks-faults">
              {one.faults.map((fault) => (
                <FaultLine key={faultKeyOf(fault)} fault={fault} facts={facts} />
              ))}
            </ul>
          )}
          <KindChoice one={one} facts={facts} />
          <MadeChoice one={one} facts={facts} />
          <WalkNumber
            label={own.one.width}
            length={one.width}
            ticks={[
              { value: one.widths.rare, label: own.one.rare },
              { value: one.widths.busy, label: own.one.often },
            ]}
            onSet={moves.width}
            facts={facts}
          />
          {one.height === null ? null : (
            <WalkNumber
              label={own.one.height}
              length={one.height}
              onSet={moves.height}
              facts={facts}
            />
          )}
          {one.fixes.length > 1 ? (
            <SegmentedControl
              label={own.one.held}
              fill
              value={one.fix}
              options={one.fixes.map((fix) => ({ value: fix, label: own.fix(fix) }))}
              onChange={(fix) => moves.fix(fix as WalkOneView['fix'])}
            />
          ) : (
            <p className="hg-walks-held">
              <span className="hg-walks-label">{own.one.held}</span>
              <span>{own.fix(one.fix)}</span>
            </p>
          )}
          <EdgesAndUp one={one} facts={facts} />
          <SlopeAndLegs one={one} facts={facts} />
          <span className="hg-walks-links">
            <Button variant="ghost" size="sm" onClick={moves.shape}>
              {own.one.path}
            </Button>
            <Button variant="ghost" size="sm" onClick={moves.remove}>
              {own.one.remove}
            </Button>
          </span>
        </div>
        {one.many > 1 ? (
          <SegmentedControl
            ariaLabel={own.one.thisOne}
            value={one.all ? 'all' : 'one'}
            fill
            options={[
              { value: 'one', label: own.one.thisOne },
              { value: 'all', label: own.one.all },
            ]}
            onChange={(value) => moves.all(value === 'all')}
          />
        ) : null}
        <StudioSteelPartFoot
          kind="walks"
          canUndo={facts.canUndo}
          words={words}
          said={<span className="hg-walks-counted">{counted}</span>}
          onUndo={facts.undo}
          onDone={moves.close}
        />
      </div>
    </section>
  );
}
