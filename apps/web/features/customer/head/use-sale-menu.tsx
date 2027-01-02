'use client';
import { useAccess, useLeadActs } from '@raylinea/data/react';
import {
  ConfirmDialog,
  type MenuItem,
  ShellGlyph,
  type ShellGlyphName,
  useToast,
} from '@raylinea/ui';
import { type ReactNode, useState } from 'react';
import { useGo, useOverPage, useSayFailure } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';

const glyph = (name: ShellGlyphName) => <ShellGlyph name={name} size="sm" />;

/** What can be done with a sale and is not the next step. */
export function useSaleMenu(): { readonly items: MenuItem[]; readonly asks: ReactNode } {
  const t = useT();
  const go = useGo();
  const newLead = useOverPage('lead');
  const toast = useToast();
  const sayFailure = useSayFailure();
  const { can } = useAccess();
  const { customer, lead, open } = useCustomerPage();
  const { remove, restore } = useLeadActs();
  const [isAsked, setAsked] = useState(false);
  const bring = async (id: string) => {
    if (sayFailure(await restore.run(id)))
      toast.say({ tone: 'success', title: t('customer.isBack') });
  };
  const drop = async (id: string) => {
    setAsked(false);
    if (!sayFailure(await remove.run(id))) return;
    toast.say({
      tone: 'success',
      title: t('customer.isDeleted'),
      message: t('customer.fact', { said: customer.name }),
      act: { label: t('save.undo'), onPress: () => void bring(id) },
    });
    go('/leads');
  };
  const isOpen = lead?.outcome === 'open';
  const ofSale: MenuItem[] =
    lead === null
      ? []
      : [
          {
            key: 'talk',
            label: t('customer.writeCall'),
            icon: glyph('phone'),
            onSelect: () => open('talk'),
          },
          {
            key: 'visit',
            label: t('customer.planVisit'),
            icon: glyph('calendar'),
            onSelect: () => open('visit'),
          },
          ...(lead.mayGive
            ? [
                {
                  key: 'give',
                  label: t('customer.give'),
                  icon: glyph('user-plus'),
                  onSelect: () => open('give'),
                },
              ]
            : []),
          ...(isOpen
            ? [
                {
                  key: 'lost',
                  label: t('customer.toLost'),
                  icon: glyph('minus-circle'),
                  onSelect: () => open('lost'),
                },
              ]
            : []),
          {
            key: 'similar',
            label: t('customer.similar'),
            icon: glyph('copy'),
            onSelect: () => newLead.open(lead.id),
          },
        ];
  const ofPerson: MenuItem[] = [
    {
      key: 'consent',
      label: t('customer.mayWeWrite'),
      icon: glyph('circle-check'),
      onSelect: () => open('consent'),
    },
    { key: 'same', label: t('customer.same'), icon: glyph('people'), onSelect: () => open('same') },
    {
      key: 'privacy',
      label: t('customer.privacy'),
      icon: glyph('shield'),
      onSelect: () => open('privacy'),
    },
  ];
  const last: MenuItem[] =
    lead === null || !lead.mayDelete || !can('lead.delete')
      ? []
      : [
          { separator: true },
          lead.isDeleted
            ? {
                key: 'restore',
                label: t('customer.restore'),
                icon: glyph('undo'),
                onSelect: () => void bring(lead.id),
              }
            : {
                key: 'delete',
                label: t('customer.delete'),
                icon: glyph('trash'),
                destructive: true,
                onSelect: () => setAsked(true),
              },
        ];
  return {
    items: [...ofSale, { separator: true }, ...ofPerson, ...last],
    asks: (
      <ConfirmDialog
        open={isAsked}
        title={t('customer.deleteAsk')}
        body={t('customer.deleteWhat', { name: customer.name })}
        confirm={t('customer.delete')}
        cancel={t('customer.keep')}
        onCancel={() => setAsked(false)}
        onConfirm={() => {
          if (lead !== null) void drop(lead.id);
        }}
      />
    ),
  };
}
