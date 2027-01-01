import type { ApprovalShown, SignAbout, SignLineSaid, ThingPicked } from '@raylinea/data/react';
import { type FaultTone, type MeasurementSystem, SIGN_TICK_TEXT_MAX } from '@raylinea/domain';
import type { StudioCanvasWords, WiringFigures } from '@raylinea/i18n';
import type { MarketFormat } from '@raylinea/ui';
import {
  type EngineerSaid,
  engineerFaultSaid,
  engineerNoteSaid,
  engineerStartsSaid,
} from './components/steel-engineer-said';

/** What the words of a line to check are made with. */
export interface SaidWith {
  readonly words: StudioCanvasWords;
  readonly format: MarketFormat;
  readonly units: MeasurementSystem;
  readonly say: WiringFigures;
  /** A bay past this takes a sag rod, m. */
  readonly sagRodM: number;
}

export interface LineToCheck {
  /** How bad it is; `null` for a line that only asks to be checked. */
  readonly tone: FaultTone | null;
  readonly title: string;
  /** What it means and where it is from; empty where the title says it all. */
  readonly line: string;
}

const underOf = ({ more, from }: EngineerSaid): string =>
  more === null ? from : `${more} · ${from}`;

/** A line to check before a sign, in the words that its own step says it with. */
export function signLineSaid(
  said: SignLineSaid,
  { words, format, units, say, sagRodM }: SaidWith,
): LineToCheck {
  switch (said.of) {
    case 'fault': {
      const told = engineerFaultSaid(said.fault, sagRodM, words, format, units);
      return { tone: 'amber', title: told.fact, line: underOf(told) };
    }
    case 'note': {
      const told = engineerNoteSaid(said.note, words, format, units);
      return { tone: null, title: told.fact, line: underOf(told) };
    }
    case 'starts': {
      const told = engineerStartsSaid(said.starts, said.torqueNm, words);
      return { tone: null, title: told.fact, line: underOf(told) };
    }
    case 'wiring_fault': {
      const { title, line } = words.wiring.fault.said(said.row, said.count, say);
      return { tone: said.row.tone, title, line: line ?? '' };
    }
    case 'check': {
      const { title, line } = words.wiring.checks.said(said.check, say);
      return { tone: said.tone, title, line: line ?? '' };
    }
    case 'unread':
      return { tone: null, ...words.approval.unreadLine(said.what) };
  }
}

/** The line as the sign keeps it. */
export const tickOf = ({ title, line }: LineToCheck) => ({
  title: title.slice(0, SIGN_TICK_TEXT_MAX),
  line: line.slice(0, SIGN_TICK_TEXT_MAX),
});

/** What a person typed; `null` for nothing. */
export const orNull = (typed: string): string | null => (typed.trim() === '' ? null : typed.trim());

/** What a person wrote of themself on a sign of the design before. */
export const wroteBefore = (
  signs: NonNullable<ApprovalShown['known']>['signs'],
  me: ApprovalShown['me'],
) =>
  Object.values(signs)
    .flatMap(({ line }) => (line?.by.userId === me.userId ? [line.signer] : []))
    .find((signer) => signer !== null && !signer.outside);

const isPicked = (what: SignAbout['what']): what is ThingPicked => 'id' in what;

/** The name of what a note is about: as it was sent, a thing picked on the house, or the line it came from. */
export function aboutSaid(what: string | SignAbout['what'], facts: SaidWith): string {
  if (typeof what === 'string') return what;
  if (!isPicked(what)) return signLineSaid(what, facts).title;
  const { words, say } = facts;
  const { what: thing } = words.wiring.place;
  switch (what.of) {
    case 'row':
      return words.steel.rows.row.title(what.nth);
    case 'inverter':
      return thing.box(what.nth);
    case 'string':
      return words.wiring.string.name(what.nth);
    case 'battery':
      return thing.battery;
    case 'meter':
      return thing.meter;
    case 'board':
      return thing.board(what.called, say);
    case 'object':
      return words.objectKind(what.kind);
    case 'roof':
      return words.lidarRoofName(what.name);
  }
}
