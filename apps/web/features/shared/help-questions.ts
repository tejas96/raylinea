'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { useAccess } from '@raylinea/data/react';
import type { Page, Right } from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';

/** One thing that people ask in their first days, and where its answer is done. */
export interface HelpQuestion {
  /** Its name in the address: `/help/invite`. */
  readonly key: string;
  readonly ask: (t: Translate<'help'>) => TranslatedText;
  /** Two or three short sentences. A button in them has the name that stands on the button. */
  readonly answer: (t: Translate<'help'>) => TranslatedText;
  /** What else people call it, with a comma between them. */
  readonly finds: (t: Translate<'help'>) => string;
  readonly place: {
    readonly label: (t: Translate<'help'>) => TranslatedText;
    readonly href: string;
  };
  /** Who may do it: nobody else is told how. Without one it is for everybody. */
  readonly right?: Right;
  /** The page that a role can hide, where it is done on one. */
  readonly page?: Page;
}

/**
 * **The help, in the order that people ask.** A part of the product that raises a question adds it here on
 * the day it works: it stands on the page of the help, and the search finds it.
 */
export const helpQuestions: readonly HelpQuestion[] = [
  {
    key: 'invite',
    ask: (t) => t('help.invite'),
    answer: (t) => t('help.inviteHow', { invite: t('team.invite'), make: t('team.inviteMake') }),
    finds: (t) => t('find.makeInvite'),
    place: { label: (t) => t('menu.team'), href: '/settings/team' },
    right: 'team.manage',
  },
  {
    key: 'to-do',
    ask: (t) => t('help.task'),
    answer: (t) => t('help.taskHow', { make: t('shell.new') }),
    finds: (t) => t('find.makeTask'),
    place: { label: (t) => t('page.tasks'), href: '/tasks' },
    right: 'task.use',
    page: 'tasks',
  },
  {
    key: 'lead',
    ask: (t) => t('help.lead'),
    answer: (t) => t('help.leadHow', { make: t('shell.new') }),
    finds: (t) => t('find.makeLead'),
    place: { label: (t) => t('page.leads'), href: '/leads' },
    page: 'leads',
  },
  {
    key: 'old-list',
    ask: (t) => t('help.oldList'),
    answer: (t) => t('help.oldListHow'),
    finds: (t) => t('find.leads'),
    place: { label: (t) => t('help.oldListAct'), href: '/leads/import' },
    right: 'lead.import',
    page: 'leads',
  },
  {
    key: 'stages',
    ask: (t) => t('help.stages'),
    answer: (t) => t('help.stagesHow'),
    finds: (t) => t('find.leadSetUp'),
    place: { label: (t) => t('settings.leads'), href: '/settings/leads' },
    right: 'lead.editBoards',
  },
  {
    key: 'papers',
    ask: (t) => t('help.papers'),
    answer: (t) =>
      t('help.papersHow', { look: t('settings.look'), company: t('settings.company') }),
    finds: (t) => t('find.look'),
    place: { label: (t) => t('settings.look'), href: '/settings/look' },
    right: 'company.edit',
  },
  {
    key: 'rights',
    ask: (t) => t('help.rights'),
    answer: (t) => t('help.rightsHow', { look: t('roles.lookAs') }),
    finds: (t) => t('find.roles'),
    place: { label: (t) => t('settings.roles'), href: '/settings/roles' },
    right: 'role.manage',
  },
  {
    key: 'left',
    ask: (t) => t('help.left'),
    answer: (t) => t('help.leftHow', { off: t('team.switchOffAct') }),
    finds: (t) => t('find.team'),
    place: { label: (t) => t('menu.team'), href: '/settings/team' },
    right: 'team.manage',
  },
  {
    key: 'password',
    ask: (t) => t('help.password'),
    answer: (t) =>
      t('help.passwordHow', { change: t('me.passwordNew'), forgot: t('door.forgotIt') }),
    finds: (t) => t('find.meLogin'),
    place: { label: (t) => t('me.login'), href: '/me/sign-in' },
  },
  {
    key: 'lost',
    ask: (t) => t('help.lost'),
    answer: (t) => t('help.lostHow', { out: t('me.deviceOut') }),
    finds: (t) => t('find.meDevices'),
    place: { label: (t) => t('me.devices'), href: '/me/devices' },
  },
  {
    key: 'notices',
    ask: (t) => t('help.notices'),
    answer: (t) => t('help.noticesHow'),
    finds: (t) => t('find.meNotices'),
    place: { label: (t) => t('me.notices'), href: '/me/notices' },
  },
  {
    key: 'language',
    ask: (t) => t('help.language'),
    answer: (t) => t('help.languageHow'),
    finds: (t) => t('find.meLook'),
    place: { label: (t) => t('me.look'), href: '/me/look' },
  },
  {
    key: 'customer-data',
    ask: (t) => t('help.customerData'),
    answer: (t) => t('help.customerDataHow'),
    finds: (t) => t('find.privacy'),
    place: { label: (t) => t('settings.privacy'), href: '/settings/privacy' },
    right: 'lead.delete',
  },
  {
    key: 'data',
    ask: (t) => t('help.data'),
    answer: (t) => t('help.dataHow', { make: t('settings.downloadMake') }),
    finds: (t) => t('find.data'),
    place: { label: (t) => t('settings.data'), href: '/settings/data' },
    right: 'company.edit',
  },
];

/** The questions of this person: nobody reads how to do what their role cannot. */
export function useHelp(): readonly HelpQuestion[] {
  const { can, sees } = useAccess();
  return helpQuestions.filter(
    ({ right, page }) => (right === undefined || can(right)) && (page === undefined || sees(page)),
  );
}
