import type { OwnerDashboard, TranslatedText } from '@raylinea/contracts';
import { firstNameOf, type LostReason, type NeedsYouKind } from '@raylinea/domain';
import type { MarketFormat } from '../../utils/format';
import type { ShellGlyphName } from '../AppShell/ShellGlyph.icons';
import type { HueTileProps } from '../HueTile/HueTile.types';
import type { NeedOpen, OwnerDashboardProps, OwnerDashboardWords } from './OwnerDashboard.types';

/** What each part of the dashboard takes: the props and the read's value. */
export type DashboardPartProps = OwnerDashboardProps & { readonly view: OwnerDashboard };

/** The cash card's four figures, as both halves print them. */
export interface CashFigures {
  readonly collected: string;
  readonly lastMonth: string;
  readonly toCollect: string;
  readonly late: string;
}

/**
 * Money received and owed is never rounded (§9): a zero fraction is left unsaid and paise are
 * printed when a figure has them. The figures read together share one form — this month beside
 * last month, to collect beside late — so a pair never reads one whole and one in paise.
 */
export function cashFiguresOf(
  cash: OwnerDashboard['cash'],
  format: Pick<MarketFormat, 'moneyPlain'>,
): CashFigures {
  const months = [cash.collectedThisMonth, cash.collectedLastMonth];
  const owed = [cash.toCollect, cash.late.amount];
  return {
    collected: format.moneyPlain(cash.collectedThisMonth, months),
    lastMonth: format.moneyPlain(cash.collectedLastMonth, months),
    toCollect: format.moneyPlain(cash.toCollect, owed),
    late: format.moneyPlain(cash.late.amount, owed),
  };
}

/** One attention item as both halves draw it: its mark, headline, line and the act it opens. */
export interface NeedItem {
  readonly kind: NeedsYouKind;
  readonly glyph: ShellGlyphName;
  readonly hue: HueTileProps['hue'];
  readonly title: TranslatedText;
  readonly line: TranslatedText;
  readonly act: TranslatedText;
  readonly open: NeedOpen;
  /** Why the act offers who it offers — the one-tap assign's suggestion. */
  readonly reason?: TranslatedText;
  /** A second way, beside the act: pick someone else. */
  readonly other?: { readonly act: TranslatedText; readonly open: NeedOpen };
}

/** Each kind's mark: glyph and tint together, never the tint alone. */
const NEED_MARK: Record<NeedsYouKind, Pick<NeedItem, 'glyph' | 'hue'>> = {
  unassigned: { glyph: 'user-plus', hue: 'warning' },
  payments_late: { glyph: 'rupee', hue: 'danger' },
  blocked_on_us: { glyph: 'blocked', hue: 'ocean' },
  waiting_longest: { glyph: 'clock', hue: 'plum' },
  proposals_unopened: { glyph: 'eye-off', hue: 'ocean' },
  my_overdue_tasks: { glyph: 'flag', hue: 'danger' },
};

type Needs = OwnerDashboard['needsYou'];

function countOf(kind: NeedsYouKind, needs: Needs): number {
  switch (kind) {
    case 'unassigned':
      return needs.unassigned.count;
    case 'payments_late':
      return needs.paymentsLate.count;
    case 'blocked_on_us':
      return needs.blockedOnUs.count;
    case 'waiting_longest':
      return needs.waitingLongest.length;
    case 'proposals_unopened':
      /* Absent on an api built before proposals: nothing to count. */
      return needs.proposalsUnopened?.count ?? 0;
    case 'my_overdue_tasks':
      return needs.myOverdueTasks;
  }
}

/**
 * The item's detail line and what its act opens — `null` when the read names nothing to open (a
 * blocked count with no oldest project, a waiting list that came back empty): such an item is left
 * out rather than offering an act that leads nowhere.
 */
function detailOf(
  kind: NeedsYouKind,
  needs: Needs,
  words: OwnerDashboardWords,
  money: (amount: string) => string,
): (Pick<NeedItem, 'line' | 'open'> & Partial<Pick<NeedItem, 'act' | 'reason' | 'other'>>) | null {
  switch (kind) {
    case 'unassigned':
      return unassignedDetailOf(needs.unassigned, words);
    case 'payments_late': {
      const late = needs.paymentsLate;
      if (late.oldestProjectId === null) return null;
      return {
        line: words.lateLine(money(late.amount), late.oldestDays ?? 0),
        open: { kind, projectId: late.oldestProjectId },
      };
    }
    case 'blocked_on_us': {
      const oldest = needs.blockedOnUs.oldest;
      if (oldest === null) return null;
      return {
        line: words.blockedLine(oldest.name ?? '', oldest.days),
        open: { kind, projectId: oldest.projectId },
      };
    }
    case 'waiting_longest': {
      const [first] = needs.waitingLongest;
      if (first === undefined) return null;
      return {
        line: words.waitingLine(first.name, first.stage, first.days),
        open: { kind, leadId: first.leadId },
      };
    }
    case 'proposals_unopened': {
      const oldest = needs.proposalsUnopened?.oldest ?? null;
      if (oldest === null) return null;
      return {
        line: words.unopenedLine(oldest.name, oldest.days),
        open: { kind, proposalId: oldest.proposalId },
      };
    }
    case 'my_overdue_tasks':
      return { line: words.myTasksLine, open: { kind } };
  }
}

/**
 * Leads waiting for an owner: with someone to suggest, the act gives them all to that member in one
 * tap and says why, and *Pick someone* opens the queue instead (plan gap 17); with no one, the act
 * opens the queue.
 */
