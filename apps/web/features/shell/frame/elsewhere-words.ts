'use client';
import type { Me, TranslatedText } from '@raylinea/contracts';
import type { Translate } from '@raylinea/i18n';
import { useT } from '@raylinea/i18n/react';

interface Words {
  /** What happened, in one line. */
  readonly title: TranslatedText;
  /** The one press that goes along with it. */
  readonly act: TranslatedText;
}

/** Another company, or none: the person took it, or is no longer in the one that is shown. */
function companyWords(t: Translate, me: Me, shown: NonNullable<Me['company']>): Words {
  const { company, companies } = me;
  const act =
    company === null ? t('elsewhere.goOn') : t('elsewhere.openCompany', { company: company.name });
  const isStillIn = companies.some(({ id }) => id === shown.id);
  return isStillIn && company !== null
    ? { title: t('elsewhere.company', { company: company.name }), act }
    : { title: t('elsewhere.removed', { company: shown.name }), act };
}

/** What became of the session of this browser, against who and which company this window still shows. */
export function useElsewhereWords(shown: Me): (me: Me | null, hasLeft: boolean) => Words {
  const t = useT();
  return (me, hasLeft) => {
    if (me === null || me.mustChoosePassword) {
      return { title: hasLeft ? t('elsewhere.left') : t('elsewhere.ended'), act: t('door.signIn') };
    }
    if (me.person.id !== shown.person.id) {
      const { name } = me.person;
      return { title: t('elsewhere.person', { name }), act: t('elsewhere.goOnAs', { name }) };
    }
    if (shown.company !== null && me.company?.id !== shown.company.id) {
      return companyWords(t, me, shown.company);
    }
    const seat = { name: me.member?.name ?? me.person.name };
    return { title: t('elsewhere.seat', seat), act: t('elsewhere.goOnAs', seat) };
  };
}
