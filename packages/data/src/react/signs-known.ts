import type { DesignSigns, PaperSign } from '@raylinea/contracts';
import {
  DESIGN_SIGN_KINDS,
  type DesignSignKind,
  hasToSign,
  isPartOfSite,
  SIGN_OFF_STATES,
  type StudioDocument,
} from '@raylinea/domain';
import type { ApprovalScreen, SignShown, SignState, SignsKnown, SignsSaid } from './approval-view';

/** What the server's answer about the two signs says of the design on the screen. */

/** A state this app does not know counts as no sign: an app never says a sign stands that it cannot read. */
function stateOf(
  { state, line }: DesignSigns['signs'][DesignSignKind],
  ask: DesignSigns['ask'],
): SignState {
  const known = SIGN_OFF_STATES.find((each) => each === state) ?? 'awaiting';
  const again = known === 'returned' && ask !== null && line !== null && ask.at > line.at;
  return again ? 'answered' : known;
}

export function signsKnownOf(
  { signs, ask, signers, fixers }: DesignSigns,
  document: StudioDocument,
): SignsKnown {
  const one = (kind: DesignSignKind): SignShown => {
    const { line, changes } = signs[kind];
    return {
      kind,
      state: stateOf(signs[kind], ask),
      line,
      changes,
      comesBack: !changes.some(({ part }) => isPartOfSite(part)),
      empty: !hasToSign(kind, document),
    };
  };
  const both = { steel: one('steel'), electric: one('electric') };
  const own = ofDesign({ signs: both });
  return {
    ...{ signs: both, ask, signers, fixers },
    allGiven: own.length > 0 && own.every(({ state }) => state === 'approved'),
  };
}

/** The signs that the design has something for. */
const ofDesign = ({ signs }: Pick<SignsKnown, 'signs'>): readonly SignShown[] =>
  DESIGN_SIGN_KINDS.map((kind) => signs[kind]).filter(({ empty }) => !empty);

/** Whether a paper of the design names somebody who signed, also for an older version. */
const namesSigner = ({ signs }: SignsKnown): boolean =>
  Object.values(signs).some(({ state }) => state === 'approved' || state === 'outdated');

/** Who signed the design as it stands. */
function signerOf({ state, line }: SignShown): PaperSign | null {
  if (state !== 'approved' || !line?.signer) return null;
  const { name, qualification, licence, day } = line.signer;
  const { version, papers } = line;
  return { ...{ name, qualification, licence, day }, version, counts: true, papers };
}

const namedBy = ({ state, line }: SignShown): string | null =>
  state === 'approved' && line?.papers !== undefined ? line.id : null;

/** What the papers and the drawings say of the signs; `sure`: they are known for the design as it stands now. */
export const signedNowOf = (
  known: SignsKnown | null,
  sure: boolean,
): Pick<ApprovalScreen, 'names' | 'signed' | 'named'> =>
  known === null || !sure
    ? { names: null, signed: null, named: null }
    : {
        names: namesSigner(known),
        signed: {
          steel: signerOf(known.signs.steel),
          electric: signerOf(known.signs.electric),
        },
        named: { steel: namedBy(known.signs.steel), electric: namedBy(known.signs.electric) },
      };

/** A person still has to sign it. */
export const wantsSign = ({ state, empty }: SignShown): boolean =>
  !empty && state !== 'approved' && state !== 'returned';

/** The sign that the window opens at: the first that wants something, else the first there is. */
export function firstSignOf(known: SignsKnown | null): DesignSignKind {
  const own = known === null ? [] : ofDesign(known);
  const waits = own.find(({ state }) => state !== 'approved') ?? own[0];
  return waits?.kind ?? 'steel';
}

/** A change that touches both signs counts once. */
function changesIn(signs: readonly SignShown[]): number {
  const most = new Map<string, number>();
  for (const { part, how, count } of signs.flatMap(({ changes }) => changes)) {
    const key = `${part}|${how}`;
    most.set(key, Math.max(most.get(key) ?? 0, count));
  }
  return [...most.values()].reduce((sum, count) => sum + count, 0);
}

const versionsOf = (signs: readonly SignShown[]): readonly number[] =>
  signs.flatMap(({ line }) => (line === null ? [] : [line.version]));

/** The one line of the signs: sent back first, then a design that changed since, then what is not signed. */
export function signsSaidOf(
  known: SignsKnown,
  /** So many things to check in the signs still to give; `null` for a person who may not sign. */
  leftOf: (kind: DesignSignKind) => number | null,
): SignsSaid | null {
  const own = ofDesign(known);
  if (own.length === 0) return null;
  const [back] = own
    .flatMap(({ kind, state, line }) =>
      state === 'returned' && line !== null ? [{ sign: kind, line }] : [],
    )
    .sort((one, other) => (one.line.at < other.line.at ? 1 : -1));
  if (back !== undefined) return { kind: 'returned', ...back };
  const old = own.filter(({ state }) => state === 'outdated');
  const [first] = old;
  if (first !== undefined) {
    return {
      ...{ kind: 'outdated', changes: changesIn(old), version: Math.min(...versionsOf(old)) },
      sign: old.length === own.length ? null : first.kind,
    };
  }
  const signed = own.filter(({ state }) => state === 'approved');
  if (known.allGiven) {
    const versions = new Set(versionsOf(signed));
    const [version = null] = versions;
    return {
      ...{ kind: 'signed', signs: signed.map(({ kind }) => kind) },
      version: versions.size === 1 ? version : null,
    };
  }
  const lefts = own.filter(wantsSign).map(({ kind }) => leftOf(kind));
  return {
    ...{ kind: 'unsigned', signed: signed[0]?.kind ?? null },
    left: lefts.reduce<number | null>(
      (sum, left) => (left === null ? sum : (sum ?? 0) + left),
      null,
    ),
  };
}
