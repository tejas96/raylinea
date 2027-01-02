'use client';
import type { Role } from '@raylinea/contracts';
import { rightNamed } from '@raylinea/data/react';
import type { Right } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Button, Chip, SettingRow } from '@raylinea/ui';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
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
  const go = useGo();
  const roleName = useRoleName();
  return (
    <span className="flex flex-col gap-(--sp-3) pt-(--sp-2)">
      {rights.map((right) => (
        <span key={right} className="flex flex-col gap-(--sp-1)">
          {rights.length === 1 ? null : <span>{t(`right.${right}`)}</span>}
          <span className="flex flex-wrap gap-(--sp-2)">
            {roles
              .filter((role) => role.rights.includes(right))
              .map((role) => (
                <Chip key={role.id} onClick={() => go(`/settings/roles/${role.id}?right=${right}`)}>
                  {roleName(role)}
                </Chip>
              ))}
          </span>
        </span>
      ))}
    </span>
  );
}
