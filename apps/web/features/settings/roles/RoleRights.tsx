'use client';
import type { Role } from '@raylinea/contracts';
import {
  type RoleForm,
  roleChangeOf,
  roleFormOf,
  useRoleActs,
  useRoleRights,
} from '@raylinea/data/react';
import { ROLE_NAME_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Accordion, CheckboxGroup, Input, SaveBar, Text, TextAct, useToast } from '@raylinea/ui';
import { SaveFailure, useRoleName, useRoleSentences, useSavedForm } from '../../shared';

/** What a role may do and see, in two sentences and then right by right. */
export function RoleRights({ role }: { role: Role }) {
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
  const { groups, pages, toggleRight, togglePage } = useRoleRights(value, set);
  const on = groups
    .flatMap(({ rights }) => rights.filter(({ isOn }) => isOn))
    .map(({ right }) => right);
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
      <div className="flex flex-col gap-(--sp-2)">
        <Input
          label={t('roles.name')}
          maxLength={ROLE_NAME_MAX}
          value={value.name ?? readyName}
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
      {role.isOpen ? (
        <>
          <Accordion
            rows={groups.map(({ group, rights }) => ({
              key: group,
              title: t(`rightGroup.${group}`),
              fact: t('roles.ofAll', {
                count: rights.filter(({ isOn }) => isOn).length,
                all: rights.length,
              }),
              body: (
                <CheckboxGroup
                  label={t(`rightGroup.${group}`)}
                  value={rights.filter(({ isOn }) => isOn).map(({ right }) => right)}
                  onChange={(next) => {
                    const turned = rights.find(({ right, isOn }) => next.includes(right) !== isOn);
                    if (turned !== undefined) toggleRight(turned.right);
                  }}
                  options={rights.map(({ right, needs, canGive }) => ({
                    value: right,
                    label: t(`right.${right}`),
                    about:
                      needs.length === 0
                        ? undefined
                        : t('roles.needs', {
                            rights: needs.map((need) => t(`right.${need}`)).join(', '),
                          }),
                    disabled: !canGive,
                    disabledReason: canGive ? undefined : t('roles.beyond'),
                  }))}
                />
              ),
            }))}
          />
          <Accordion
            rows={[
              {
                key: 'pages',
                title: t('roles.pages'),
                fact: t('roles.ofAll', {
                  count: pages.filter(({ isHidden }) => !isHidden).length,
                  all: pages.length,
                }),
                body: (
                  <CheckboxGroup
                    label={t('roles.pages')}
                    helper={t('roles.pagesWhat')}
                    value={pages.filter(({ isHidden }) => !isHidden).map(({ page }) => page)}
                    onChange={(next) => {
                      const turned = pages.find(
                        ({ page, isHidden }) => next.includes(page) === isHidden,
                      );
                      if (turned !== undefined) togglePage(turned.page);
                    }}
                    options={pages.map(({ page }) => ({ value: page, label: t(`page.${page}`) }))}
                  />
                ),
              },
            ]}
          />
        </>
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
