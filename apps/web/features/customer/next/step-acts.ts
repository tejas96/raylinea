import type { Lead } from '@raylinea/contracts';
import type { NextStepName } from '@raylinea/domain';
import type { NextAct } from '@raylinea/ui';
import type { CustomerPageState } from '../page-state';
import type { useReach } from '../use-reach';
import type { useT } from '../words';

/** What an act of a step can reach. A later part puts its own hooks in here and uses them below. */
export interface StepHands {
  readonly t: ReturnType<typeof useT>;
  readonly lead: Lead;
  readonly page: CustomerPageState;
  readonly reach: ReturnType<typeof useReach>;
  /** Gives the lead to the reader. */
  readonly takeIt: () => void;
  /** Opens a lost one again. */
  readonly revive: () => void;
  readonly isOut: boolean;
}

interface StepButtons {
  /** The one button. */
  readonly act?: NextAct;
  /** The quiet one beside it. */
  readonly other?: NextAct;
}

/** To reach them: by phone where there is a number, else by the first written way. */
function reachThem({ t, reach, page }: StepHands, again = false): NextAct {
  const [written] = reach.written;
  if (reach.canCall) {
    return {
      label: again ? t('customer.callAgain') : t('customer.callNow'),
      onPress: () => reach.call(),
    };
  }
  if (written !== undefined) {
    return { label: t('customer.writeNow'), onPress: () => reach.write(written) };
  }
  return { label: t('customer.addPhone'), onPress: () => page.setFact('phone') };
}

const anotherDay = ({ t, page }: StepHands, panel: 'followUp' | 'visit'): NextAct => ({
  label: t('customer.anotherDay'),
  onPress: () => page.open(panel),
});

/** Opens a fact where it stands, on the part of the page that has it. */
function openFact(page: CustomerPageState, key: string) {
  page.setPart('overview');
  page.setFact(key);
}

/**
 * **What the one button under the line does, for each next step.** A later part adds its step to
 * `NEXT_STEPS`, its sentence to `useNextWords`, and here its act: the quote opens the quote.
 */
export const stepActs: Readonly<Record<NextStepName, (hands: StepHands) => StepButtons>> = {
  owner: ({ t, lead, page, takeIt, isOut }) => ({
    act: lead.mayTake ? { label: t('customer.takeIt'), onPress: takeIt, isOut } : undefined,
    other: lead.mayGive
      ? { label: t('customer.give'), onPress: () => page.open('give') }
      : undefined,
  }),
  silent: ({ t, page }) => ({
    other: { label: t('customer.toLost'), onPress: () => page.open('lost') },
  }),
  followUp: (hands) => ({ act: reachThem(hands), other: anotherDay(hands, 'followUp') }),
  visitNow: (hands) => ({
    act: { label: hands.t('customer.visitIsOver'), onPress: () => hands.page.open('visitOver') },
    other: anotherDay(hands, 'visit'),
  }),
  firstTalk: (hands) => ({ act: reachThem(hands), other: anotherDay(hands, 'followUp') }),
  tryAgain: (hands) => ({ act: reachThem(hands, true), other: anotherDay(hands, 'followUp') }),
  use: ({ t, page }) => ({
    act: { label: t('customer.fillUse'), onPress: () => openFact(page, 'use') },
    other: {
      label: t('customer.askBill'),
      onPress: () => page.open('askPapers', 'electricityBill'),
    },
  }),
  address: ({ t, page }) => ({
    act: { label: t('customer.fillAddress'), onPress: () => page.open('house') },
  }),
  planVisit: ({ t, page }) => ({
    act: { label: t('customer.planVisit'), onPress: () => page.open('visit') },
  }),
  visitAhead: (hands) => ({ other: anotherDay(hands, 'visit') }),
  wait: (hands) => ({ other: anotherDay(hands, 'followUp') }),
  date: ({ t, page }) => ({
    act: { label: t('customer.setDate'), onPress: () => page.open('followUp') },
  }),
  won: () => ({}),
  lost: ({ t, lead, revive, isOut }) =>
    lead.isDeleted ? {} : { other: { label: t('customer.revive'), onPress: revive, isOut } },
};
