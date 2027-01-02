'use client';
import { IconButton, Menu, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { useDealNames } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useReach } from '../use-reach';
import { useT } from '../words';
import { useSaleMenu } from './use-sale-menu';

const GLYPHS: Readonly<Record<string, ShellGlyphName>> = {
  whatsapp: 'chat',
  sms: 'comment',
  mail: 'send',
};

/** To call, to write, and the rest behind three dots. */
export function CustomerActs() {
  const t = useT();
  const names = useDealNames();
  const { customer } = useCustomerPage();
  const { canCall, call, written, write } = useReach();
  const { items, asks } = useSaleMenu();
  return (
    <>
      {canCall ? (
        <IconButton label={t('customer.call', { name: customer.name })} onClick={() => call()}>
          <ShellGlyph name="phone" size="sm" />
        </IconButton>
      ) : null}
      {written.map((channel) => (
        <IconButton
          key={channel}
          label={t('customer.writeBy', { channel: names.channel(channel) })}
          onClick={() => write(channel)}
        >
          <ShellGlyph name={GLYPHS[channel] ?? 'send'} size="sm" />
        </IconButton>
      ))}
      <Menu label={t('customer.more', { name: customer.name })} items={items} />
      {asks}
    </>
  );
}
