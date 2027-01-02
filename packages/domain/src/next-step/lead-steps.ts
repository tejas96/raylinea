import type { LeadFacts, LookedAt } from './facts';
import { daysBetween, type StepRule, stepOf, urgencyOf } from './step';

/** So long a customer may take to send the bill before the work asks again. */
const BILL_DAYS = 3;
/** A lead that nobody tried to reach is late from the second day on. */
const FIRST_DAYS = 1;

const silentDays = ({ lastTalkOn, arrivedOn }: LeadFacts, { today }: LookedAt) =>
  daysBetween(lastTalkOn ?? arrivedOn, today);

export const closedStep: StepRule = ({ lead }) => {
  if (lead.outcome === 'open') return null;
  return stepOf(lead.outcome, 'done', { dueOn: lead.closedOn });
};

export const ownerStep: StepRule = ({ lead }, { today }) =>
  lead.hasOwner ? null : stepOf('owner', 'now', { days: daysBetween(lead.arrivedOn, today) });

/** They want no word from the company. A visit that they agreed to still takes place. */
export const silentStep: StepRule = ({ lead: { wantsSilence, visit } }) => {
  const isExpected = visit !== null && !visit.isDone;
  return wantsSilence && !isExpected ? stepOf('silent', 'later') : null;
};

/** What somebody promised for today comes before all that is missing. */
export const dueTalkStep: StepRule = ({ lead }, at) => {
  if (lead.followUp === null) return null;
  const { dueOn, dueTime } = lead.followUp;
  const urgency = urgencyOf(lead.followUp, at);
  if (urgency === 'later') return null;
  return stepOf('followUp', urgency, {
    dueOn,
    dueTime,
    days: daysBetween(dueOn ?? at.today, at.today),
  });
};

export const visitNowStep: StepRule = ({ lead: { visit } }, at) => {
  if (visit === null || visit.isDone) return null;
  const urgency = urgencyOf(visit, at);
  if (urgency === 'later') return null;
  return stepOf('visitNow', urgency, { dueOn: visit.dueOn, dueTime: visit.dueTime });
};

export const firstTalkStep: StepRule = ({ lead }, at) => {
  const isSpokenTo = lead.triedOn !== null || lead.followUp !== null || lead.visit !== null;
  if (isSpokenTo) return null;
  const days = daysBetween(lead.arrivedOn, at.today);
  return stepOf('firstTalk', days > FIRST_DAYS ? 'late' : 'now', { days });
};

/** Nobody answered, and no day is set on which to try again. */
export const tryAgainStep: StepRule = ({ lead }, at) => {
  if (lead.triesInRow === 0 || lead.followUp !== null) return null;
  return stepOf('tryAgain', 'now', { times: lead.triesInRow, days: silentDays(lead, at) });
};

export const useStep: StepRule = ({ lead }, { today }) => {
  if (lead.hasUse) return null;
  const waits = lead.billAskedOn === null ? null : daysBetween(lead.billAskedOn, today);
  if (waits !== null && waits < BILL_DAYS) return null;
  return stepOf('use', 'now', { days: waits });
};

export const addressStep: StepRule = ({ lead }) =>
  lead.hasAddress ? null : stepOf('address', 'now');

export const visitStep: StepRule = ({ lead: { visit } }) => {
  if (visit === null) return stepOf('planVisit', 'now');
  if (visit.isDone) return null;
  return stepOf('visitAhead', 'later', { dueOn: visit.dueOn, dueTime: visit.dueTime });
};

/** Nothing is missing: the next word has a day, or it needs one. */
export const nextTalkStep: StepRule = ({ lead }, at) => {
  const { followUp } = lead;
  if (followUp === null) return stepOf('date', 'now', { days: silentDays(lead, at) });
  return stepOf('wait', 'later', { dueOn: followUp.dueOn, dueTime: followUp.dueTime });
};
