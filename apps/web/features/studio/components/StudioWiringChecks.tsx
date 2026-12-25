'use client';
import type { CheckRow, FaultRow } from '@raylinea/data/react';
import type { EarthWork, WiringCheck } from '@raylinea/domain';
import { Button, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { BarSaid } from './StudioBarPlace';
import { footUndoOf, StudioFootUndo } from './StudioFootUndo';
import { WiringCard, WiringChoices, type WiringFacts } from './StudioWiringCard';
import { WiringRow } from './StudioWiringParts';

/** What each check is about. */
const CHECK_GLYPH: Readonly<Record<WiringCheck['kind'], ShellGlyphName>> = {
  cold: 'snowflake',
  volts: 'bolt',
  input: 'inverter',
  parts: 'box',
  fuse: 'bolt',
  dc_cable: 'cable',
  surge_dc: 'bolt',
  surge_ac: 'bolt',
  dc_box: 'box',
  dc_switch: 'box',
  dc_inside: 'house',
  breaker: 'box',
  ac_cable: 'cable',
  ac_switch: 'box',
  leak: 'bolt',
  export: 'meter',
  solar_meter: 'meter',
  lock_switch: 'box',
  relay: 'box',
  earth: 'pin',
  breaker_strength: 'info',
  joins: 'meter',
  panel_bars: 'box',
  diesel: 'info',
  inside_metres: 'house',
  salt: 'info',
  no_load: 'info',
  no_meter: 'meter',
  combiners: 'box',
  hot_cable: 'sun',
  battery_cable: 'battery',
  battery_place: 'battery',
  battery_apart: 'battery',
  cloudy: 'battery',
  phases: 'meter',
  no_rule: 'info',
  panel_guess: 'info',
  bridge: 'cable',
  ground: 'info',
};

const lead = (glyph: ShellGlyphName): ReactNode => (
  <span className="hg-wiring-row-glyph">
    <ShellGlyph name={glyph} size="md" tone="current" />
  </span>
);
const onward = <ShellGlyph name="chevron-right" size="sm" tone="current" />;

interface FaultFacts {
  readonly facts: WiringFacts;
  readonly faults: readonly FaultRow[];
  /** So many inverters stand, so one alone is not numbered. */
  readonly count: number;
}

/** Each fault as a row; a press leads to where a person puts it right. */
function Faults({ faults, facts, count }: FaultFacts) {
  const { studio, words, say } = facts;
  return faults.map((row, i) => {
    const { fault, tone, leads } = row;
    const { title, line } = words.wiring.fault.said(row, count, say);
    return (
      <WiringRow
        // biome-ignore lint/suspicious/noArrayIndexKey: two faults of one kind differ only by their place in the list
        key={`${fault.kind}:${i}`}
        lead={lead('alert-triangle')}
        title={title}
        line={line}
        tone={tone}
        end={leads ? onward : null}
        onPress={leads ? () => studio.wiring.moves.openFault(row) : null}
      />
    );
  });
}

interface ChecksFacts extends FaultFacts {
  readonly checks: readonly CheckRow[];
}

/** Each check as a row; a press leads to where its number is changed. */
function Checks({ checks, facts }: Pick<ChecksFacts, 'checks' | 'facts'>) {
  const { studio, words, say } = facts;
  return checks.map(({ check, tone, leads }, i) => {
    const { title, line } = words.wiring.checks.said(check, say);
    return (
      <WiringRow
        // biome-ignore lint/suspicious/noArrayIndexKey: two checks of one kind differ only by their place in the list
        key={`${check.kind}:${i}`}
        lead={lead(CHECK_GLYPH[check.kind])}
        title={title}
        line={line}
        tone={tone}
        end={leads ? onward : null}
        onPress={leads ? () => studio.wiring.moves.openCheck(check) : null}
      />
    );
  });
}

/** Everything that is wrong at once, red first (`E40`), then the air a person typed. */
export function StudioWiringFaults({ checks, ...props }: ChecksFacts) {
  const { facts, faults } = props;
  const { fault } = facts.words.wiring;
  const red = faults.some(({ tone }) => tone === 'red');
  return (
    <WiringCard
      facts={facts}
      part="faults"
      title={fault.title(faults.length)}
      onClose={facts.studio.wiring.moves.close}
      foot={{ hint: fault.foot(red) }}
    >
      <ul className="hg-wiring-list">
        <Faults {...props} />
        <Checks checks={checks} facts={facts} />
      </ul>
    </WiringCard>
  );
}

/** Each number an engineer looks at, with where it is from (`E24`): what is wrong first, the earth last. */
export function StudioWiringChecks({ checks, ...props }: ChecksFacts) {
  const { facts } = props;
  const { words, studio } = facts;
  const said = words.wiring.checks;
  return (
    <WiringCard
      facts={facts}
      part="checks"
      wide
      title={said.title}
      sub={said.line}
      undo={false}
      onClose={studio.wiring.moves.close}
      foot={{ hint: said.foot }}
    >
      <ul className="hg-wiring-list" data-columns>
        <Faults {...props} />
        <Checks checks={checks} facts={facts} />
      </ul>
    </WiringCard>
  );
}

/** Whether a diesel set stands on the site: sun power must never push into it. */
export function StudioWiringDiesel({ facts, has }: { facts: WiringFacts; has: boolean | null }) {
  const { moves } = facts.studio.wiring;
  const { diesel } = facts.words.wiring.checks;
  return (
    <WiringChoices
      facts={facts}
      part="diesel"
      title={diesel.title}
      choices={[
        { key: 'yes', title: diesel.yes, line: diesel.yesWhy },
        { key: 'no', title: diesel.no, line: diesel.noWhy },
      ]}
      now={has === false ? 'no' : 'yes'}
      onClose={moves.close}
      onChoose={(key) => moves.diesel(key === 'yes')}
    />
  );
}

/**
 * The earthing (`E27`): how many pits, and the wire of all of it. Each pit has its name on the picture, and
 * is dragged on the ground.
 */
export function StudioWiringEarth({
  facts,
  earth: { pits, allM, lost },
}: {
  facts: WiringFacts;
  earth: EarthWork;
}) {
  const { words, studio, phone, footRef, say } = facts;
  const { moves, editable } = studio.wiring;
  const said = words.wiring.place.earth;
  const title = said.title(pits, say.metres(allM));
  const undo = footUndoOf(studio, words.undo, phone && editable && studio.canUndo);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-studio-bar hg-wiring-move"
      data-part="wiring-earth"
      data-tone={lost > 0 ? 'amber' : undefined}
      aria-label={title}
    >
      <BarSaid
        glyph={<ShellGlyph name={lost > 0 ? 'alert-triangle' : 'pin'} size="md" tone="current" />}
        line={title}
        under={lost > 0 ? said.lost(lost) : editable ? said.how : null}
        acts={
          <>
            {undo === null ? null : <StudioFootUndo undo={undo} />}
            <Button variant="primary" size="md" onClick={moves.rest}>
              {words.steel.done}
            </Button>
          </>
        }
      />
    </section>
  );
}
