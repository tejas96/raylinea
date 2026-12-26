'use client';
import type { LoadView, PhasesView, SiteSaveFailure } from '@raylinea/data/react';
import { Button, useFormat } from '@raylinea/ui';
import { type WiringChoice, WiringChoices, type WiringFacts } from './StudioWiringCard';
import { WiringNote } from './StudioWiringParts';

/** Each wire out of the meter in its picture, with its colour: red and blue, or the three phases and the neutral. */
const WIRES = {
  1: [
    { way: 'M28 25v13', wire: 'live-1' },
    { way: 'M36 25v13', wire: 'live-3' },
  ],
  3: [
    { way: 'M20 25v13', wire: 'live-1' },
    { way: 'M28 25v13', wire: 'live-2' },
    { way: 'M36 25v13', wire: 'live-3' },
    { way: 'M44 25v13', wire: 'neutral' },
  ],
} as const;
const PHASES = { one: 1, three: 3 } as const;

/** The wires that come into the house: two with one phase, four with three. */
function WiresArt({ live }: { live: 1 | 3 }) {
  return (
    <svg className="hg-wires-art" viewBox="0 0 64 40" aria-hidden="true">
      <rect className="hg-wires-meter" x="20" y="3" width="24" height="22" rx="5" />
      <path className="hg-wires-meter" d="M26 11h12" />
      {WIRES[live].map(({ way, wire }) => (
        <path key={way} data-wire={wire} d={way} />
      ))}
    </svg>
  );
}

/** That the answer did not save: said under the choices, and the button asks again. */
const NotSaved = ({ facts, failure }: { facts: WiringFacts; failure: SiteSaveFailure | null }) =>
  failure === null ? null : (
    <WiringNote tone="amber" title={facts.words.wiring.meter.notSaved(failure)} line={null} />
  );

/** Which meter is at the house (`E01`): the one thing asked before the first offer, and changed from *Checks*. */
export function StudioWiringMeter({
  facts,
  now,
  inOffer,
  pending,
  failure,
}: {
  facts: WiringFacts;
  now: 1 | 3 | null;
  inOffer: boolean;
  pending: boolean;
  failure: SiteSaveFailure | null;
}) {
  const { moves } = facts.studio.wiring;
  const { meter, battery } = facts.words.wiring;
  const choices: readonly WiringChoice<'one' | 'three'>[] = [
    { key: 'one', title: meter.one, line: meter.oneWires, art: <WiresArt live={1} /> },
    { key: 'three', title: meter.three, line: meter.threeWires, art: <WiresArt live={3} /> },
  ];
  // Only an offer asks it so: a wiring that stands on a line keeps it until another one is offered.
  const tools = inOffer ? (
    <Button variant="ghost" size="md" disabled={pending} onClick={() => moves.offGrid(true)}>
      {battery.alone.noMeter}
    </Button>
  ) : null;
  return (
    <WiringChoices
      {...{ facts, choices, pending, tools }}
      atOnce
      now={now === null ? null : now === 1 ? 'one' : 'three'}
      part="meter"
      title={meter.which}
      hint={meter.bill(now !== null)}
      note={<NotSaved {...{ facts, failure }} />}
      onClose={moves.close}
      onChoose={(key) => moves.phase(PHASES[key])}
    />
  );
}

/** One phase, and the roof is too big for that (`E07`): another meter, or fewer panels. */
export function StudioWiringPhases({
  facts,
  phases,
  pending,
  failure,
}: {
  facts: WiringFacts;
  phases: PhasesView;
  pending: boolean;
  failure: SiteSaveFailure | null;
}) {
  const { moves } = facts.studio.wiring;
  const { meter, offer } = facts.words.wiring;
  const { stay, panels, mostKw, more } = phases;
  const choices: WiringChoice<'three' | 'fewer'>[] = [
    { key: 'three', title: meter.phases.three, line: meter.phases.threeWhy(panels) },
  ];
  if (stay !== null)
    choices.push({
      key: 'fewer',
      title: offer.takePanels(stay),
      line: meter.off(panels - stay, more),
    });
  return (
    <WiringChoices
      {...{ facts, choices, pending }}
      part="phases"
      title={meter.phases.title(facts.say.kw(mostKw))}
      hint={meter.meterAll}
      act={{ label: offer.goOn, off: false }}
      note={<NotSaved {...{ facts, failure }} />}
      onClose={moves.close}
      onChoose={moves.fitPhases}
    />
  );
}

/** More than the bill allows (`E08`): ask for more, or use fewer panels. */
export function StudioWiringLoad({
  facts,
  load,
  pending,
  failure,
}: {
  facts: WiringFacts;
  load: LoadView;
  pending: boolean;
  failure: SiteSaveFailure | null;
}) {
  const { pack } = useFormat();
  const { moves } = facts.studio.wiring;
  const { meter, offer } = facts.words.wiring;
  const { say } = facts;
  const { stay, panels, loadKw, kw, askKw, more } = load;
  const passes = pack.wiring.powerCompany.lastPanelMayPass;
  const choices: WiringChoice<'ask' | 'fewer'>[] = [
    { key: 'ask', title: meter.load.ask(say.kw(askKw)), line: meter.phases.threeWhy(panels) },
  ];
  if (stay !== null)
    choices.push({
      key: 'fewer',
      title: offer.takePanels(stay),
      line: meter.off(panels - stay, more),
    });
  return (
    <WiringChoices
      {...{ facts, choices, pending }}
      part="load"
      title={meter.load.title(say.kw(loadKw), say.kw(kw))}
      hint={meter.load.counted(pack.wiring.powerCompany.counts, stay !== null && passes)}
      act={{ label: offer.goOn, off: false }}
      note={<NotSaved {...{ facts, failure }} />}
      onClose={moves.close}
      onChoose={moves.fitLoad}
    />
  );
}
