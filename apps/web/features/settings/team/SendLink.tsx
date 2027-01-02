'use client';
import type { SecretLink, TranslatedText } from '@raylinea/contracts';
import { useKnownMe } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, ShellGlyph, type ShellGlyphName, Text, useFormat } from '@raylinea/ui';
import { useCopy } from '../../shared';

interface SendLinkProps {
  readonly use: 'invite' | 'reset';
  readonly to: {
    readonly name: string;
    readonly email: string | null;
    readonly phoneE164: string | null;
  };
  readonly secret: SecretLink;
}

interface Way {
  readonly key: string;
  readonly glyph: ShellGlyphName;
  readonly label: TranslatedText;
  readonly act: () => void;
}

/** A link for one person, and the ways to bring it to them from one's own phone or mail. It is shown once. */
export function SendLink({ use, to, secret }: SendLinkProps) {
  const t = useT();
  const format = useFormat();
  const copy = useCopy();
  const company = useKnownMe()?.company?.name ?? '';
  const { name, email, phoneE164 } = to;
  const { link, expiresAt, isMailed } = secret;
  const values = { name, company, link };
  const text = use === 'invite' ? t('team.inviteMessage', values) : t('team.resetMessage', values);
  const subject = use === 'invite' ? t('team.inviteSubject', { company }) : t('team.resetSubject');
  const chat = `https://wa.me/${phoneE164?.replace('+', '') ?? ''}?text=${encodeURIComponent(text)}`;
  const mail = `mailto:${email ?? ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  const ways: readonly Way[] = [
    { key: 'copy', glyph: 'copy', label: t('team.copyLink'), act: () => copy(link) },
    {
      key: 'chat',
      glyph: 'chat',
      label: t('team.byChat'),
      act: () => window.open(chat, '_blank', 'noopener'),
    },
    { key: 'mail', glyph: 'send', label: t('team.byMail'), act: () => location.assign(mail) },
  ];
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <Text>{isMailed ? t('team.linkMailed', { name }) : t('team.linkSend', { name })}</Text>
      <div className="rounded-md bg-muted px-(--sp-4) py-(--sp-3) text-sm select-all [overflow-wrap:anywhere]">
        {link}
      </div>
      <div className="flex flex-wrap gap-(--sp-2)">
        {ways.map(({ key, glyph, label, act }) => (
          <Button
            key={key}
            size="sm"
            variant={key === 'copy' ? 'primary' : 'secondary'}
            icon={<ShellGlyph name={glyph} size="sm" tone="current" />}
            onClick={act}
          >
            {label}
          </Button>
        ))}
      </div>
      <Text color="secondary">{t('team.linkUntil', { day: format.date(expiresAt) })}</Text>
    </div>
  );
}
