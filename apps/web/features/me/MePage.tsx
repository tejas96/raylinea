'use client';
import type { Me } from '@raylinea/contracts';
import { useMe } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { PartsPage } from '@raylinea/ui';
import type { ComponentType } from 'react';
import { PageMessage, useGo } from '../shared';
import { Page } from '../shell';
import { DevicesPart } from './devices/DevicesPart';
import { LoginPart } from './login/LoginPart';
import { LookPart } from './look/LookPart';
import { NoticesPart } from './notices/NoticesPart';
import { type MePart, partsIn } from './parts';
import { YouPart } from './you/YouPart';

const BODIES: Readonly<Record<MePart, ComponentType<{ me: Me }>>> = {
  you: YouPart,
  'sign-in': LoginPart,
  look: LookPart,
  notices: NoticesPart,
  devices: DevicesPart,
};

/** What a person sets for themselves, one part at a time. */
export function MePage({ part }: { part: MePart }) {
  const t = useT();
  const go = useGo();
  const me = useMe();
  const parts = partsIn(t);
  const here = parts.find(({ key }) => key === part)?.label ?? t('shell.profile');
  const Body = BODIES[part];
  if (me.kind !== 'ready' || me.value === null) return null;
  // While acting, the server answers with the other person's seat: what is changed here would be theirs or
  // one's own, and nobody could tell.
  if (me.value.actingName !== null || me.value.looking !== null) {
    return (
      <Page title={t('shell.profile')}>
        <PageMessage
          glyph="lock"
          title={t('me.acting', { name: me.value.member?.name ?? '' })}
          message={t('me.actingWhat')}
        />
      </Page>
    );
  }
  return (
    <Page
      title={part === 'you' ? t('shell.profile') : here}
      above={part === 'you' ? undefined : [{ label: t('shell.profile'), href: '/me' }]}
      isForm
    >
      <PartsPage
        label={t('me.parts')}
        parts={parts}
        current={part}
        onNavigate={({ href }) => go(href)}
      >
        <Body me={me.value} />
      </PartsPage>
    </Page>
  );
}
