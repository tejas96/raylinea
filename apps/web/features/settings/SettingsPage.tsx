'use client';
import { useAccess } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { PageHead, PartsList, PartsPage, useWindowStep } from '@raylinea/ui';
import { notFound } from 'next/navigation';
import { useState } from 'react';
import { GoTo, useGo } from '../shared';
import { Page } from '../shell';
import { BesideContext } from './beside';
import { OpenedContext } from './opened';
import { settingsParts } from './parts';

/** Everything that holds for the whole company, one part at a time, each behind its own right. */
export function SettingsPage({ path }: { path: readonly string[] }) {
  const t = useT();
  const go = useGo();
  const { can } = useAccess();
  const [beside, setBeside] = useState<HTMLElement | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const isWide = useWindowStep('--bp-desktop');
  const [name, ...rest] = path;
  const open = settingsParts.filter(({ rights }) => rights === undefined || rights.some(can));
  const parts = open.map((each) => ({
    key: each.key,
    label: each.label(t),
    href: `/settings/${each.key}`,
    group: t(`settings.group.${each.group}`),
  }));
  const first = parts[0];
  if (name === undefined) {
    if (isWide === null || first === undefined) return null;
    if (isWide) return <GoTo href={first.href} />;
    return (
      <Page title={t('settings.title')}>
        <PageHead title={t('settings.title')} />
        <PartsList label={t('settings.parts')} parts={parts} onNavigate={({ href }) => go(href)} />
      </Page>
    );
  }
  const part = settingsParts.find(({ key }) => key === name);
  if (part === undefined) notFound();
  const { Body, label, rights, shape, isForm = false } = part;
  return (
    <Page
      title={opened ?? label(t)}
      above={[
        { label: t('settings.title'), href: '/settings' },
        ...(opened === null ? [] : [{ label: label(t), href: `/settings/${part.key}` }]),
      ]}
      right={rights}
      // A role that is open is a page of switches, and the list of them is none.
      isForm={isForm || (part.key === 'roles' && rest.length > 0)}
    >
      <PartsPage
        label={t('settings.parts')}
        parts={parts}
        current={part.key}
        onNavigate={({ href }) => go(href)}
        wide={shape === 'wide'}
        beside={
          shape === 'beside' ? (
            <div ref={setBeside} className="xl:sticky xl:top-(--sp-6)" />
          ) : undefined
        }
      >
        <BesideContext value={beside}>
          <OpenedContext value={setOpened}>
            <Body key={part.key} path={rest} />
          </OpenedContext>
        </BesideContext>
      </PartsPage>
    </Page>
  );
}
