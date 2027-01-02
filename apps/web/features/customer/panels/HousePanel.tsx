'use client';
import type { Site } from '@raylinea/contracts';
import { useCustomerActs, useMarketRules } from '@raylinea/data/react';
import { PIN_KINDS } from '@raylinea/domain';
import { useState } from 'react';
import { FormPanel, type Place, PlaceFields } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';

interface HousePanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly site: Site;
}

const pinOf = ({ pin }: Site): Place['pin'] =>
  pin === null ? null : { ...pin, kind: PIN_KINDS.find((each) => each === pin.kind) ?? 'exact' };

/** The address of a house and its pin on the map. */
export function HousePanel({ open, onClose, site }: HousePanelProps) {
  const t = useT();
  const rules = useMarketRules();
  const { customer } = useCustomerPage();
  const { changeSite } = useCustomerActs();
  const [typed, setTyped] = useState<Place | null>(null);
  const value = typed ?? { address: site.address, pin: pinOf(site) };
  const close = () => {
    setTyped(null);
    changeSite.clear();
    onClose();
  };
  const send = async () => {
    if (typed === null) return close();
    const answer = await changeSite.run({
      id: customer.id,
      siteId: site.id,
      address: { ...typed.address },
      pin: typed.pin,
      version: site.version,
    });
    if (answer.kind === 'done') close();
  };
  return (
    <FormPanel
      open={open}
      title={t('customer.houseTitle')}
      isDirty={typed !== null}
      isOut={changeSite.pending}
      failure={changeSite.failure}
      onSend={() => void send()}
      onClose={close}
    >
      {rules.kind === 'ready' && open ? (
        <PlaceFields value={value} onChange={setTyped} rules={rules.value} isResting />
      ) : null}
    </FormPanel>
  );
}
