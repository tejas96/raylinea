'use client';
import type { LoadView, PhasesView } from '@raylinea/data/react';
import { useFormat } from '@raylinea/ui';
import { type WiringChoice, WiringChoices, type WiringFacts } from './StudioWiringCard';
import { WiringNote } from './StudioWiringParts';

/** Each wire out of the meter in its picture; the last one is the neutral. */
const WIRES: Readonly<Record<1 | 3, readonly string[]>> = {
  1: ['M28 25v13', 'M36 25v13'],
  3: ['M20 25v13', 'M28 25v13', 'M36 25v13', 'M44 25v13'],
};
const PHASES = { one: 1, three: 3 } as const;

/** The wires that come into the house: two with one phase, four with three. */
function WiresArt({ live }: { live: 1 | 3 }) {
  const wires = WIRES[live];
  return (
    <svg className="hg-wires-art" viewBox="0 0 64 40" aria-hidden="true">
      <rect className="hg-wires-meter" x="20" y="3" width="24" height="22" rx="5" />
      <path className="hg-wires-meter" d="M26 11h12" />
      {wires.map((way, i) => (
        <path key={way} data-wire={i === live ? 'neutral' : `live-${i + 1}`} d={way} />
      ))}
    </svg>
  );
}

/** That the answer did not save: said under the choices, and the button asks again. */
const NotSaved = ({ facts, failed }: { facts: WiringFacts; failed: boolean }) =>
  failed ? <WiringNote tone="amber" title={facts.words.wiring.meter.notSaved} line={null} /> : null;

/** Which meter is at the house (`E01`): the one thing asked before the first offer. */
export function StudioWiringMeter({
  facts,
  pending,
  failed,
}: {
  facts: WiringFacts;
  pending: boolean;
  failed: boolean;
}) {
  const { moves } = facts.studio.wiring;
  const { meter } = facts.words.wiring;
  const choices: readonly WiringChoice<'one' | 'three'>[] = [
    { key: 'three', title: meter.three, line: meter.threeWires, art: <WiresArt live={3} /> },
    { key: 'one', title: meter.one, line: meter.oneWires, art: <WiresArt live={1} /> },
  ];
  return (
    <WiringChoices
      {...{ facts, choices, pending }}
      part="meter"
      title={meter.which}
      hint={meter.bill}
      note={<NotSaved {...{ facts, failed }} />}
      onClose={moves.phaseLater}
      onChoose={(key) => moves.phase(PHASES[key])}
    />
  );
}

/** One phase, and the roof is too big for that (`E07`): another meter, or fewer panels. */
export function StudioWiringPhases({
  facts,
  phases,
  pending,
  failed,
}: {
  facts: WiringFacts;
  phases: PhasesView;
  pending: boolean;
  failed: boolean;
}) {
  const { moves } = facts.studio.wiring;
  const { meter, offer } = facts.words.wiring;
  const { stay, panels, mostKw } = phases;
  const choices: WiringChoice<'three' | 'fewer'>[] = [
    { key: 'three', title: meter.phases.three, line: meter.phases.threeWhy(panels) },
  ];
  if (stay !== null)
    choices.push({ key: 'fewer', title: offer.takePanels(stay), line: meter.off(panels - stay) });
  return (
    <WiringChoices
      {...{ facts, choices, pending }}
      part="phases"
      title={meter.phases.title(facts.say.kw(mostKw))}
      note={<NotSaved {...{ facts, failed }} />}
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
  failed,
}: {
  facts: WiringFacts;
  load: LoadView;
  pending: boolean;
  failed: boolean;
}) {
  const { pack } = useFormat();
  const { moves } = facts.studio.wiring;
  const { meter, offer } = facts.words.wiring;
  const { say } = facts;
  const { stay, panels, loadKw, kw, askKw } = load;
  const choices: WiringChoice<'ask' | 'fewer'>[] = [
    { key: 'ask', title: meter.load.ask(say.kw(askKw)), line: meter.phases.threeWhy(panels) },
  ];
  if (stay !== null)
    choices.push({ key: 'fewer', title: offer.takePanels(stay), line: meter.off(panels - stay) });
  return (
    <WiringChoices
      {...{ facts, choices, pending }}
      part="load"
      title={meter.load.title(say.kw(loadKw), say.kw(kw))}
      hint={meter.load.counted(pack.wiring.powerCompany.counts)}
      note={<NotSaved {...{ facts, failed }} />}
      onClose={moves.close}
      onChoose={moves.fitLoad}
    />
  );
}
