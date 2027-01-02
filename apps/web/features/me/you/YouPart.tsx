'use client';
import type { Me } from '@raylinea/contracts';
import { useChangeProfile } from '@raylinea/data/react';
import { PERSON_NAME_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Input, PageHead, SaveBar, useToast } from '@raylinea/ui';
import { Failure, useCheck, useDraft, useRoleName } from '../../shared';
import { Companies } from './Companies';
import { DeleteAccount } from './DeleteAccount';
import { PhotoRow } from './PhotoRow';

/** What the team sees of a person. */
export function YouPart({ me }: { me: Me }) {
  const t = useT();
  const roleName = useRoleName();
  return (
    <div className="flex flex-col gap-(--sp-12)">
      <div>
        <PageHead title={t('me.you')} lead={t('me.youWhat')} />
        <PhotoRow me={me} />
        <NameForm
          name={me.person.name}
          role={me.member === null ? null : roleName(me.member.role)}
        />
      </div>
      <Companies me={me} />
      <DeleteAccount />
    </div>
  );
}

function NameForm({ name, role }: { name: string; role: string | null }) {
  const t = useT();
  const toast = useToast();
  const change = useChangeProfile();
  const draft = useDraft({ name });
  const check = useCheck<'name'>();
  const save = async (): Promise<void> => {
    const answer = await change.run({ name: draft.value.name.trim() });
    if (answer.kind !== 'done') return;
    draft.reset();
    toast.say({ tone: 'success', title: t('save.saved') });
  };
  return (
    <form
      noValidate
      method="post"
      className="flex flex-col gap-(--sp-4) pt-(--sp-6)"
      onSubmit={(event) => {
        event.preventDefault();
        const isEmpty = draft.value.name.trim() === '';
        const passes = check.passes([['name', isEmpty ? t('door.nameMissing') : null]]);
        if (passes && draft.isDirty) void save();
      }}
    >
      <Input
        label={t('me.name')}
        name="name"
        autoComplete="name"
        maxLength={PERSON_NAME_MAX}
        value={draft.value.name}
        {...check.field('name', (next) => draft.set({ name: next }))}
        helper={role === null ? undefined : t('me.roleHere', { role })}
      />
      <SaveBar
        open={draft.isDirty}
        saving={change.pending}
        onUndo={() => {
          draft.reset();
          change.clear();
          check.forget('name');
        }}
        failure={<Failure of={change.failure} />}
      />
    </form>
  );
}
