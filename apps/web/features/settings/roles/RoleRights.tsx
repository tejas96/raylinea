'use client';
import type { Role } from '@raylinea/contracts';
import { type RoleForm, roleChangeOf, roleFormOf, useRoleActs } from '@raylinea/data/react';
import { ROLE_NAME_MAX, ROLE_NOTE_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Input, SaveBar, Text, TextAct, Textarea, useToast } from '@raylinea/ui';
import { isCode, SaveFailure, useRoleName, useRoleSentences, useSavedForm } from '../../shared';
import { RightTicks } from './RightTicks';

interface RoleRightsProps {
  readonly role: Role;
  /** Every role, for the choice to whom this one gives to-dos. */
  readonly roles: readonly Role[];
}

/** What a role may do and see, in two sentences and then right by right. */
export function RoleRights({ role, roles }: RoleRightsProps) {
  const t = useT();
  const toast = useToast();
  const roleName = useRoleName();
  const sentences = useRoleSentences();
  const readyName = roleName({ ...role, name: null });
  const { change } = useRoleActs();
  const form = useSavedForm<RoleForm>({
    saved: roleFormOf(role),
    version: role.version,
    keepAs: `role:${role.id}`,
    inParts: ['rights', 'pages'],
    isFine: () => true,
    change: {
      ...change,
      run: ({ version, name, ...changes }) => {
        // An empty name of a ready role is the one it came with.
        const named = name?.trim() === '' && role.isReady ? null : name;
        return change.run(roleChangeOf(role, { ...changes, name: named }, version));
      },
    },
  });
  const { value, set, isDirty } = form;
  const on = Object.entries(value.rights).flatMap(([right, isOn]) => (isOn ? [right] : []));
  const { can, cannot } = sentences(on);
  const save = async (): Promise<void> => {
    if (await form.save()) toast.say({ tone: 'success', title: t('roles.saved') });
  };
  return (
    <form
      noValidate
      method="post"
      className="flex flex-col gap-(--sp-12)"
      onSubmit={(event) => {
        event.preventDefault();
        if (isDirty) void save();
      }}
    >
      <div className="flex flex-col gap-(--sp-2)">
        {can === null ? null : <Text>{can}</Text>}
        {cannot === null ? null : <Text color="secondary">{cannot}</Text>}
      </div>
      <div className="flex flex-col gap-(--sp-4)">
        <div className="flex flex-col gap-(--sp-2)">
          <Input
            label={t('roles.name')}
            maxLength={ROLE_NAME_MAX}
            value={value.name ?? readyName}
            error={isCode(form.failure, 'NAME_TAKEN') ? t('roles.nameTaken') : undefined}
            onChange={(name) => set({ name: role.isReady && name === readyName ? null : name })}
          />
          {role.isReady && value.name !== null ? (
            <span className="text-sm">
              <TextAct onPress={() => set({ name: null })}>
                {t('roles.nameBack', { name: readyName })}
              </TextAct>
            </span>
          ) : null}
        </div>
        <Textarea
          label={t('settings.mayBeEmpty', { name: t('field.note') })}
          rows={2}
          maxLength={ROLE_NOTE_MAX}
          value={value.note}
          onChange={(note) => set({ note })}
          helper={t('roles.noteWhat')}
        />
      </div>
      {role.isOpen ? (
        <RightTicks role={role} roles={roles} value={value} set={set} />
      ) : (
        <Text color="secondary">
          {role.preset === 'owner' ? t('roles.ownerFixed') : t('roles.partnerFixed')}
        </Text>
      )}
      <SaveBar
        open={isDirty}
        saving={form.isSaving}
        onUndo={form.reset}
        failure={<SaveFailure of={form} by={role.updatedByName} />}
      />
    </form>
  );
}
