'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { ApiError, DataError, FileRefusedError } from '@raylinea/data';
import type { Translate } from '@raylinea/i18n';
import { useT } from '@raylinea/i18n/react';
import { useCallback } from 'react';

type Say = (t: Translate, facts: ApiError['facts']) => TranslatedText;

const MINUTE_SECONDS = 60;
const SHORTEST_WAIT = 1;

const waitOf: Say = (t, { waitSeconds }) =>
  t('refusal.tooManyTries', {
    minutes: Math.max(SHORTEST_WAIT, Math.ceil(Number(waitSeconds ?? 0) / MINUTE_SECONDS)),
  });

const changedOf: Say = (t, { changedBy }) =>
  changedBy === undefined
    ? t('refusal.changedBySomebody')
    : t('refusal.changed', { who: String(changedBy) });

/** What each refusal of the server says to the person: what is wrong, and what to do now. */
const WORDS: Readonly<Record<string, Say>> = {
  WRONG_LOGIN: (t) => t('refusal.wrongLogin'),
  WRONG_CODE: (t) => t('refusal.wrongCode'),
  WRONG_PASSWORD: (t) => t('refusal.wrongPassword'),
  SAME_PASSWORD: (t) => t('refusal.samePassword'),
  PASSWORD_MISSING: (t) => t('door.passwordMissing'),
  LOGIN_TAKEN: (t) => t('refusal.loginTaken'),
  NO_ADDRESS: (t) => t('refusal.noAddress'),
  RATE_LIMITED: waitOf,
  LINK_OVER: (t) => t('refusal.linkOver'),
  OWNS_COMPANY: (t) => t('refusal.ownsCompany'),
  ALREADY_MEMBER: (t) => t('refusal.alreadyMember'),
  NOT_ACTIVE: (t) => t('refusal.notActive'),
  OWN_SEAT: (t) => t('refusal.ownSeat'),
  OWNER_STAYS: (t) => t('refusal.ownerStays'),
  BEYOND_OWN_RIGHTS: (t) => t('refusal.beyondOwnRights'),
  CANNOT_TAKE: (t) => t('refusal.cannotTake'),
  CANNOT_ACT_AS: (t) => t('refusal.cannotActAs'),
  TOO_LATE: (t) => t('refusal.tooLate'),
  NUMBER_GIVEN: (t) => t('refusal.numberGiven'),
  NAME_TAKEN: (t) => t('refusal.nameTaken'),
  NAME_MISSING: (t) => t('refusal.nameMissing'),
  NAME_DIFFERS: (t) => t('refusal.nameDiffers'),
  MARKET_FIXED: (t) => t('refusal.marketFixed'),
  MARKET_UNKNOWN: (t) => t('door.countryMissing'),
  ROLE_IN_USE: (t) => t('refusal.roleInUse'),
  ROLE_CLOSED: (t) => t('refusal.roleClosed'),
  ROLE_READY: (t) => t('refusal.roleReady'),
  RIGHT_LOCKED: (t) => t('refusal.rightLocked'),
  OWNER_ONLY: (t) => t('refusal.ownerOnly'),
  NEEDS_RIGHT: (t) => t('refusal.needsRight'),
  MAY_NOT_GIVE: (t, { to }) =>
    to === 'some' ? t('refusal.mayNotGiveTo') : t('refusal.mayNotGive'),
  TIME_WITHOUT_DAY: (t) => t('refusal.timeWithoutDay'),
  WHEN_REQUIRED: (t) => t('refusal.whenRequired'),
  SUBJECT_UNKNOWN: (t) => t('refusal.subjectUnknown'),
  FILE_UNUSABLE: (t) => t('refusal.fileUnusable'),
  FILE_TOO_LARGE: (t) => t('refusal.fileTooLarge'),
  PAYLOAD_TOO_LARGE: (t) => t('refusal.fileTooLarge'),
  FILE_TYPE_REFUSED: (t) => t('refusal.fileWrongType'),
  FILE_NOT_UPLOADED: (t) => t('refusal.fileLost'),
  FILE_STORE_AWAY: (t) => t('refusal.filesAway'),
  FILE_STORE_ABSENT: (t) => t('refusal.filesAbsent'),
  TOO_MANY: (t) => t('refusal.full'),
  ACCOUNT_ON_INVOICES: (t) => t('refusal.accountOnInvoices'),
  NUMBERS_DIFFER: (t) => t('refusal.numbersDiffer'),
  NO_CONTACT: (t) => t('refusal.noContact'),
  PHONE_UNKNOWN: (t) => t('refusal.phoneUnknown'),
  ADDRESS_UNKNOWN_PART: (t) => t('refusal.unread'),
  CHOICE_UNKNOWN: (t) => t('refusal.choiceUnknown'),
  STAGE_UNKNOWN: (t) => t('refusal.stageUnknown'),
  NEEDS_REASON: (t) => t('refusal.needsReason'),
  OWN_FIELD_WRONG: (t) => t('refusal.ownFieldWrong'),
  RESULT_UNKNOWN: (t) => t('refusal.choiceUnknown'),
  IS_DOUBLE: (t) => t('refusal.isDouble'),
  SAME_LEAD: (t) => t('refusal.sameLead'),
  NO_CONTACT_LEFT: (t) => t('refusal.noContactLeft'),
  LAST_ONE: (t) => t('refusal.lastOne'),
  NEEDS_WORDS: (t) => t('refusal.needsWords'),
  PAPER_UNKNOWN: (t) => t('refusal.choiceUnknown'),
  PAPER_EMPTY: (t) => t('refusal.paperEmpty'),
  MENTION_BLIND: (t, { name = '' }) => t('refusal.mentionBlind', { name: String(name) }),
  NEEDS_OPTIONS: (t) => t('refusal.needsOptions'),
  HAS_LEADS: (t) => t('refusal.hasLeads'),
  IS_BUILT_IN: (t) => t('refusal.isBuiltIn'),
  IS_REST: (t) => t('refusal.isRest'),
  HOURS_WRONG: (t) => t('refusal.hoursWrong'),
  NEEDS_NAME: (t) => t('refusal.needsName'),
  IMPORT_BUSY: (t) => t('refusal.importBusy'),
  IMPORT_OVER: (t) => t('refusal.importOver'),
  KEPT_TOO_LONG: (t, { most }) => t('refusal.keptTooLong', { months: Number(most ?? 0) }),
  CONFLICT: changedOf,
  SEAT_MOVED: (t) => t('refusal.seatMoved'),
  NOT_FOUND: (t) => t('refusal.gone'),
  FORBIDDEN: (t, { right, name = '' }) => {
    if (right === 'looking') return t('refusal.onlyLooking');
    return right === 'actingEnded'
      ? t('refusal.actingEnded', { name: String(name) })
      : t('refusal.notAllowed');
  },
  UNAUTHENTICATED: (t) => t('refusal.signedOut'),
  VALIDATION_FAILED: (t) => t('refusal.unread'),
};

function wordsOf(t: Translate, error: unknown): TranslatedText {
  if (error instanceof FileRefusedError) {
    return error.refusal === 'tooLarge' ? t('refusal.fileTooLarge') : t('refusal.fileWrongType');
  }
  if (error instanceof ApiError) {
    return WORDS[error.code]?.(t, error.facts) ?? t('refusal.broken');
  }
  if (error instanceof DataError && error.failure === 'no_connection')
    return t('refusal.noNetwork');
  if (error instanceof DataError && error.failure === 'no_answer') return t('refusal.tooSlow');
  return t('refusal.broken');
}

/** The words for whatever an act ended with. A code that this app does not know yet gets a true one. */
export function useRefusal(): (error: unknown) => TranslatedText {
  const t = useT();
  return useCallback((error: unknown) => wordsOf(t, error), [t]);
}

export const isCode = (error: unknown, code: string) =>
  error instanceof ApiError && error.code === code;
