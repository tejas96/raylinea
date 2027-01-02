'use client';
import type { SecretLink, TranslatedText } from '@raylinea/contracts';
import { useKnownMe } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, ShellGlyph, type ShellGlyphName, Text } from '@raylinea/ui';
import { useChat, useCopy, useMoment } from '../../shared';

interface SendLinkProps {
  readonly use: 'invite' | 'reset';
  readonly to: {
    readonly name: string;
    readonly email: string | null;
    readonly phoneE164: string | null;
  };
  readonly secret: SecretLink;
  /** The press that made it put it on the clipboard too. */
  readonly isCopied?: boolean;
}

interface Way {
  readonly key: string;
  readonly glyph: ShellGlyphName;
  readonly label: TranslatedText;
  readonly act: () => void;
}

/** A link for one person, and the ways to bring it to them from one's own phone or mail. It is shown once. */
export function SendLink({ use, to, secret, isCopied = false }: SendLinkProps) {
  const t = useT();
  const { momentOf } = useMoment();
  const copy = useCopy();
  const chat = useChat();
  const company = useKnownMe()?.company?.name ?? '';
  const { name, email, phoneE164 } = to;
  const { link, expiresAt, isMailed } = secret;
  const values = { name, company, link };
  const text = use === 'invite' ? t('team.inviteMessage', values) : t('team.resetMessage', values);
  const subject = use === 'invite' ? t('team.inviteSubject', { company }) : t('team.resetSubject');
  const mail = `mailto:${email ?? ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  const ways: readonly Way[] = [
    { key: 'copy', glyph: 'copy', label: t('team.copyLink'), act: () => copy(link) },
    {
      key: 'chat',
      glyph: 'chat',
      label: t('team.byChat'),
      act: () => chat(phoneE164, text),
    },
    { key: 'mail', glyph: 'send', label: t('team.byMail'), act: () => location.assign(mail) },
  ];
  const said = () => {
    if (isMailed) return t('team.linkMailed', { name });
    return isCopied ? t('team.linkCopied', { name }) : t('team.linkSend', { name });
  };
  // The link is on the clipboard already: then the next step is to send it, by the way that reaches them.
  const sends = phoneE164 === null ? 'mail' : 'chat';
  const next = isCopied ? sends : 'copy';
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <Text>{said()}</Text>
      <div className="rounded-md bg-muted px-(--sp-4) py-(--sp-3) text-sm select-all [overflow-wrap:anywhere]">
        {link}
      </div>
      <div className="flex flex-wrap gap-(--sp-2)">
        {ways.map(({ key, glyph, label, act }) => (
          <Button
            key={key}
            size="sm"
            variant={key === next ? 'primary' : 'secondary'}
            icon={<ShellGlyph name={glyph} size="sm" tone="current" />}
            onClick={act}
          >
            {label}
          </Button>
        ))}
      </div>
      <Text color="secondary">
        {t('team.linkUntil', { when: momentOf(expiresAt, 'inText') })}
        {use === 'reset' ? ` ${t('team.otherCompanies', { name })}` : null}
      </Text>
    </div>
  );
}
