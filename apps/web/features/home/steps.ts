import type { TranslatedText } from '@raylinea/contracts';
import type { HomeStep } from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';

interface StepFace {
  /** Its name on the line. */
  readonly label: (t: Translate) => TranslatedText;
  /** What to do, and what it is good for. */
  readonly sentence: (t: Translate) => TranslatedText;
  readonly act: (t: Translate) => TranslatedText;
  /** Where it is done: a page, or what opens over this one (`useStepAct`). */
  readonly at: string;
}

export const CORNER = 'corner';
export const INVITE = 'invite';

/**
 * **The first days, a step to a part of the product.** A later part adds its name to `HOME_STEPS`, its
 * check to the api's `HomeSteps`, and its words here.
 */
export const stepFaces: Readonly<Record<HomeStep, StepFace>> = {
  'company.address': {
    label: (t) => t('home.step.address'),
    sentence: (t) => t('home.step.addressDo'),
    act: (t) => t('home.step.addressAct'),
    at: '/settings/company',
  },
  'company.look': {
    label: (t) => t('home.step.look'),
    sentence: (t) => t('home.step.lookDo'),
    act: (t) => t('home.step.lookAct'),
    at: '/settings/look',
  },
  'team.invite': {
    label: (t) => t('home.step.team'),
    sentence: (t) => t('home.step.teamDo'),
    act: (t) => t('home.step.teamAct'),
    at: INVITE,
  },
  'task.first': {
    label: (t) => t('home.step.task'),
    sentence: (t) => t('home.step.taskDo'),
    act: (t) => t('home.step.taskAct'),
    at: CORNER,
  },
};
