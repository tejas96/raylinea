'use client';
import type { Task } from '@raylinea/contracts';
import { useKnownMe, useLead, useLeadActs, useLeadsOf, useSeesSubject } from '@raylinea/data/react';
import { SUBJECT_KINDS } from '@raylinea/domain';
import { type ComboboxOption, Text, TextAct, useToast } from '@raylinea/ui';
import { useSayFailure } from '../../shared';
import { useT } from '../words';

type Ref = Pick<NonNullable<Task['subject']>, 'kind' | 'id'>;

interface CannotSeeProps {
  readonly subject: Ref | null;
  readonly person: ComboboxOption | null;
}

/** Told before the to-do goes out, not after: whoever gets it could not open what it is about. */
export function CannotSee({ subject, person }: CannotSeeProps) {
  const t = useT();
  const me = useKnownMe()?.member?.id;
  const kind = SUBJECT_KINDS.find((each) => each === subject?.kind);
  const isMine = person === null || person.value === me;
  const sees = useSeesSubject(
    subject === null || isMine || kind === undefined
      ? null
      : { subjectKind: kind, subjectId: subject.id, memberId: person.value },
  );
  if (sees !== false || subject === null || person === null) return null;
  return (
    <div role="status" className="flex flex-col gap-(--sp-1) text-sm">
      <Text color="secondary">{t('task.cannotSee', { who: person.label })}</Text>
      {kind === 'lead' ? <ShareLead id={subject.id} person={person} /> : null}
      {kind === 'customer' ? <ShareCustomer id={subject.id} person={person} /> : null}
    </div>
  );
}

interface ShareProps {
  readonly id: string;
  readonly person: ComboboxOption;
}

function ShareLead({ id, person }: ShareProps) {
  const lead = useLead(id);
  return lead.kind === 'ready' && lead.value.mayGive ? <Share ids={[id]} person={person} /> : null;
}

function ShareCustomer({ id, person }: ShareProps) {
  const leads = useLeadsOf(id);
  const ids = (leads.kind === 'ready' ? leads.value : [])
    .filter(({ mayGive, outcome }) => mayGive && outcome === 'open')
    .map((lead) => lead.id);
  return ids.length === 0 ? null : <Share ids={ids} person={person} />;
}

function Share({ ids, person }: { readonly ids: readonly string[]; person: ComboboxOption }) {
  const t = useT();
  const toast = useToast();
  const sayFailure = useSayFailure();
  const { give } = useLeadActs();
  const share = async () => {
    if (!sayFailure(await give.run({ ids: [...ids], ownerId: person.value }))) return;
    toast.say({ tone: 'success', title: t('task.leadGiven', { who: person.label }) });
  };
  return (
    <span>
      <TextAct onPress={() => void share()}>{t('task.giveLead', { who: person.label })}</TextAct>
    </span>
  );
}
