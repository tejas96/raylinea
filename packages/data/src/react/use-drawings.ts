'use client';
import type { DesignDetail, DrawingsAbout, DrawingsPart } from '@raylinea/contracts';
import {
  drawingsFor,
  type FormatPack,
  papersOfSign,
  type RoofFacts,
  type StudioDocument,
  signsAwaited,
  siteLineOf,
  weatherTold,
} from '@raylinea/domain';
import {
  type DrawingAsk,
  drawingAskOf,
  drawingPagesOf,
  drawingsFramed,
} from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { ApprovalScreen } from './approval-view';
import { yearComingOf } from './design-size-of';
import type { DrawingsScreen, DrawingsShown, SheetsShown, SigningShown } from './drawings-view';
import { type ResultReads, wiringFaultsOf } from './result-notes-of';
import type { DesignSize } from './result-screen-view';
import { useSameData, useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import { useCompanyOnPaper } from './use-company-on-paper';
import type { DesignYearRead } from './use-design-year';
import type { ResultWindow, ResultWindowAt } from './use-result-window';
import { useSignedSheets } from './use-signed-sheets';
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
  readonly approval: Pick<ApprovalScreen, 'signed' | 'named' | 'unread'>;
}

type DrawingsOpen = Extract<ResultWindowAt, { tab: 'drawings' }>;
const drawingsOpenOf = ({ at }: ResultWindow): DrawingsOpen | null =>
  at?.tab === 'drawings' ? at : null;

/** A sign that is being written shows the papers that it covers. */
type Signing = Extract<ResultWindowAt, { page: 'sign' }>;
const signingOf = ({ at }: ResultWindow): Signing | null =>
  at?.tab === 'approval' && at.page === 'sign' ? at : null;

/** The page that prints them. Signs that are not read are not said to be missing: the server knows them. */
function printOf(
  open: DrawingsOpen | null,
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

/** Closes the sheet that stands open, else the page that prints them. */
function stepBack(over: DrawingsOpen | Signing | null, moves: DrawingsScreen['moves']): boolean {
  if (over === null) return false;
  if (over.sheet !== null) moves.closeSheet();
  else if (over.tab === 'drawings' && over.reader !== null) moves.closePrint();
  else return false;
  return true;
}

/**
 * The drawings of the design, made anew as it changes while their window stands open; and while a sign is written,
 * those that it covers.
 */
export function useDrawings(input: DrawingsInput): {
  readonly screen: DrawingsScreen;
  /** One step back inside the window; `false` where the window itself is what closes. */
  readonly back: () => boolean;
} {
  const { window, document, facts, formats, opened, size, structure, wiring, notes } = input;
  const open = drawingsOpenOf(window);
  const signing = signingOf(window);
  const over = open ?? signing;
  const isOpen = over !== null;
  const { company, logoUrl, ...companyRead } = useCompanyOnPaper(isOpen);
  const weather = useSiteWeather(input.designId, isOpen, opened?.site ?? null);
  const said = weather.read.kind === 'ready' ? weather.read.value : null;
  const told = useSameData({
    wind: weatherTold(said, 'code_wind'),
    quake: weatherTold(said, 'quake_zone'),
    heat: weatherTold(said, 'heat'),
    sea: weatherTold(said, 'sea_km'),
  });
  const place = placeOn(signing, weather);
  const yearKwh = yearTold(size);
  const signs = useSignsShown(input.designId, open !== null, input.approval);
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
      steel: structure.kind === 'made' ? structure.value.steel.answer : null,
    });
  }, [isOpen, document, facts, formats, yearKwh, told, opened, structure, wiring, installer]);
  const kind = signing?.kind ?? null;
  const { sheets: kept, sheetsComing } = signs;
  const draw = useMemo((): SheetsShown['draw'] => {
    if (ask === null || sheetsComing) return null;
    const set =
      kind === null
        ? { only: drawingsFor('all'), signed: kept }
        : { only: papersOfSign(kind), signed: [] };
    return (head, words) => drawingsFramed(drawingPagesOf(ask, words, set), head, words);
  }, [ask, kind, kept, sheetsComing]);
  const coming =
    draw === null ||
    isCounting({ structure, wiring }) ||
    place.coming ||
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
    ...{ ...set, notes, print, unread: what, canRetry: unread.canRetry },
    noWiring: wiring.kind === 'none',
  });
  const toSheet = (to: number | null) => {
    if (signing !== null) window.to({ ...signing, sheet: to });
    else if (open !== null) window.to({ tab: 'drawings', sheet: to, reader: null });
  };
  const toList = () => window.to({ tab: 'drawings', sheet: null, reader: null });
  const moves = useStableMoves<DrawingsScreen['moves']>({
    open: toList,
    toSheet,
    closeSheet: () => toSheet(null),
    print: (reader) => window.to({ tab: 'drawings', sheet: null, reader }),
    closePrint: toList,
    readAgain: unread.retry,
  });
  const screen = useSameFields<DrawingsScreen>({
    ...{ shown: open === null ? null : shown, signing: signing === null ? null : signed },
    moves,
  });
  return { screen, back: () => stepBack(over, moves) };
}
