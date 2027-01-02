import type { Region } from '../address/pack';
import { checkOfficialNumber } from './number-check';
import type { RegistrationKind } from './pack';

/** A licence or an entry of a company, as it is stored. */
export interface Registration {
  readonly type: string;
  readonly number: string;
  /** The code of the region that gave it. */
  readonly region: string | null;
  readonly issuer: string | null;
  /** The last day it is good for, as `YYYY-MM-DD`. */
  readonly validUntil: string | null;
}

export type RegistrationProblem = {
  readonly field: keyof Registration;
  readonly reason: 'unknownType' | 'missing' | 'malformed' | 'wrongCheck' | 'unknownRegion';
};

/** What is stored of it, and what is wrong. What its kind does not have is left out. */
export function checkRegistration(
  kinds: readonly RegistrationKind[],
  regions: readonly Region[],
  typed: Registration,
): { readonly value: Registration; readonly problems: readonly RegistrationProblem[] } {
  const kind = kinds.find(({ type }) => type === typed.type);
  if (kind === undefined) {
    return { value: typed, problems: [{ field: 'type', reason: 'unknownType' }] };
  }
  const problems: RegistrationProblem[] = [];
  const number = typed.number.trim() === '' ? null : checkOfficialNumber(kind, typed.number);
  if (number === null) problems.push({ field: 'number', reason: 'missing' });
  else if (!number.ok) problems.push({ field: 'number', reason: number.reason });
  const region = kind.isByRegion ? typed.region || null : null;
  if (kind.isByRegion && region === null) problems.push({ field: 'region', reason: 'missing' });
  if (region !== null && !regions.some(({ code }) => code === region)) {
    problems.push({ field: 'region', reason: 'unknownRegion' });
  }
  const value = {
    type: kind.type,
    number: number?.ok === true ? number.value : typed.number.trim(),
    region,
    issuer: kind.issuer === null ? null : typed.issuer?.trim() || null,
    validUntil: kind.ends ? typed.validUntil || null : null,
  };
  return { value, problems };
}

/** Whether its last day is behind us. */
export function isRegistrationOver(
  { validUntil }: Pick<Registration, 'validUntil'>,
  today: string,
): boolean {
  return validUntil !== null && validUntil < today;
}

/** So long before its last day the company hears of it: the offices take weeks. */
export const REGISTRATION_NOTICE_DAYS = 60;
