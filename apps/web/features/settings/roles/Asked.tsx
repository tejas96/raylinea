'use client';
import type { Role } from '@raylinea/contracts';
import { rightNamed } from '@raylinea/data/react';
import type { Right } from '@raylinea/domain';
import { useReader, useT } from '@raylinea/i18n/react';
import { Button, SettingRow, TextLink } from '@raylinea/ui';
import { useSearchParams } from 'next/navigation';
import { Fragment, useState } from 'react';
import { useGo, useRoleName } from '../../shared';
import { AnswerPanel } from './AnswerPanel';

/** What an owner asks most, and the rights that answer it. */
const QUESTIONS = {
  prices: ['price.seeBuying'],
  discounts: ['discount.approve'],
  deletes: ['payment.delete', 'proposal.delete', 'lead.delete'],
} as const satisfies Readonly<Record<string, readonly Right[]>>;
type Question = keyof typeof QUESTIONS;
const ASKED = Object.keys(QUESTIONS) as readonly Question[];

/** The three answers over all roles at once. A role opens at that right, and "Change" turns it for all of them. */
export function Asked({ roles }: { roles: readonly Role[] }) {
  const t = useT();
  const go = useGo();
  // Another page can ask its own question here: who may give to-dos.
  const asked = rightNamed(useSearchParams().get('ask'));
  const [open, setOpen] = useState<Question | 'asked' | null>(asked === null ? null : 'asked');
  const close = () => {
    setOpen(null);
    if (asked !== null) go('/settings/roles', true);
  };
  return (
    <section aria-label={t('roles.asked')}>
      {ASKED.map((key) => (
        <SettingRow
          key={key}
          name={t(`roles.ask.${key}`)}
          about={<Holders rights={QUESTIONS[key]} roles={roles} />}
        >
          <Button
            size="sm"
            variant="secondary"
            spokenName={t('me.changeOf', { name: t(`roles.ask.${key}`) })}
            onClick={() => setOpen(key)}
          >
            {t('me.change')}
          </Button>
        </SettingRow>
      ))}
      {ASKED.map((key) => (
        <AnswerPanel
          key={key}
          title={t(`roles.ask.${key}`)}
          rights={QUESTIONS[key]}
          roles={roles}
          open={open === key}
          onClose={close}
        />
      ))}
      {asked === null ? null : (
        <AnswerPanel
          title={t(`right.${asked}`)}
          rights={[asked]}
          roles={roles}
          open={open === 'asked'}
          onClose={close}
        />
      )}
    </section>
  );
}

/** Who holds each right of a question. Where there are several, each says what it is: the answers differ. */
function Holders({
  rights,
  roles,
}: {
  readonly rights: readonly Right[];
  readonly roles: readonly Role[];
}) {
  const t = useT();
  const asList = (right: Right) => (
    <RoleNames right={right} roles={roles.filter((role) => role.rights.includes(right))} />
  );
  const [only, ...others] = rights;
  if (only !== undefined && others.length === 0) return asList(only);
  return (
    <span className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-(--sp-4) gap-y-(--sp-1)">
      {rights.map((right) => (
        <Fragment key={right}>
          <span>{t(`right.${right}`)}</span>
          <span>{asList(right)}</span>
        </Fragment>
      ))}
    </span>
  );
}

/** The names as a sentence has them, each a way to its role. */
function RoleNames({ right, roles }: { right: Right; roles: readonly Role[] }) {
  const { language } = useReader();
  const go = useGo();
  const roleName = useRoleName();
  const between = new Intl.ListFormat(language, { type: 'conjunction' })
    .formatToParts(roles.map(roleName))
    .flatMap(({ type, value }) => (type === 'literal' ? [value] : []));
  return roles.map((role, at) => (
    <Fragment key={role.id}>
      {at === 0 ? null : between[at - 1]}
      <TextLink href={`/settings/roles/${role.id}?right=${right}`} onNavigate={go} tone="ink">
        {roleName(role)}
      </TextLink>
    </Fragment>
  ));
}
