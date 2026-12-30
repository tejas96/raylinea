'use client';
import {
  type EnergyHand,
  type EnergySet,
  type FormatPack,
  kwhInYear,
  LOSS_SLIDE,
  lossUnset,
  monthLinesOf,
  type SetLoss,
  type StudioDocument,
  yearMonthsOf,
} from '@raylinea/domain';
import { useMemo, useState } from 'react';
import { energyShownNow } from './energy-shown-now';
import type { EnergyFigures, EnergyWindow, LossMoves, LossOpen } from './energy-view';
import type { DesignSize } from './result-screen-view';
import type { SideSaving } from './studio-save-queue';
import type { DesignYearRead } from './use-design-year';
import { useEnergyStart } from './use-energy-start';
import type { PanelSuns } from './use-panel-suns';

interface EnergyAsk {
  readonly document: StudioDocument | null;
  readonly size: DesignSize;
  readonly suns: PanelSuns;
  readonly sun: DesignYearRead;
  readonly formats: Pick<FormatPack, 'energy' | 'proposal'>;
}

/** The figures of a year that is known; `null` where its server told no year before losses. */
function figuresOf({ document, size, suns, sun, formats }: EnergyAsk): EnergyFigures | null {
  if (size.year.kind !== 'known') return null;
  const { kwh } = size.year;
  const shown = energyShownNow({ document, kwh, suns, sun });
  if (shown === null) return null;
  const { rows, kinds } = document?.panels ?? { rows: [], kinds: [] };
  const { fall, value } = sun;
  const months = value?.months
    ? yearMonthsOf({
        ...{ rows, kinds, place: value.months, kwh },
        monthsOf: (row) => suns.byRow?.get(row)?.months,
      })
    : null;
  const year = formats.proposal?.lifetimeYears;
  return {
    ...shown,
    months: months && { kwh: months, lines: monthLinesOf(months) },
    last:
      year === undefined
        ? null
        : {
            ...{ year, kwh: kwhInYear(kwh, fall.percent, year) },
            ...{ fallPercent: fall.percent, from: fall.from },
          },
  };
}

/** The open loss as it counts now. */
function openOf(
  name: EnergySet,
  {
    losses,
    document,
    formats,
  }: Pick<EnergyAsk, 'document' | 'formats'> & Pick<DesignYearRead, 'losses'>,
): LossOpen | null {
  const line = losses?.lines.find((each): each is SetLoss => each.name === name);
  if (line === undefined) return null;
  const { rows, kinds } = document?.panels ?? { rows: [], kinds: [] };
  const unset =
    line.from === 'person' ? lossUnset({ rows, kinds, facts: formats.energy }, name).percent : null;
  return { name, percent: line.percent, from: line.from, slide: LOSS_SLIDE[name], unset };
}

/** The energy window of the Result step while it stands open, and its one loss that a person changes. */
export function useEnergyWindow(
  input: EnergyAsk & {
    readonly open: boolean;
    readonly editable: boolean;
    readonly hand: EnergyHand | undefined;
    readonly lossMoves: LossMoves;
  },
): {
  readonly energy: EnergyWindow | null;
  readonly saving: SideSaving;
  /** What the year shows now, also while its window is closed. */
  readonly figures: () => Pick<EnergyWindow, 'shown' | 'inverterKw'>;
  /** The year leads here: an api of before says the year alone, and not what it lost. */
  readonly opens: boolean;
  /** What new designs start with goes out again, where it was not saved. */
  readonly again: () => void;
  /** The open loss closes; `false` with none. */
  readonly back: () => boolean;
} {
  const { open, editable, document, size, suns, sun, formats, hand, lossMoves } = input;
  const [opened, setOpened] = useState<EnergySet | null>(null);
  if (!open && opened !== null) setOpened(null);
  const shown = useMemo(
    () => (open ? figuresOf({ document, size, suns, sun, formats }) : null),
    [open, document, size, suns, sun, formats],
  );
  const { every, saving, again } = useEnergyStart(open && editable, hand);
  const { losses, inverterKw } = sun;
  const energy = useMemo((): EnergyWindow | null => {
    if (!open) return null;
    return {
      ...{ year: size.year, shown, inverterKw, every },
      open: editable && opened !== null ? openOf(opened, { losses, document, formats }) : null,
      moves: editable ? { ...lossMoves, openLoss: setOpened } : null,
    };
  }, [
    open,
    size.year,
    shown,
    inverterKw,
    every,
    losses,
    opened,
    editable,
    lossMoves,
    document,
    formats,
  ]);
  const back = () => {
    if (!open || opened === null) return false;
    setOpened(null);
    return true;
  };
  return {
    ...{ energy, saving, again, back },
    figures: () => ({
      shown: shown ?? figuresOf({ document, size, suns, sun, formats }),
      inverterKw,
    }),
    opens: size.year.kind === 'known' && losses !== null,
  };
}
