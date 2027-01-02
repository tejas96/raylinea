'use client';
import type { Lead } from '@raylinea/contracts';
import { later } from '../../shared';

const TalkPanel = later(() => import('./TalkPanel').then((file) => file.TalkPanel));
const FollowUpPanel = later(() => import('./FollowUpPanel').then((file) => file.FollowUpPanel));
const VisitPanel = later(() => import('./VisitPanel').then((file) => file.VisitPanel));
const GivePanel = later(() => import('./GivePanel').then((file) => file.GivePanel));
const LostPanel = later(() => import('./LostPanel').then((file) => file.LostPanel));

/** What opens about a sale, on the customer's page as on a list, a board and a map. */
const LEAD_PANELS = ['talk', 'visitOver', 'followUp', 'visit', 'give', 'lost'] as const;
export type LeadPanelName = (typeof LEAD_PANELS)[number];

interface LeadPanelsProps {
  readonly lead: Lead;
  readonly at: string | null;
  readonly onOpen: (name: LeadPanelName) => void;
  readonly onClose: () => void;
}

export function LeadPanels({ lead, at, onOpen, onClose }: LeadPanelsProps) {
  const same = { lead, onClose };
  const onLost = () => onOpen('lost');
  return (
    <>
      <TalkPanel kind="call" open={at === 'talk'} onLost={onLost} {...same} />
      <TalkPanel kind="visit" open={at === 'visitOver'} onLost={onLost} {...same} />
      <FollowUpPanel open={at === 'followUp'} {...same} />
      <VisitPanel open={at === 'visit'} {...same} />
      <GivePanel open={at === 'give'} leads={[lead]} onClose={onClose} />
      <LostPanel open={at === 'lost'} {...same} />
    </>
  );
}
