'use client';
import type { DrawingsAbout, DrawingsPart } from '@raylinea/contracts';
import {
  type DesignSignKind,
  type DrawingReader,
  drawingsFor,
  feedsNothing,
  papersOfSign,
  signsAwaited,
  siteLineOf,
} from '@raylinea/domain';
import {
  type DrawingAsk,
  drawingPagesOf,
  drawingsFramed,
  NOT_PICTURED,
  type SetAsk,
} from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { ApprovalScreen } from './approval-view';
import { yearComingOf } from './design-size-of';
import type {
  DrawingsScreen,
  DrawingsShown,
  SheetsShown,
  SheetsTab,
  SigningShown,
  WiringStands,
} from './drawings-view';
import { type ResultReads, wiringFaultsOf } from './result-notes-of';
import type { DesignSize } from './result-screen-view';
import { useSameData, useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import { useCompanyOnPaper } from './use-company-on-paper';
import type { CustomerShown } from './use-customer-look';
import type { DesignYearRead } from './use-design-year';
import { type DrawnFrom, useDrawingAsk } from './use-drawing-ask';
import { useDrawingViews } from './use-drawing-views';
import {
  type ResultWindow,
  type ResultWindowAt,
  roofWindowOf,
  type SheetsWindowAt,
  sheetsWindowOf,
} from './use-result-window';
import { useSignedSheets } from './use-signed-sheets';
import type { useSiteWeather } from './use-site-weather';

interface DrawingsInput extends DrawnFrom {
  readonly window: ResultWindow;
  readonly size: DesignSize;
  readonly sun: Pick<DesignYearRead, 'coming'>;
  readonly notes: DrawingsShown['notes'];
  readonly approval: Pick<ApprovalScreen, 'signed' | 'named' | 'unread'>;
  readonly customer: Pick<CustomerShown, 'house'>;
}

/** Who reads the drawings of a tab. */
const READER_OF: Readonly<Record<SheetsTab, DrawingReader>> = {
  drawings: 'all',
  fabrication: 'workshop',
};

const tabOf = (open: SheetsWindowAt | null): SheetsTab => open?.tab ?? 'drawings';

/** A sign that is being written shows the papers that it covers. */
type Signing = Extract<ResultWindowAt, { page: 'sign' }>;
const signingOf = ({ at }: ResultWindow): Signing | null =>
  at?.tab === 'approval' && at.page === 'sign' ? at : null;

/** The page that prints the papers of the design. Signs that are not read are not said to be missing: the server knows them. */
function printOf(
  open: SheetsWindowAt | null,
  signed: ApprovalScreen['signed'],
): DrawingsShown['print'] {
  const reader = open?.reader ?? null;
  if (reader === null) return null;
  return { reader, awaits: signed === null ? [] : signsAwaited(reader, signed) };
}

/** Why a part has no answer: it failed, or the device is offline, and then it comes by itself. `null`: it has one. */
type Missing = { readonly retry: (() => void) | null } | null;

const failedOr = (retry: (() => void) | null): Missing => retry && { retry };

/** The weather and the codes of the place are read, or a source outside is still asked for them. */
const isPlaceComing = ({ read, failed }: ReturnType<typeof useSiteWeather>): boolean =>
  read.kind === 'loading' ||
  (read.kind === 'ready' && read.value.asking === true && failed === null);

/** What the sheets in hand say of the place: the papers of an electric sign say nothing of it. */
function placeOn(signing: Signing | null, weather: ReturnType<typeof useSiteWeather>) {
  if (signing?.kind === 'electric') return { coming: false, missing: null };
  return { coming: isPlaceComing(weather), missing: failedOr(weather.failed) };
}

/** The steel or the wiring is counted again after a change. */
const isCounting = ({ structure, wiring }: ResultReads): boolean =>
  (structure.kind === 'made' && structure.coming) || (wiring.kind === 'made' && wiring.coming);

/** The signs as the sheets of the open window say them, with the sheets that they name. */
function useSignsShown(
  designId: string,
  isOpen: boolean,
  { signed, named, unread }: DrawingsInput['approval'],
) {
  const { sheets, coming, retry } = useSignedSheets(designId, isOpen ? named : null);
  const lost = unread === 'coming' ? null : unread;
  return {
    sheets,
    sheetsComing: coming,
    coming: coming || unread === 'coming',
    // A sheet that is not the signed one never stands under the signer's name.
    signed: retry === null ? signed : null,
    missing: lost ?? failedOr(retry),
  };
}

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

/** Closes the sheet that stands open, else the page that prints the papers. */
function stepBack(over: SheetsWindowAt | Signing | null, moves: DrawingsScreen['moves']): boolean {
  if (over === null) return false;
  if (over.sheet !== null) moves.closeSheet();
  else if (over.tab !== 'approval' && over.reader !== null) moves.closePrint();
  else return false;
  return true;
}

function wiringStandsOf(wiring: ResultReads['wiring']): WiringStands {
  if (wiring.kind !== 'made') return wiring.kind === 'making' ? 'feeds' : wiring.kind;
  return feedsNothing(wiring.value.wired) ? 'bare' : 'feeds';
}

const wholeSet = (signed: SetAsk['signed'], pictured: SetAsk['pictured']): SetAsk => ({
  ...{ only: drawingsFor('all'), signed, pictured, connection: null },
});
/** A sign is of the drawings alone: no picture of the 3D is under it. */
const setOfSign = (kind: DesignSignKind): SetAsk => ({
  ...{ only: papersOfSign(kind), signed: [], pictured: NOT_PICTURED, connection: null },
});

/**
 * The drawings of the design, made anew as it changes while their window stands open; and while a sign is written,
 * those that it covers. The roof certificates are worked out from the same (`drawn`).
 */
export function useDrawings(input: DrawingsInput): {
  readonly screen: DrawingsScreen;
  /** One step back inside the window; `false` where the window itself is what closes. */
  readonly back: () => boolean;
  /** The pictures of the 3D that this device took of a design (`useDrawingViews`). */
  readonly shotsOf: ReturnType<typeof useDrawingViews>['shotsOf'];
  /** What papers of the design are drawn from; `coming`: it is still worked out, or asked of the place. */
  readonly drawn: {
    readonly ask: DrawingAsk | null;
    readonly coming: boolean;
    readonly steelFailed: boolean;
  };
} {
  const { window, opened, size, structure, wiring, notes } = input;
  const open = sheetsWindowOf(window);
  const tab = tabOf(open);
  const signing = signingOf(window);
  const over = open ?? signing;
  const isOpen = over !== null || roofWindowOf(window) !== null;
  const { company, logoUrl, ...companyRead } = useCompanyOnPaper(over !== null);
  const { ask, weather } = useDrawingAsk(input, {
    isOpen,
    yearKwh: yearTold(size),
    installer: company?.name ?? null,
  });
  const place = placeOn(signing, weather);
  const signs = useSignsShown(input.designId, open !== null, input.approval);
  const isRecount = isCounting({ structure, wiring });
  const views = useDrawingViews({
    ...{ open: open !== null, ask, coming: isRecount, take: input.customer.house.take },
  });
  const { pictured } = views;
  const kind = signing?.kind ?? null;
  const { sheets: kept, sheetsComing } = signs;
  const draw = useMemo((): SheetsShown['draw'] => {
    if (ask === null || sheetsComing) return null;
    const set = kind === null ? wholeSet(kept, pictured) : setOfSign(kind);
    return (head, words) => drawingsFramed(drawingPagesOf(ask, words, set), head, words);
  }, [ask, kind, kept, sheetsComing, pictured]);
  const stillDrawn = isRecount || place.coming;
  const coming =
    draw === null ||
    stillDrawn ||
    // The papers of a sign say no year and no other sign.
    (kind === null && (yearComingOf(size.year, input.sun) || companyRead.coming || signs.coming));
  const unread = unreadOf({
    place: place.missing,
    year: yearMissing(size),
    company: failedOr(companyRead.retry),
    signs: signs.missing,
  });
  const what = useSameData(unread.what);
  const about = useSameFields<DrawingsAbout>({
    ...{ company, kwp: size.kwp, signs: signs.signed },
    customer: opened?.subject.customerName ?? null,
    site: opened && siteLineOf(opened.site),
    madeBy: opened?.design.createdBy?.name ?? null,
    wiringFaults: wiringFaultsOf(wiring),
  });
  const print = useSameData(printOf(open, input.approval.signed));
  const sheet = over?.sheet ?? null;
  const set = useSameFields<SheetsShown>({ sheet, about, logoUrl, coming, draw });
  const signed = useSameFields<SigningShown>({ ...set, placeAgain: place.missing?.retry ?? null });
  const shown = useSameFields<DrawingsShown>({
    ...{ ...set, tab, views: views.shown, notes, print },
    ...{ unread: what, canRetry: unread.canRetry },
    wiring: wiringStandsOf(wiring),
  });
  const toSheet = (to: number | null) => {
    if (signing !== null) window.to({ ...signing, sheet: to });
    else if (open !== null) window.to({ tab, sheet: to, reader: null });
  };
  const toList = (of: SheetsTab) => window.to({ tab: of, sheet: null, reader: null });
  const printFor = (reader: DrawingReader) => window.to({ tab, sheet: null, reader });
  const moves = useStableMoves<DrawingsScreen['moves']>({
    open: toList,
    toSheet,
    closeSheet: () => toSheet(null),
    toPrint: () => printFor(READER_OF[tab]),
    print: printFor,
    closePrint: () => toList(tab),
    readAgain: unread.retry,
  });
  const screen = useSameFields<DrawingsScreen>({
    ...{ shown: open === null ? null : shown, signing: signing === null ? null : signed },
    moves,
  });
  const steelFailed = structure.kind === 'failed';
  return {
    ...{ screen, back: () => stepBack(over, moves), shotsOf: views.shotsOf },
    drawn: { ask, coming: stillDrawn, steelFailed },
  };
}
