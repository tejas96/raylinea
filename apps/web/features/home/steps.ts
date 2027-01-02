import type { TranslatedText } from '@raylinea/contracts';
import type { HomeStep } from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';
import type { OverPage } from '../shared';

export type StepPlace = { readonly page: string } | { readonly over: OverPage };

interface StepFace {
  /** Its name on the line. */
  readonly label: (t: Translate<'home' | 'me'>) => TranslatedText;
  /** What to do, and what it is good for. */
  readonly sentence: (t: Translate<'home' | 'me'>) => TranslatedText;
  readonly act: (t: Translate<'home' | 'me'>) => TranslatedText;
  /** Where it is done: on a page, or in what opens over this one. */
  readonly at: StepPlace;
}

/**
 * **The first days, a step to a part of the product.** A later part adds its name to `HOME_STEPS`, its
 * check to the api's `HomeSteps`, and its words here.
 */
export const stepFaces: Readonly<Record<HomeStep, StepFace>> = {
  'company.address': {
    label: (t) => t('home.step.address'),
    sentence: (t) => t('home.step.addressDo'),
    act: (t) => t('home.step.addressAct'),
    at: { over: 'address' },
  },
  'company.look': {
    label: (t) => t('home.step.look'),
    sentence: (t) => t('home.step.lookDo'),
    act: (t) => t('home.step.lookAct'),
    at: { page: '/settings/look' },
  },
  'lead.first': {
    label: (t) => t('home.step.lead'),
    sentence: (t) => t('home.step.leadDo'),
    act: (t) => t('home.step.leadAct'),
    at: { over: 'lead' },
  },
  'team.invite': {
    label: (t) => t('home.step.team'),
    sentence: (t) => t('home.step.teamDo'),
    act: (t) => t('home.step.teamAct'),
    at: { over: 'invite' },
  },
  'task.first': {
    label: (t) => t('home.step.task'),
    sentence: (t) => t('home.step.taskDo'),
    act: (t) => t('home.step.taskAct'),
    at: { over: 'tasks' },
  },
  'account.recovery': {
    label: (t) => t('home.step.recovery'),
    sentence: (t) => t('home.step.recoveryDo'),
    act: (t) => t('me.recoveryMake'),
    at: { over: 'recovery' },
  },
};
