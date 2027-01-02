'use client';
import type { Lead } from '@raylinea/contracts';
import { useKnownMe, useLeadActs } from '@raylinea/data/react';
import { type MenuItem, ShellGlyph, type ShellGlyphName, useToast } from '@raylinea/ui';
import { type LeadPanelName, useReachOf } from '../../customer/panels';
import { useDealNames, useSayFailure } from '../../shared';
import { useT } from '../words';

const glyph = (name: ShellGlyphName) => <ShellGlyph name={name} size="sm" />;
const GLYPH_OF: Readonly<Record<string, ShellGlyphName>> = {
  whatsapp: 'chat',
  sms: 'comment',
  mail: 'send',
};

/** What can be done with a lead where it stands, in a list as on a board. Its page has all the rest. */
export function useLeadMenu(open: (lead: Lead, panel: LeadPanelName) => void) {
  const t = useT();
  const names = useDealNames();
  const toast = useToast();
  const sayFailure = useSayFailure();
  const reachOf = useReachOf();
  const { remove, restore, give } = useLeadActs();
  const me = useKnownMe()?.member?.id;
  const take = async ({ id }: Lead, ownerId: string) =>
    void sayFailure(await give.run({ ids: [id], ownerId }));
  const bring = async (id: string) => void sayFailure(await restore.run(id));
  const drop = async ({ id, customer }: Lead) => {
    if (!sayFailure(await remove.run(id))) return;
    toast.say({
      tone: 'success',
      title: t('leads.deleted', { name: customer.name }),
      act: { label: t('save.undo'), onPress: () => void bring(id) },
    });
  };
  const reachItems = (lead: Lead): MenuItem[] => {
    const { phone, email } = lead.customer;
    const reach = reachOf({ phone, email, channels: lead.channels, leadId: lead.id }, () =>
      open(lead, 'talk'),
    );
    return [
      ...(reach.canCall
        ? [
            {
              key: 'call',
              label: t('leads.call'),
              icon: glyph('phone'),
              onSelect: () => reach.call(),
            },
          ]
        : []),
      ...reach.written.map((channel) => ({
        key: channel,
        label: t('leads.write', { channel: names.channel(channel) }),
        icon: glyph(GLYPH_OF[channel] ?? 'chat'),
        onSelect: () => reach.write(channel),
      })),
    ];
  };
  /** A board has "Move to" for every stage, the lost one too. */
  return (lead: Lead, { onBoard = false }: { readonly onBoard?: boolean } = {}): MenuItem[] => {
    if (lead.isDeleted) {
      return [
        {
          key: 'restore',
          label: t('leads.restore'),
          icon: glyph('undo'),
          onSelect: () => void bring(lead.id),
        },
      ];
    }
    const isOpen = lead.outcome === 'open';
    return [
      ...reachItems(lead),
      { separator: true },
      ...(isOpen
        ? [
            {
              key: 'next',
              label: t('leads.nextTalk'),
              icon: glyph('calendar-clock'),
              onSelect: () => open(lead, 'followUp'),
            },
          ]
        : []),
      ...(lead.mayTake && me !== undefined
        ? [
            {
              key: 'take',
              label: t('leads.takeIt'),
              icon: glyph('check'),
              onSelect: () => void take(lead, me),
            },
          ]
        : []),
      ...(lead.mayGive
        ? [
            {
              key: 'give',
              label: t('leads.give'),
              icon: glyph('user-plus'),
              onSelect: () => open(lead, 'give'),
            },
          ]
        : []),
      ...(isOpen && !onBoard
        ? [
            {
              key: 'lost',
              label: t('leads.toLost'),
              icon: glyph('minus-circle'),
              onSelect: () => open(lead, 'lost'),
            },
          ]
        : []),
      ...(lead.mayDelete
        ? [
            { separator: true as const },
            {
              key: 'delete',
              label: t('leads.delete'),
              icon: glyph('trash'),
              destructive: true,
              onSelect: () => void drop(lead),
            },
          ]
        : []),
    ];
  };
}