function unassignedDetailOf(
  waiting: Needs['unassigned'],
  words: OwnerDashboardWords,
): Pick<NeedItem, 'line' | 'open'> & Partial<Pick<NeedItem, 'act' | 'reason' | 'other'>> {
  const line = words.unassignedLine(waiting.oldestHours ?? 0);
  const { suggested } = waiting;
  if (suggested === null || waiting.leadIds.length === 0)
    return { line, open: { kind: 'unassigned' } };
  return {
    line,
    // The act names the first name, so it fits its pill; the reason under it names them in full.
    act: words.assignTo(firstNameOf(suggested.name)),
    open: { kind: 'assign_waiting' },
    reason: words.fewestOpen(suggested.name, suggested.openLeads),
    other: { act: words.pickSomeone, open: { kind: 'unassigned' } },
  };
}

/** The attention items in the order the caller decided (`needsYouKindsOf`), each ready to draw. */
export function needItemsOf(
  needs: Needs,
  kinds: readonly NeedsYouKind[],
  words: OwnerDashboardWords,
  format: Pick<MarketFormat, 'moneyPlain'>,
): readonly NeedItem[] {
  /* Money owed is never rounded: the late sum keeps its paise, as Money due prints them (§9). */
  const money = (amount: string) => format.moneyPlain(amount);
  return kinds.flatMap((kind) => {
    const detail = detailOf(kind, needs, words, money);
    if (detail === null) return [];
    return [
      {
        kind,
        ...NEED_MARK[kind],
        title: words.needTitle(kind, countOf(kind, needs)),
        act: words.needAct(kind),
        ...detail,
      },
    ];
  });
}

/** The item after `at`, round to the first after the last. */
export function nextNeedAt(at: number, count: number): number {
  return count === 0 ? 0 : (at + 1) % count;
}

/**
 * Won so far against the target as a display ratio for the bar and its words, 0 to 1 — never a
 * money figure. `null` when no target is set or it is zero.
 */
export function targetShareOf(view: OwnerDashboard): number | null {
  if (view.target === null) return null;
  const target = Number(view.target.amount);
  if (!(target > 0)) return null;
  return Math.min(1, Math.max(0, Number(view.won.thisMonth.amount) / target));
}

/** A share, 0 to 1, as the reader's percent — `74%`. */
export function percentOf(share: number, words: OwnerDashboardWords, format: MarketFormat): string {
  return words.percent(format.number(share * 100, { maximumFractionDigits: 0 }));
}

/** Basis points in one whole: 10 000 bp is 100%. */
const BASIS_POINTS_WHOLE = 10_000;

/** A rate in basis points as the reader's percent — the win rate, on screen and in the export. */
export function percentOfBasisPoints(
  basisPoints: number,
  words: OwnerDashboardWords,
  format: MarketFormat,
): string {
  return percentOf(basisPoints / BASIS_POINTS_WHOLE, words, format);
}

/** One bar of a card's chart: its words, its count, and its length against the longest. */
export interface DashBar {
  readonly key: string;
  readonly label: TranslatedText;
  readonly count: number;
  readonly share: number;
  readonly tone: 'accent' | 'danger' | 'neutral' | 'success';
  /** How deep the fill reads, 0 to 1: a stage further down the funnel reads deeper. */
  readonly depth: number;
  /** A figure under the words — a stage's value, where proposals price it. */
  // biome-ignore lint/plugin/copy-prop-type: a figure, printed by the market format
  readonly note?: string;
}

function shareAgainst(count: number, longest: number): number {
  return longest === 0 ? 0 : count / longest;
}

/**
 * The pipeline's bars, stage by stage in the funnel's order, each reading deeper than the stage
 * before; how many leads are open; and the funnel's end, this month's won deals, on a bar of its own.
 */
export function pipelineBarsOf(
  view: Pick<OwnerDashboard, 'pipeline' | 'won'>,
  words: Pick<OwnerDashboardWords, 'stage' | 'wonSoFar'>,
  /** Prints a stage's value; absent, the bars carry counts alone. */
  valueText?: (amount: string) => string,
): { readonly bars: readonly DashBar[]; readonly open: number; readonly won: DashBar } {
  const { pipeline } = view;
  const wonCount = view.won.thisMonth.count;
  const longest = Math.max(0, wonCount, ...pipeline.map((row) => row.count));
  const lastStep = Math.max(1, pipeline.length - 1);
  return {
    open: pipeline.reduce((sum, row) => sum + row.count, 0),
    bars: pipeline.map((row, index) => ({
      key: row.stage,
      label: words.stage(row.stage),
      count: row.count,
      share: shareAgainst(row.count, longest),
      tone: 'accent',
      depth: index / lastStep,
      ...(valueText !== undefined && row.value !== undefined && row.value !== null
        ? { note: valueText(row.value) }
        : {}),
    })),
    won: {
      key: 'won',
      label: words.wonSoFar,
      count: wonCount,
      share: shareAgainst(wonCount, longest),
      tone: 'success',
      depth: 1,
    },
  };
}

/** Why deals were lost, the commonest first: the commonest bars (all of them on a tie) the danger tone, the rest neutral. */
export function lostBarsOf(
  reasons: OwnerDashboard['winLoss']['lostReasons'],
  reasonWord: (reason: LostReason) => TranslatedText,
): readonly DashBar[] {
  const sorted = [...reasons].filter((row) => row.count > 0).sort((a, b) => b.count - a.count);
  const longest = sorted[0]?.count ?? 0;
  return sorted.map((row) => ({
    key: row.reason,
    label: reasonWord(row.reason),
    count: row.count,
    share: shareAgainst(row.count, longest),
    tone: row.count === longest ? 'danger' : 'neutral',
    depth: 1,
  }));
}
