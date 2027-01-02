'use client';
import type { Me } from '@raylinea/contracts';
import { useMe } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { PageHead, PartsList, PartsPage, useWindowStep } from '@raylinea/ui';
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

/** What a person sets for themselves, one part at a time. A phone lists the parts first. */
export function MePage({ asked }: { asked: MePart | null }) {
  const t = useT();
  const go = useGo();
  const me = useMe();
  const isWide = useWindowStep('--bp-desktop');
  const parts = partsIn(t);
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
  if (asked === null && isWide !== true) {
    return isWide === null ? null : (
      <Page title={t('shell.profile')}>
        <PageHead title={t('shell.profile')} />
        <PartsList label={t('me.parts')} parts={parts} onNavigate={({ href }) => go(href)} />
      </Page>
    );
  }
  const part = asked ?? 'you';
  const Body = BODIES[part];
  return (
    <Page
      title={parts.find(({ key }) => key === part)?.label ?? t('shell.profile')}
      above={[{ label: t('shell.profile'), href: '/me' }]}
    >
      <PartsPage
        label={t('me.parts')}
        parts={parts}
        current={part}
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
