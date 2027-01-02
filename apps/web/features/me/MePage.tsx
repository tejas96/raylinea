'use client';
import type { Me } from '@raylinea/contracts';
import { useMe } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { PartsPage } from '@raylinea/ui';
import dynamic from 'next/dynamic';
import { type ComponentType, Suspense } from 'react';
import { nextTurn, PageMessage, useGo } from '../shared';
import { Page } from '../shell';
import { type MePart, partsIn } from './parts';

interface Props {
  readonly me: Me;
}

// Each comes with its own page, and no page carries another one (`features/settings/parts.ts`).
const YouPart = dynamic<Props>(() =>
  nextTurn(import('./you/YouPart').then((file) => file.YouPart)),
);
const LoginPart = dynamic<Props>(() =>
  nextTurn(import('./login/LoginPart').then((file) => file.LoginPart)),
);
const LookPart = dynamic<Props>(() =>
  nextTurn(import('./look/LookPart').then((file) => file.LookPart)),
);
const NoticesPart = dynamic<Props>(() =>
  nextTurn(import('./notices/NoticesPart').then((file) => file.NoticesPart)),
);
const DevicesPart = dynamic<Props>(() =>
  nextTurn(import('./devices/DevicesPart').then((file) => file.DevicesPart)),
);

const BODIES: Readonly<Record<MePart, ComponentType<Props>>> = {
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
    >
      <PartsPage
        label={t('me.parts')}
        parts={parts}
        current={part}
        // A table, where the others are forms.
        wide={part === 'notices'}
        onNavigate={({ href }) => go(href)}
      >
        {/* While the next part comes, the last one stays. */}
        <Suspense>
          <Body me={me.value} />
        </Suspense>
      </PartsPage>
    </Page>
  );
}
