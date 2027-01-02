'use client';
import type { Lead } from '@raylinea/contracts';
import { useAccess, useLeadCounts } from '@raylinea/data/react';
import {
  Button,
  FirstPage,
  type MenuItem,
  PageHead,
  SegmentedControl,
  ShellGlyph,
  useWindowStep,
} from '@raylinea/ui';
import dynamic from 'next/dynamic';
import { Suspense, useState } from 'react';
import { keepLeadLook, type LeadLook } from '../../lib/keep';
import { type LeadPanelName, LeadPanels } from '../customer/panels';
import { nextTurn, useGo, useOverPage } from '../shared';
import { Page } from '../shell';
import { isNarrowed, type LeadsList, useLeadsList } from './all/state';
import { useLeadFile } from './all/use-lead-file';
import { useLeadMenu } from './all/use-lead-menu';
import { useT } from './words';

const List = dynamic(() => nextTurn(import('./all/LeadsList').then((file) => file.LeadsList)));
const Columns = dynamic(() => nextTurn(import('./all/LeadsBoard').then((file) => file.LeadsBoard)));
const Land = dynamic(() => nextTurn(import('./all/LeadsMap').then((file) => file.LeadsMap)));
const Figures = dynamic(() =>
  nextTurn(import('./figures/LeadFigures').then((file) => file.LeadFigures)),
);

const LOOKS = [
  { look: 'board', glyph: 'board' },
  { look: 'list', glyph: 'list-bullet' },
  { look: 'map', glyph: 'map' },
  { look: 'figures', glyph: 'bar-chart' },
] as const;

/** All leads that the reader sees: by stage, as rows, on the land, or in figures. */
export function LeadsPage({ start }: { readonly start: LeadLook }) {
  const t = useT();
  return (
    <Page title={t('leads.title')} page="leads">
      <Leads start={start} />
    </Page>
  );
}

function Leads({ start }: { readonly start: LeadLook }) {
  const list = useLeadsList();
  const look = list.state.look ?? start;
  const [panel, setPanel] = useState<{ lead: Lead; at: LeadPanelName | null } | null>(null);
  const open = (lead: Lead, at: LeadPanelName) => setPanel({ lead, at });
  const menuOf = useLeadMenu(open);
  const counts = useLeadCounts(list.state);
  const hasNone =
    counts.kind === 'ready' && counts.value.all === 0 && list.state.view !== 'deleted';
  return (
    <>
      <Head list={list} look={look} isFirst={hasNone && !isNarrowed(list.state)} />
      {hasNone && !isNarrowed(list.state) ? (
        <FirstLead />
      ) : (
        <Suspense>
          {look === 'board' ? <Columns list={list} menuOf={menuOf} onPanel={open} /> : null}
          {look === 'list' ? (
            <List list={list} menuOf={menuOf} none={<NoneInView list={list} />} />
          ) : null}
          {look === 'map' ? <Land list={list} /> : null}
          {look === 'figures' ? <Figures /> : null}
        </Suspense>
      )}
      {panel === null ? null : (
        <LeadPanels
          key={panel.lead.id}
          lead={panel.lead}
          at={panel.at}
          onOpen={(at) => setPanel({ lead: panel.lead, at })}
          onClose={() => setPanel({ lead: panel.lead, at: null })}
        />
      )}
    </>
  );
}

interface HeadProps {
  readonly list: LeadsList;
  readonly look: LeadLook;
  readonly isFirst: boolean;
}

/** How many are open and how many wait, the way to look at them, and the one button. */
function Head({ list, look, isFirst }: HeadProps) {
  const t = useT();
  const newLead = useOverPage('lead');
  const isNarrow = useWindowStep('--bp-tablet') === false;
  const counts = useLeadCounts(list.state);
  const items = useMore(list);
  const titleOf = () => {
    if (counts.kind !== 'ready' || isFirst) return t('leads.title');
    const { open, due, unanswered } = counts.value;
    if (due > 0) return t('leads.headDue', { open, due });
    return unanswered > 0 ? t('leads.headNew', { open, unanswered }) : t('leads.head', { open });
  };
  const looks = (
    <SegmentedControl
      ariaLabel={t('leads.look')}
      iconOnly={isNarrow}
      value={look}
      onChange={(next) => {
        keepLeadLook(next);
        list.set({ look: next });
      }}
      options={LOOKS.map((each) => ({
        value: each.look,
        label: t(`leadLook.${each.look}`),
        glyph: each.glyph,
      }))}
    />
  );
  return (
    <>
      <PageHead
        title={titleOf()}
        act={
          <>
            {isNarrow || isFirst ? null : looks}
            {isFirst ? null : <Button onClick={() => newLead.open()}>{t('leads.new')}</Button>}
          </>
        }
        more={{ label: t('leads.more'), items }}
      />
      {isNarrow && !isFirst ? <div className="pb-(--sp-4)">{looks}</div> : null}
    </>
  );
}

const glyph = (name: 'upload' | 'download' | 'cog') => <ShellGlyph name={name} size="sm" />;

/** What is done with all leads at once. */
function useMore(list: LeadsList): MenuItem[] {
  const t = useT();
  const go = useGo();
  const { can } = useAccess();
  const save = useLeadFile(list);
  return [
    ...(can('lead.import')
      ? [
          {
            key: 'import',
            label: t('leads.import'),
            icon: glyph('upload'),
            onSelect: () => go('/leads/import'),
          },
        ]
      : []),
    ...(can('lead.export')
      ? [
          {
            key: 'export',
            label: t('leads.export'),
            icon: glyph('download'),
            onSelect: () => void save(),
          },
        ]
      : []),
    ...(can('lead.editBoards')
      ? [
          {
            key: 'settings',
            label: t('leads.settings'),
            icon: glyph('cog'),
            onSelect: () => go('/settings/leads'),
          },
        ]
      : []),
  ];
}

/** Before the first lead: the one thing to do, and the quicker way for who has a list already. */
function FirstLead() {
  const t = useT();
  const go = useGo();
  const { can } = useAccess();
  const newLead = useOverPage('lead');
  return (
    <FirstPage
      at="lead"
      sentence={t('leads.first')}
      note={t('leads.firstWhat')}
      act={{ label: t('leads.new'), onPress: () => newLead.open() }}
      other={
        can('lead.import')
          ? { label: t('leads.import'), onPress: () => go('/leads/import') }
          : undefined
      }
    />
  );
}

/** There are leads, but none in the chosen view. */
function NoneInView({ list }: { readonly list: LeadsList }) {
  const t = useT();
  return (
    <FirstPage
      sentence={t('leads.noneHere')}
      other={{ label: t('leads.showOpen'), onPress: () => list.set({ view: 'open' }) }}
    />
  );
}
