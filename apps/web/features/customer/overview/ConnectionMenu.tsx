'use client';
import type { Connection, Site } from '@raylinea/contracts';
import { useCustomerActs } from '@raylinea/data/react';
import { Menu, ShellGlyph, useToast } from '@raylinea/ui';
import { useSayFailure } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';

interface ConnectionMenuProps {
  readonly site: Site;
  readonly connection: Connection;
}

/** A house can have more than one meter, and one of them is the one that the plant is made for. */
export function ConnectionMenu({ site, connection }: ConnectionMenuProps) {
  const t = useT();
  const toast = useToast();
  const sayFailure = useSayFailure();
  const { customer } = useCustomerPage();
  const { addConnection, changeConnection, removeConnection } = useCustomerActs();
  const { isMain } = connection;
  const at = { id: customer.id, connectionId: connection.id };
  const isOnly = site.connections.length === 1;
  return (
    <Menu
      label={t('customer.meterActs')}
      items={[
        {
          key: 'add',
          label: t('customer.addMeter'),
          icon: <ShellGlyph name="plus" size="sm" />,
          onSelect: () =>
            void addConnection.run({ id: customer.id, siteId: site.id }).then(sayFailure),
        },
        ...(isMain
          ? []
          : [
              {
                key: 'main',
                label: t('customer.toMain'),
                icon: <ShellGlyph name="check" size="sm" />,
                onSelect: () =>
                  void changeConnection
                    .run({ ...at, isMain: true, version: connection.version })
                    .then(sayFailure),
              },
            ]),
        ...(isOnly
          ? []
          : [
              {
                key: 'remove',
                label: t('customer.removeMeter'),
                icon: <ShellGlyph name="trash" size="sm" />,
                destructive: true,
                onSelect: () =>
                  void removeConnection.run(at).then((answer) => {
                    if (sayFailure(answer)) {
                      toast.say({ tone: 'success', title: t('customer.meterGone') });
                    }
                  }),
              },
            ]),
      ]}
    />
  );
}
