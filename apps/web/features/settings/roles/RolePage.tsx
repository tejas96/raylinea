'use client';
import type { Role } from '@raylinea/contracts';
import { useLookAs, useRoleActs, useRoleDraft } from '@raylinea/data/react';
import { ROLE_NAME_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import {
  Accordion,
  Button,
  CheckboxGroup,
  Input,
  type MenuItem,
  PageHead,
  SaveBar,
  Text,
  useToast,
} from '@raylinea/ui';
import { useState } from 'react';
import { SaveFailure, useGo, useHold, useLeave, useRefusal, useRoleName } from '../../shared';
import { useOpened } from '../opened';
import { DeleteRole } from './DeleteRole';
import { NewRole } from './NewRole';
import { useRoleSentences } from './use-role-words';

interface RolePageProps {
  readonly id: string;
  readonly roles: readonly Role[];
}

/** One role: what it may do, in words first and then right by right. */
export function RolePage({ id, roles }: RolePageProps) {
  const t = useT();
  const role = roles.find((each) => each.id === id);
  if (role === undefined) return <Text color="secondary">{t('roles.gone')}</Text>;
  return <OpenRole key={role.id} role={role} roles={roles} />;
}

function OpenRole({ role, roles }: { role: Role; roles: readonly Role[] }) {
  const t = useT();
  const go = useGo();
  const roleName = useRoleName();
  const say = useRefusal();
  const toast = useToast();
  const { leave } = useLeave();
  const look = useLookAs();
  const { reset } = useRoleActs();
  const [over, setOver] = useState<'copy' | 'delete' | null>(null);
  useOpened(roleName(role));
  const refused = (error: unknown) => toast.say({ tone: 'danger', title: say(error) });
  const seeAs = async (): Promise<void> => {
    const answer = await look.run({ kind: 'role', id: role.id });
    if (answer.kind === 'failed') refused(answer.error);
    if (answer.kind === 'done') go('/');
  };
  const resetNow = async (): Promise<void> => {
    const answer = await reset.run({ id: role.id, version: role.version });
    if (answer.kind === 'failed') refused(answer.error);
    if (answer.kind === 'done') toast.say({ tone: 'success', title: t('roles.isReset') });
  };
  const more: MenuItem[] = role.isOpen
    ? [
        { key: 'copy', label: t('roles.copy'), onSelect: () => setOver('copy') },
        { key: 'reset', label: t('roles.reset'), onSelect: () => void resetNow() },
      ]
    : [];
  if (!role.isReady) {
    more.push({
      key: 'delete',
      label: t('roles.delete'),
      destructive: true,
      onSelect: () => setOver('delete'),
    });
  }
  return (
    <div className="flex max-w-panel flex-col">
      <PageHead
        title={roleName(role)}
        lead={t('roles.people', { count: role.peopleCount })}
        act={
          role.preset === 'owner' ? null : (
            <Button
              variant="secondary"
              loading={look.pending}
              onClick={() => leave(() => void seeAs())}
            >
              {t('roles.lookAs')}
            </Button>
          )
        }
        more={
          more.length === 0
            ? undefined
            : { label: t('list.acts', { name: roleName(role) }), items: more }
        }
      />
      <RoleForm role={role} />
      <NewRole open={over === 'copy'} roles={roles} from={role.id} onClose={() => setOver(null)} />
      <DeleteRole
        open={over === 'delete'}
        role={role}
        roles={roles}
        onClose={() => setOver(null)}
      />
    </div>
  );
}

function RoleForm({ role }: { role: Role }) {
  const t = useT();
  const toast = useToast();
  const roleName = useRoleName();
  const sentences = useRoleSentences();
  const { change } = useRoleActs();
  const draft = useRoleDraft(role);
  const { groups, pages, isDirty } = draft;
  useHold(isDirty);
  const on = groups
    .flatMap(({ rights }) => rights.filter(({ isOn }) => isOn))
    .map(({ right }) => right);
  const { can, cannot } = sentences(on);
  const save = async (version: number): Promise<void> => {
    const answer = await change.run({ ...draft.change, version });
    if (answer.kind !== 'done') return;
    draft.settle(answer.output.version);
    toast.say({ tone: 'success', title: t('roles.saved') });
  };
  const undo = () => {
    draft.reset();
    change.clear();
  };
  return (
    <form
      noValidate
      className="flex flex-col gap-(--sp-12)"
      onSubmit={(event) => {
        event.preventDefault();
        if (isDirty) void save(role.version);
      }}
    >
      <div className="flex flex-col gap-(--sp-2)">
        {can === null ? null : <Text>{can}</Text>}
        {cannot === null ? null : <Text color="secondary">{cannot}</Text>}
      </div>
      <Input
        label={t('roles.name')}
        maxLength={ROLE_NAME_MAX}
        placeholder={roleName({ ...role, name: null })}
        value={draft.name ?? ''}
        onChange={(name) => draft.setName(name.trim() === '' && role.isReady ? null : name)}
        helper={role.isReady ? t('roles.nameReady') : undefined}
      />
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
                    if (turned !== undefined) draft.toggleRight(turned.right);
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
                      if (turned !== undefined) draft.togglePage(turned.page);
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
        saving={change.pending}
        onUndo={undo}
        failure={
          <SaveFailure
            of={change.failure}
            onKeepMine={() => void save(role.version)}
            onTakeTheirs={undo}
          />
        }
      />
    </form>
  );
}
