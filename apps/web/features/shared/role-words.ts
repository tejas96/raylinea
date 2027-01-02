'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { type Right, ROLE_PRESETS } from '@raylinea/domain';
import { areaWords } from '@raylinea/i18n/react';

const { useReader } = areaWords('roles');

/** What a ready role is for, in one sentence. */
export function useRoleAbout(): (preset: string) => TranslatedText | undefined {
  const { t } = useReader();
  return (preset) => {
    const ready = ROLE_PRESETS.find((each) => each === preset);
    return ready === undefined ? undefined : t(`roleAbout.${ready}`);
  };
}

/** The rights by which two roles differ most in a day's work, in the order a person asks about them. */
const TELLING = [
  'task.use',
  'lead.seeAll',
  'money.see',
  'price.seeBuying',
  'discount.approve',
  'project.create',
  'payment.record',
  'invoice.issue',
  'task.give',
  'task.seeTeam',
  'salary.see',
  'team.manage',
  'company.edit',
] as const satisfies readonly Right[];
type Telling = (typeof TELLING)[number];

/** The ones whose pages are there already: a part of the product adds its own as it comes. */
const HERE: readonly Telling[] = [
  'task.use',
  'task.give',
  'task.seeTeam',
  'team.manage',
  'company.edit',
];

/** What a person may do in the app as it is now, said to them. `null`: none of it. */
export function useWelcomeSentence(): (rights: readonly string[]) => TranslatedText | null {
  const { t, language } = useReader();
  return (held) => {
    const may = HERE.filter((right) => held.includes(right)).map((right) => t(`rightDo.${right}`));
    if (may.length === 0) return null;
    return t('home.canHere', {
      what: new Intl.ListFormat(language, { type: 'conjunction' }).format(may),
    });
  };
}

/** A role in two sentences: what it may do, and what it may not. */
export function useRoleSentences(): (rights: readonly string[]) => {
  readonly can: TranslatedText | null;
  readonly cannot: TranslatedText | null;
} {
  const { t, language } = useReader();
  const say = (rights: readonly Telling[], type: 'conjunction' | 'disjunction') =>
    new Intl.ListFormat(language, { type }).format(rights.map((right) => t(`rightDo.${right}`)));
  return (held) => {
    const may = TELLING.filter((right) => held.includes(right));
    const mayNot = TELLING.filter((right) => !held.includes(right));
    return {
      can: may.length === 0 ? null : t('roles.can', { what: say(may, 'conjunction') }),
      cannot: mayNot.length === 0 ? null : t('roles.cannot', { what: say(mayNot, 'disjunction') }),
    };
  };
}
