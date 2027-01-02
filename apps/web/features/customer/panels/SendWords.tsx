'use client';
import type { ContactChannel } from '@raylinea/domain';
import { Button, ShellGlyph, type ShellGlyphName, Text } from '@raylinea/ui';
import { useChat, useCopy, useDealNames } from '../../shared';
import { useCustomerPage } from '../page-state';
import { noWayOf, WRITTEN } from '../reach';
import { useT } from '../words';

export interface WordsToSend {
  /** What may be copied alone; `null` for words without one: then all of them are. */
  readonly link: string | null;
  readonly subject: string;
  readonly text: string;
}

const GLYPHS: Partial<Record<ContactChannel, ShellGlyphName>> = {
  whatsapp: 'chat',
  sms: 'comment',
  mail: 'send',
};

/** Words that are ready for the customer, and the ways by which they may be written to. */
export function SendWords({ words: { link, subject, text } }: { readonly words: WordsToSend }) {
  const t = useT();
  const names = useDealNames();
  const chat = useChat();
  const copy = useCopy();
  const { customer } = useCustomerPage();
  const ways = WRITTEN.filter((channel) => customer.channels.includes(channel));
  const write = (channel: ContactChannel) => {
    const body = encodeURIComponent(text);
    if (channel === 'whatsapp') chat(customer.phone, text);
    else if (channel === 'sms') window.location.href = `sms:${customer.phone ?? ''}?body=${body}`;
    else {
      window.location.href = `mailto:${customer.email ?? ''}?subject=${encodeURIComponent(subject)}&body=${body}`;
    }
  };
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <p className="rounded-md bg-muted px-(--sp-4) py-(--sp-3) text-sm whitespace-pre-line [overflow-wrap:anywhere]">
        {text}
      </p>
      <div className="flex flex-wrap gap-(--sp-2)">
        {ways.map((channel, at) => (
          <Button
            key={channel}
            variant={at === 0 ? 'primary' : 'secondary'}
            icon={<ShellGlyph name={GLYPHS[channel] ?? 'send'} size="sm" tone="current" />}
            onClick={() => write(channel)}
          >
            {t('customer.writeBy', { channel: names.channel(channel) })}
          </Button>
        ))}
        <Button
          variant={ways.length === 0 ? 'primary' : 'secondary'}
          icon={<ShellGlyph name="copy" size="sm" tone="current" />}
          onClick={() => copy(link ?? text)}
        >
          {link === null ? t('customer.copyText') : t('customer.copyLink')}
        </Button>
      </div>
      {ways.length === 0 ? <Text color="secondary">{noWayOf(t, customer)}</Text> : null}
    </div>
  );
}
