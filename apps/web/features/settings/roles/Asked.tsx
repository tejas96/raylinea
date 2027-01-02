'use client';
import type { Role } from '@raylinea/contracts';
import { useTurnRight } from '@raylinea/data/react';
import type { Right } from '@raylinea/domain';
import { useReader } from '@raylinea/i18n/react';
import { Button, CheckboxGroup, SettingRow, Text, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, useRoleName } from '../../shared';

/** What an owner asks most, and the one right that answers it. */
const QUESTIONS = {
  prices: 'price.seeBuying',
  discounts: 'discount.approve',
  payments: 'payment.delete',
  proposals: 'proposal.delete',
  leads: 'lead.delete',
} as const satisfies Readonly<Record<string, Right>>;
type Question = keyof typeof QUESTIONS;
const ASKED = Object.keys(QUESTIONS) as readonly Question[];

/** The answer over all roles at once, and the one place to change it. */
export function Asked({ roles }: { roles: readonly Role[] }) {
  const { t, language } = useReader();
  const roleName = useRoleName();
  const [open, setOpen] = useState<Question | null>(null);
  const list = new Intl.ListFormat(language, { type: 'conjunction' });
  const answer = (right: Right) =>
    list.format(roles.filter((role) => role.rights.includes(right)).map(roleName));
  return (
    <section aria-label={t('roles.asked')}>
      <Text as="h2" variant="heading">
        {t('roles.asked')}
      </Text>
      {ASKED.map((key) => (
        <SettingRow key={key} name={t(`roles.ask.${key}`)} about={answer(QUESTIONS[key])}>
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
          question={key}
          roles={roles}
          open={open === key}
          onClose={() => setOpen(null)}
        />
      ))}
    </section>
  );
}

interface AnswerPanelProps {
  readonly question: Question;
  readonly roles: readonly Role[];
  readonly open: boolean;
  readonly onClose: () => void;
}

/** One right over every role: each role that is turned is saved by itself, with the version that was seen. */
function AnswerPanel({ question, roles, open, onClose }: AnswerPanelProps) {
  const { t } = useReader();
  const roleName = useRoleName();
  const toast = useToast();
  const turn = useTurnRight();
  const right = QUESTIONS[question];
  const held = roles.filter(({ rights }) => rights.includes(right)).map(({ id }) => id);
  const [turned, setTurned] = useState<readonly string[]>([]);
  const isOn = (id: string) => held.includes(id) !== turned.includes(id);
  const close = () => {
    onClose();
    setTurned([]);
    turn.clear();
  };
  const send = async (): Promise<void> => {
    for (const role of roles.filter(({ id }) => turned.includes(id))) {
      const answer = await turn.run({ of: role, right, isOn: isOn(role.id) });
      if (answer.kind !== 'done') return;
      setTurned((still) => still.filter((each) => each !== role.id));
    }
    close();
    toast.say({ tone: 'success', title: t('save.saved') });
  };
  return (
    <FormPanel
      open={open}
      title={t(`roles.ask.${question}`)}
      isDirty={turned.length > 0}
      isOut={turn.pending}
      failure={turn.failure}
      onSend={() => void send()}
      onClose={close}
    >
      <CheckboxGroup
        label={t('settings.roles')}
        value={roles.filter(({ id }) => isOn(id)).map(({ id }) => id)}
        onChange={(next) =>
          setTurned(
            roles.filter(({ id }) => next.includes(id) !== held.includes(id)).map(({ id }) => id),
          )
        }
        options={roles.map((role) => ({
          value: role.id,
          label: roleName(role),
          disabled: !role.isOpen,
          disabledReason: role.isOpen
            ? undefined
            : role.preset === 'owner'
              ? t('roles.ownerAlways')
              : t('roles.partnerNever'),
        }))}
      />
    </FormPanel>
  );
}
