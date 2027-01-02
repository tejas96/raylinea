'use client';
import type { Role, TranslatedText } from '@raylinea/contracts';
import { isLockedFor, useTurnRight } from '@raylinea/data/react';
import type { Right } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { CheckboxGroup, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { AppLink, FormPanel, useRoleName } from '../../shared';

interface AnswerPanelProps {
  readonly title: TranslatedText;
  readonly rights: readonly Right[];
  readonly roles: readonly Role[];
  readonly open: boolean;
  readonly onClose: () => void;
}

const keyOf = (right: Right, role: Role) => `${right} ${role.id}`;

/** A right over every role: each role that is turned is saved by itself, with the version that was seen. */
export function AnswerPanel({ title, rights, roles, open, onClose }: AnswerPanelProps) {
  const t = useT();
  const roleName = useRoleName();
  const toast = useToast();
  const turn = useTurnRight();
  const [turned, setTurned] = useState<readonly string[]>([]);
  const isHeld = (right: Right, role: Role) => role.rights.includes(right);
  const isOn = (right: Right, role: Role) =>
    isHeld(right, role) !== turned.includes(keyOf(right, role));
  const close = () => {
    onClose();
    setTurned([]);
    turn.clear();
  };
  const send = async (): Promise<void> => {
    for (const role of roles) {
      // The next right of the same role is saved over the version that the last one made.
      let now = role;
      for (const right of rights.filter((each) => turned.includes(keyOf(each, role)))) {
        const answer = await turn.run({ of: now, right, isOn: isOn(right, role) });
        if (answer.kind !== 'done') return;
        now = answer.output;
        setTurned((still) => still.filter((each) => each !== keyOf(right, role)));
      }
    }
    close();
    toast.say({ tone: 'success', title: t('save.saved') });
  };
  const whyNot = (right: Right, role: Role) => {
    if (role.preset === 'owner') return t('roles.ownerAlways');
    if (!role.isOpen) return t('roles.partnerNever');
    return isLockedFor(role, right)
      ? t('roles.lockedByRole', { role: roleName({ ...role, name: null }) })
      : undefined;
  };
  return (
    <FormPanel
      open={open}
      title={title}
      isDirty={turned.length > 0}
      isOut={turn.pending}
      failure={turn.failure}
      onSend={() => void send()}
      onClose={close}
    >
      {rights.map((right) => (
        <CheckboxGroup
          key={right}
          label={rights.length === 1 ? t('settings.roles') : t(`right.${right}`)}
          value={roles.filter((role) => isOn(right, role)).map(({ id }) => id)}
          onChange={(next) =>
            setTurned((before) => [
              ...before.filter((each) => !each.startsWith(`${right} `)),
              ...roles
                .filter((role) => next.includes(role.id) !== isHeld(right, role))
                .map((role) => keyOf(right, role)),
            ])
          }
          options={roles.map((role) => ({
            value: role.id,
            label: roleName(role),
            disabled: whyNot(right, role) !== undefined,
            disabledReason: whyNot(right, role),
          }))}
        />
      ))}
      {rights.includes('task.give') ? <GiveTo roles={roles} /> : null}
    </FormPanel>
  );
}

/** To whom each role gives its to-dos stands on the role itself. */
function GiveTo({ roles }: { roles: readonly Role[] }) {
  const t = useT();
  const roleName = useRoleName();
  const givers = roles.filter(({ rights, isOpen }) => isOpen && rights.includes('task.give'));
  return (
    <div className="flex flex-col gap-(--sp-2) text-sm">
      {givers.map((role) => (
        <span key={role.id}>
          <AppLink href={`/settings/roles/${role.id}?right=task.give`}>
            {t('roles.givesToOf', { role: roleName(role) })}
          </AppLink>
        </span>
      ))}
    </div>
  );
}
