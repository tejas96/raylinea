'use client';
import type { DrawingsAbout, DrawingsPart } from '@raylinea/contracts';
import {
  type DrawingReader,
  feedsNothing,
  programNumberMeant,
  programNumberSet,
  signsAwaited,
  siteLineOf,
} from '@raylinea/domain';
import type { DrawingAsk } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { AfterBuildShown } from './after-build-view';
import type { ApprovalScreen } from './approval-view';
import { yearComingOf } from './design-size-of';
import type {
  DrawingsScreen,
  DrawingsShown,
  PrintShown,
  SheetsShown,
  SheetsTab,
  SigningShown,
  WiringStands,
} from './drawings-view';
import { panelsCommitOf } from './panels-commit';
import { programsAt, programsOf } from './programs-page';
import { type ResultReads, wiringFaultsOf } from './result-notes-of';
import type { DesignSize } from './result-screen-view';
import { useSameData, useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import { useCompanyOnPaper } from './use-company-on-paper';
import type { CustomerShown } from './use-customer-look';
import type { DesignYearRead } from './use-design-year';
import { type DrawnFrom, useDrawingAsk } from './use-drawing-ask';
import { useDrawingViews } from './use-drawing-views';
import { type StageRead, useDrawnSet } from './use-drawn-set';
import {
  isBuiltPage,
  type ResultWindow,
  type ResultWindowAt,
  roofWindowOf,
  type SheetsWindowAt,
  sheetsWindowOf,
} from './use-result-window';
import { useSignedSheets } from './use-signed-sheets';
import type { useSiteWeather } from './use-site-weather';

type Commits = Omit<Parameters<typeof panelsCommitOf>[0], 'formats'>;

interface DrawingsInput extends DrawnFrom, Commits {
  readonly editable: boolean;
  readonly window: ResultWindow;
  readonly size: DesignSize;
  readonly sun: Pick<DesignYearRead, 'coming'>;
  readonly notes: DrawingsShown['notes'];
  readonly approval: Pick<ApprovalScreen, 'signed' | 'named' | 'unread'>;
  readonly customer: Pick<CustomerShown, 'house'>;
  readonly stage: StageRead;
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
const printOf = (reader: DrawingReader, signed: ApprovalScreen['signed']): PrintShown => ({
  ...{ at: 'print', reader },
  awaits: signed === null ? [] : signsAwaited(reader, signed),
});

/** The page that stands open over the sheets. */
function pageOf(
  open: SheetsWindowAt | null,
  signed: ApprovalScreen['signed'],
  design: Parameters<typeof programsOf>[1],
): DrawingsShown['page'] {
  if (open?.programs !== undefined) return programsOf(open, design);
  return open === null || open.reader === null ? null : printOf(open.reader, signed);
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

/** What the papers of a sign say of outside the design. */
const isSigned = (part: DrawingsPart): boolean => part === 'place' || part === 'stage';
/** What the drawings as built are compared by. What they are for is told beside the list itself. */
const isCompared = (part: DrawingsPart): boolean => part === 'place' || part === 'signs';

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

/** Closes the sheet that stands open, else the page of the papers, of the files for other programs, or of their numbers. */
function stepBack(over: SheetsWindowAt | Signing | null, moves: DrawingsScreen['moves']): boolean {
  if (over === null) return false;
  if (over.sheet !== null) moves.closeSheet();
  else if (over.tab !== 'approval' && over.programs === 'numbers') moves.toPrograms();
  else if (over.tab !== 'approval' && (over.reader !== null || over.programs)) moves.toSheets();
  else return false;
  return true;
}

function wiringStandsOf(wiring: ResultReads['wiring']): WiringStands {
  if (wiring.kind !== 'made') return wiring.kind === 'making' ? 'feeds' : wiring.kind;
  return feedsNothing(wiring.value.wired) ? 'bare' : 'feeds';
}

/** Which of the drawings the open window shows. */
function shownIn(window: ResultWindow) {
  const open = sheetsWindowOf(window);
  const signing = signingOf(window);
  const listed = isBuiltPage(window);
  const over = open ?? signing;
  const drawn = over !== null || listed;
  return {
    ...{ open, signing, listed, over, drawn },
    // The page that lists what changed counts the sheets of the tab, so it draws them as the tab does.
    whole: open !== null || listed,
    isOpen: drawn || roofWindowOf(window) !== null,
  };
}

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
  /** The drawings with what changed on the site, for the page that lists it. */
  readonly after: Omit<AfterBuildShown, 'said' | 'unread' | 'sending'>;
} {
  const { window, opened, size, structure, wiring, notes } = input;
  const { open, signing, listed, over, drawn, whole, isOpen } = shownIn(window);
  const tab = tabOf(open);
  const { company, logoUrl, ...companyRead } = useCompanyOnPaper(over !== null);
  const { ask, askOf, weather } = useDrawingAsk(input, {
    isOpen,
    yearKwh: yearTold(size),
    installer: company?.name ?? null,
  });
  const place = placeOn(signing, weather);
  const signs = useSignsShown(input.designId, whole, input.approval);
  const isRecount = isCounting({ structure, wiring });
  const views = useDrawingViews({
    ...{ open: whole, ask, coming: isRecount, take: input.customer.house.take },
  });
  const kind = signing?.kind ?? null;
  const { tell, draw, stage } = useDrawnSet({
    ...{ designId: input.designId, stage: input.stage, ask, askOf, kind },
    ...{ isOpen: drawn, pictured: views.pictured },
    ...{ signed: signs.sheets, signedComing: signs.sheetsComing },
  });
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
    stage: stage.missing,
  });
  const what = useSameData(unread.what);
  const about = useSameFields<DrawingsAbout>({
    ...{ company, kwp: size.kwp, signs: signs.signed },
    customer: opened?.subject.customerName ?? null,
    site: opened && siteLineOf(opened.site),
    madeBy: opened?.design.createdBy?.name ?? null,
    ...{ wiringFaults: wiringFaultsOf(wiring), stage: stage.said },
  });
  const page = useSameData(
    pageOf(open, input.approval.signed, {
      ...{ ask, document: input.document, canType: input.editable },
    }),
  );
  const sheet = over?.sheet ?? null;
  const set = useSameFields<SheetsShown>({ sheet, about, logoUrl, coming, draw });
  const signed = useSameFields<SigningShown>({
    ...{ ...set, unread: useSameData(what.filter(isSigned)) },
  });
  const shown = useSameFields<DrawingsShown>({
    ...{ ...set, tab, views: views.shown, notes, page },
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
    toPrograms: () => window.to(programsAt('files')),
    toNumbers: () => window.to(programsAt('numbers')),
    typeNumber: (model, fact, value) =>
      void panelsCommitOf(input)((now) => programNumberSet(now, model, fact, value)),
    numberMeant: programNumberMeant,
    toSheets: () => toList(tab),
    readAgain: unread.retry,
  });
  const screen = useSameFields<DrawingsScreen>({
    ...{ shown: open === null ? null : shown, signing: signing === null ? null : signed },
    moves,
  });
  const steelFailed = structure.kind === 'failed';
  const lacks = useSameData(what.filter(isCompared));
  const failed = useMemo(() => notes.filter(({ kind }) => kind === 'failed'), [notes]);
  return {
    ...{ screen, back: () => stepBack(over, moves), shotsOf: views.shotsOf },
    drawn: { ask, coming: stillDrawn, steelFailed },
    after: {
      ...{ tell: listed ? tell : null, again: stage.again, lacks, failed },
      coming: stillDrawn || signs.coming,
    },
  };
}
