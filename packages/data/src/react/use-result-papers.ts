'use client';
import type { DesignDetail } from '@raylinea/contracts';
import {
  bomReaderFor,
  type DrawingReader,
  type FormatPack,
  type History,
  mayHaveRates,
  type ShownBom,
  type StudioDocument,
} from '@raylinea/domain';
import type { ApprovalScreen } from './approval-view';
import type { BomMoney } from './bom-money-view';
import type { CountedOnNow } from './design-counted-now';
import type { EnergyWindow } from './energy-view';
import type { PaperStands } from './paper-set-view';
import { type ResultReads, wiringFaultsOf } from './result-notes-of';
import type { DesignSize, ResultScreen } from './result-screen-view';
import { useSameData } from './same-data';
import type { StudioSaveQueue } from './studio-save-queue';
import { useBasisPaper } from './use-basis-paper';
import type { useBomPapers } from './use-bom-papers';
import type { useDrawings } from './use-drawings';
import { useDrawingsPaper } from './use-drawings-paper';
import { useEnergyPaper } from './use-energy-paper';
import { useHandoverPaper } from './use-handover-paper';
import type { useHouseCamera } from './use-house-camera';
import type { ReadHouseSun } from './use-house-sun';
import { usePaperSet } from './use-paper-set';
import { usePowerCompany } from './use-power-company';
import { isBuiltPage, type ResultWindow, sheetsWindowOf } from './use-result-window';
import { useRoofPapers } from './use-roof-papers';

/** Who the page that prints the papers of the design is at; `null`: it is closed. */
export const printedFor = (window: Pick<ResultWindow, 'at'>): DrawingReader | null =>
  sheetsWindowOf(window)?.reader ?? null;

/** What a person may do with the papers. */
interface MayDo {
  readonly edit: boolean;
  readonly sign: boolean;
}

/** The BOM as the page that prints it knows it. */
interface BomOnPaper extends Pick<ReturnType<typeof useBomPapers>, 'empty' | 'make'> {
  /** `null` before its count. */
  readonly list: ShownBom | null;
  /** It is counted again. */
  readonly counting: boolean;
  /** What things cost; `null` for a person without the right to money. */
  readonly money: Pick<BomMoney, 'unsaved'> | null;
}

function energyStands({ year }: DesignSize, opens: boolean): PaperStands {
  if (year.kind === 'coming') return 'coming';
  if (year.kind === 'failed' || year.kind === 'offline') return 'lost';
  return opens ? 'has' : 'none';
}

function ratesOf({ money }: BomOnPaper, reader: DrawingReader | null) {
  return money !== null && reader !== null && mayHaveRates(reader)
    ? { unsaved: money.unsaved }
    : null;
}

/** Where the list of parts stands for this reader. */
function bomStands(
  { list, counting, empty }: BomOnPaper,
  reader: DrawingReader | null,
): PaperStands {
  if (list === null || counting) return 'coming';
  return reader !== null && empty.has(bomReaderFor(reader)) ? 'none' : 'has';
}

/**
 * The papers of a design beside its BOM: the drawings' files, the report of its year, its roof certificates, its
 * design basis report, what goes with the plant once it is built, and all of them together for one reader.
 */
export function useResultPapers(input: {
  readonly designId: string;
  readonly window: ResultWindow;
  readonly size: DesignSize;
  readonly may: MayDo;
  readonly opened: DesignDetail | null;
  readonly formats: Pick<FormatPack, 'utilities'>;
  readonly wiring: ResultReads['wiring'];
  readonly now: CountedOnNow;
  /** What the drawings are for is on its way to the server. */
  readonly stageComing: () => boolean;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly queue: Pick<StudioSaveQueue, 'savedVersion'>;
  readonly readAgain: () => Promise<unknown>;
  readonly signs: Pick<ApprovalScreen, 'signed'> & { readonly again: () => void };
  readonly drawings: Pick<ReturnType<typeof useDrawings>, 'drawn' | 'shotsOf'>;
  readonly bom: BomOnPaper;
  /** The year that stands: what it shows, and whether it leads to where it comes from. */
  readonly year: {
    readonly figures: () => Pick<EnergyWindow, 'shown' | 'inverterKw'>;
    readonly opens: boolean;
  };
  readonly house: ReturnType<typeof useHouseCamera>;
  readonly sunOf: ReadHouseSun;
}): {
  readonly screens: Pick<
    ResultScreen,
    'drawingsPaper' | 'energyPaper' | 'roofPapers' | 'handoverPaper' | 'paperSet'
  >;
  /** One step back in each: `false` with nothing open there. */
  readonly back: Readonly<Record<'set' | 'roof' | 'energy' | 'handover', () => boolean>>;
} {
  const { designId, window, size, may, opened, wiring, signs, bom, year } = input;
  const { now, latest, queue, readAgain } = input;
  const reader = printedFor(window);
  const saved = { designId, latest, queue, readAgain };
  const rates = useSameData(ratesOf(bom, reader));
  const told = { ...now, wiringFaults: () => wiringFaultsOf(wiring) };
  const files = useDrawingsPaper({
    ...{ ...saved, open: sheetsWindowOf(window) !== null, shotsOf: input.drawings.shotsOf },
    now: told,
  });
  const basis = useBasisPaper({ ...saved, now: told });
  const handover = useHandoverPaper({
    ...{ ...saved, open: isBuiltPage(window) },
    now: { ...told, stageComing: input.stageComing },
  });
  const energy = useEnergyPaper({
    ...{ ...saved, now, size, open: window.at?.tab === 'energy', energy: year.figures },
    ...{ house: input.house, sunOf: input.sunOf },
  });
  const roof = useRoofPapers({
    ...{ ...saved, now, window, opened, printing: reader !== null },
    ...{ drawn: input.drawings.drawn, maySign: may.sign },
  });
  const { company, keep, isKept } = usePowerCompany({
    ...{ designId, opened, wiring, editable: may.edit, open: reader === 'discom' },
    ...{ kwp: size.kwp, formats: input.formats },
  });
  const set = usePaperSet({
    ...{ designId, reader, readAgain, signed: signs.signed, signsAgain: signs.again },
    keepSite: keep,
    stands: () => (isKept() ? { design: latest.current?.present, site: opened?.site } : null),
    facts: {
      ...{ company, energy: energyStands(size, year.opens), bom: bomStands(bom, reader) },
      rates,
    },
    makes: {
      ...{ drawings: files.make, bom: bom.make, energy: energy.make, basis: basis.make },
      handover: handover.make,
    },
  });
  return {
    screens: {
      ...{ drawingsPaper: files.screen, energyPaper: energy.screen },
      ...{ roofPapers: roof.screen, handoverPaper: handover.screen, paperSet: set.screen },
    },
    back: { set: set.back, roof: roof.back, energy: energy.back, handover: handover.back },
  };
}
