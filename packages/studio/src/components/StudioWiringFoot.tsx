'use client';
import type { SteadyStudio } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { AnimatePresence } from '@raylinea/ui';
import { type Ref, useEffect, useState } from 'react';
import { useSteelFootFocus } from '../hooks/use-steel-foot-focus';
import { useWiringFigures } from '../hooks/use-wiring-figures';
import { AddItemPanel } from './AddItemPanel';
import { ImportPanel } from './ImportPanel';
import {
  StudioWiringBatteries,
  StudioWiringBattery,
  StudioWiringHybrid,
} from './StudioWiringBattery';
import { StudioWiringBoard } from './StudioWiringBoards';
import { StudioWiringBox } from './StudioWiringBox';
import { StudioWiringBoxes, StudioWiringRemove } from './StudioWiringBoxes';
import { StudioWiringCable } from './StudioWiringCable';
import type { WiringFacts } from './StudioWiringCard';
import {
  StudioWiringChecks,
  StudioWiringDiesel,
  StudioWiringEarth,
  StudioWiringFaults,
} from './StudioWiringChecks';
import { StudioWiringLoad, StudioWiringMeter, StudioWiringPhases } from './StudioWiringMeter';
import { StudioWiringModels } from './StudioWiringModels';
import { StudioWiringMove } from './StudioWiringMove';
import { StudioWiringNumber } from './StudioWiringNumber';
import { StudioWiringOffer } from './StudioWiringOffer';
import { StudioWiringShade } from './StudioWiringShade';
import { StudioWiringShutOff } from './StudioWiringSmall';
import { StudioWiringString } from './StudioWiringString';
import {
  StudioWiringFree,
  StudioWiringPlace,
  StudioWiringRenew,
  StudioWiringStrings,
} from './StudioWiringStrings';

/** The part that stands, by its kind. */
function Part({
  facts,
  added,
  onAdd,
}: {
  facts: WiringFacts;
  added: string | null;
  onAdd: (() => void) | null;
}) {
  const { foot, panels } = facts.studio.wiring;
  switch (foot?.kind) {
    case undefined:
      return null;
    case 'meter':
      return <StudioWiringMeter {...{ facts, ...foot }} />;
    case 'offer':
      return <StudioWiringOffer {...{ facts, onAdd, ...foot }} />;
    case 'models':
      return <StudioWiringModels {...{ facts, onAdd, added, panels, ...foot }} />;
    case 'string':
      return <StudioWiringString key={foot.string.id} facts={facts} view={foot.string} />;
    case 'strings':
      return <StudioWiringStrings {...{ facts, ...foot }} />;
    case 'box':
      return <StudioWiringBox facts={facts} view={foot.box} />;
    case 'boxes':
      return <StudioWiringBoxes facts={facts} view={foot.boxes} />;
    case 'remove':
      return <StudioWiringRemove facts={facts} view={foot.remove} />;
    case 'place':
      return <StudioWiringPlace facts={facts} place={foot.place} />;
    case 'cable':
      return <StudioWiringCable facts={facts} view={foot.cable} />;
    case 'move':
      return <StudioWiringMove facts={facts} view={foot.move} />;
    case 'number':
      return <StudioWiringNumber key={foot.number.number.of} facts={facts} view={foot.number} />;
    case 'free':
      return <StudioWiringFree facts={facts} free={foot.free} />;
    case 'shade':
      return <StudioWiringShade key={foot.shade.string.id} facts={facts} shade={foot.shade} />;
    case 'faults':
      return <StudioWiringFaults {...{ facts, ...foot }} />;
    case 'checks':
      return <StudioWiringChecks {...{ facts, ...foot }} />;
    case 'diesel':
      return <StudioWiringDiesel facts={facts} has={foot.has} />;
    case 'earth':
      return <StudioWiringEarth facts={facts} earth={foot.earth} />;
    case 'phases':
      return <StudioWiringPhases {...{ facts, ...foot }} />;
    case 'load':
      return <StudioWiringLoad {...{ facts, ...foot }} />;
    case 'battery':
      return <StudioWiringBattery facts={facts} battery={foot.battery} />;
    case 'batteries':
      return <StudioWiringBatteries facts={facts} batteries={foot.batteries} />;
    case 'hybrid':
      return <StudioWiringHybrid facts={facts} hybrid={foot.hybrid} />;
    case 'board':
      return <StudioWiringBoard facts={facts} board={foot.board} />;
    case 'shut_off':
      return <StudioWiringShutOff facts={facts} shutOff={foot.shutOff} />;
    case 'renew':
      return <StudioWiringRenew {...{ facts, ...foot }} />;
  }
}

/**
 * An inverter just added to the catalog with *Add and select*: picked in the open list as soon as the list
 * knows what it would carry here. One that cannot work here stays the first row, with its reason.
 */
function useInverterAdded({ wiring: { foot, moves } }: SteadyStudio) {
  const [key, put] = useState<string | null>(null);
  const models = foot?.kind === 'models' ? foot.models : null;
  const fits = models?.some((row) => row.key === key && row.fits) === true;
  const listed = foot?.kind === 'models';
  useEffect(() => {
    if (key === null) return;
    if (fits) moves.model(key);
    if (fits || !listed) put(null);
  }, [key, fits, listed, moves]);
  return { key, put };
}

/**
 * What stands open at the foot of the Wiring step, one part at a time. An inverter the catalog
 * lacks is added in the catalog's own form, over the part that asked for it.
 */
export function StudioWiringFoot({
  studio,
  words,
  phone,
  footRef: given,
  onSite,
}: {
  studio: SteadyStudio;
  words: StudioCanvasWords;
  phone: boolean;
  footRef: Ref<HTMLElement> | null;
  onSite: (() => void) | null;
}) {
  // The part that opens here takes the keyboard's focus, and gives it back to its opener as it closes.
  const footRef = useSteelFootFocus(given);
  const say = useWiringFigures(studio.units);
  const [adding, setAdding] = useState<'one' | 'many' | null>(null);
  const added = useInverterAdded(studio);
  const { rights } = studio.panels;
  const facts: WiringFacts = { studio, words, phone, footRef, say, onSite };
  return (
    <>
      <Part facts={facts} added={added.key} onAdd={rights.adds ? () => setAdding('one') : null} />
      <AnimatePresence>
        {adding === 'one' ? (
          <AddItemPanel
            key="one"
            kind="inverter"
            caller="picker"
            priced={rights.prices}
            onClose={() => setAdding(null)}
            onAdded={(item) => {
              setAdding(null);
              added.put(item.id);
            }}
            onSpreadsheet={() => setAdding('many')}
          />
        ) : null}
        {adding === 'many' ? <ImportPanel key="many" onClose={() => setAdding(null)} /> : null}
      </AnimatePresence>
    </>
  );
}
