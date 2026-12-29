'use client';
import type { DesignDetail, DrawingsAbout, DrawingsPart } from '@raylinea/contracts';
import {
  type FormatPack,
  type RoofFacts,
  type StudioDocument,
  siteLineOf,
  weatherTold,
} from '@raylinea/domain';
import {
  type DrawingAsk,
  drawingAskOf,
  drawingPagesOf,
  drawingsFramed,
  legsMadeOf,
} from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { ApprovalScreen } from './approval-view';
import { yearComingOf } from './design-size-of';
import type { DrawingsScreen, DrawingsShown } from './drawings-view';
import { type ResultReads, wiringFaultsOf } from './result-notes-of';
import type { DesignSize } from './result-screen-view';
import { useSameData, useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import { useCompanyOnPaper } from './use-company-on-paper';
import type { DesignYearRead } from './use-design-year';
import type { ResultWindow, ResultWindowAt } from './use-result-window';
import { mountOf, siteOf } from './use-site-form';
import { useSiteWeather } from './use-site-weather';

interface DrawingsInput extends ResultReads {
  readonly designId: string;
  readonly window: ResultWindow;
  readonly document: StudioDocument | null;
  readonly facts: RoofFacts;
  readonly formats: FormatPack;
  readonly opened: DesignDetail | null;
  readonly size: DesignSize;
  readonly sun: Pick<DesignYearRead, 'coming'>;
  readonly notes: DrawingsShown['notes'];
  readonly approval: Pick<ApprovalScreen, 'signed' | 'unread'>;
}

type DrawingsOpen = Extract<ResultWindowAt, { tab: 'drawings' }>;
const drawingsOpenOf = ({ at }: ResultWindow): DrawingsOpen | null =>
  at?.tab === 'drawings' ? at : null;

/** Why a part has no answer: it failed, or the device is offline, and then it comes by itself. `null`: it has one. */
type Missing = { readonly retry: (() => void) | null } | null;

const failedOr = (retry: (() => void) | null): Missing => retry && { retry };

/** The parts that could not be read, and one way to read them again. */
function unreadOf(parts: Readonly<Record<DrawingsPart, Missing>>) {
  const names = Object.keys(parts) as DrawingsPart[];
  const again = names.flatMap((part) => parts[part]?.retry ?? []);
  return {
    what: names.filter((part) => parts[part] !== null),
    canRetry: again.length > 0,
    retry: () => {
      for (const retry of again) retry();
    },
  };
}

const yearTold = ({ year }: DesignSize): DrawingAsk['yearKwh'] => {
  if (year.kind === 'known') return year.kwh;
  return year.kind === 'unknown' ? null : 'unread';
};

function yearMissing({ year }: DesignSize): Missing {
  if (year.kind === 'offline') return { retry: null };
  return year.kind === 'failed' ? { retry: year.retry } : null;
}

/** The drawings of the design, made anew as it changes while their window stands open. */
export function useDrawings(input: DrawingsInput): {
  readonly screen: DrawingsScreen;
  readonly back: () => boolean;
} {
  const { window, document, facts, formats, opened, size, structure, wiring, notes } = input;
  const open = drawingsOpenOf(window);
  const isOpen = open !== null;
  const { company, logoUrl, ...companyRead } = useCompanyOnPaper(isOpen);
  const weather = useSiteWeather(input.designId, isOpen, opened?.site ?? null);
  const said = weather.read.kind === 'ready' ? weather.read.value : null;
  const told = useSameData({
    wind: weatherTold(said, 'code_wind'),
    quake: weatherTold(said, 'quake_zone'),
    heat: weatherTold(said, 'heat'),
    sea: weatherTold(said, 'sea_km'),
  });
  const yearKwh = yearTold(size);
  const { signed, unread: signsUnread } = input.approval;
  const installer = company?.name ?? null;
  const ask = useMemo((): DrawingAsk | null => {
    const waits = structure.kind === 'making' || wiring.kind === 'making';
    if (!isOpen || document === null || opened === null || waits) return null;
    const { design, subject } = opened;
    return drawingAskOf({
      ...{ document, facts, formats, weather: told, yearKwh, installer },
      mount: mountOf(design.mount),
      site: siteOf(opened.site),
      customer: subject.customerName,
      designer: design.createdBy?.name ?? null,
      wired: wiring.kind === 'made' ? wiring.value.wired : null,
      legs:
        structure.kind === 'made' && document.steel !== undefined
          ? legsMadeOf(structure.value.steel.answer.made, document, document.steel)
          : null,
    });
  }, [isOpen, document, facts, formats, yearKwh, told, opened, structure, wiring, installer]);
  const draw = useMemo(
    (): DrawingsShown['draw'] =>
      ask && ((head, words) => drawingsFramed(drawingPagesOf(ask, words), head, words)),
    [ask],
  );
  const coming =
    draw === null ||
    (structure.kind === 'made' && structure.coming) ||
    (wiring.kind === 'made' && wiring.coming) ||
    yearComingOf(size.year, input.sun) ||
    companyRead.coming ||
    signsUnread === 'coming' ||
    weather.read.kind === 'loading' ||
    (said?.asking === true && weather.failed === null);
  const unread = unreadOf({
    place: failedOr(weather.failed),
    year: yearMissing(size),
    company: failedOr(companyRead.retry),
    signs: signsUnread === 'coming' ? null : signsUnread,
  });
  const what = useSameData(unread.what);
  const about = useSameFields<DrawingsAbout>({
    ...{ company, kwp: size.kwp, signs: signed },
    customer: opened?.subject.customerName ?? null,
    site: opened && siteLineOf(opened.site),
    madeBy: opened?.design.createdBy?.name ?? null,
    wiringFaults: wiringFaultsOf(wiring),
  });
  const shown = useSameFields<DrawingsShown>({
    ...{ sheet: open?.sheet ?? null, about, logoUrl, notes, coming, draw },
    ...{ unread: what, canRetry: unread.canRetry, noWiring: wiring.kind === 'none' },
  });
  const to = (sheet: number | null) => window.to({ tab: 'drawings', sheet });
  const moves = useStableMoves<DrawingsScreen['moves']>({
    open: () => to(null),
    toSheet: to,
    closeSheet: () => to(null),
    readAgain: unread.retry,
  });
  const screen = useSameFields<DrawingsScreen>({ shown: isOpen ? shown : null, moves });
  /** One step back inside the window; `false` where the window itself is what closes. */
  const back = () => {
    if (open?.sheet == null) return false;
    moves.closeSheet();
    return true;
  };
  return { screen, back };
}
