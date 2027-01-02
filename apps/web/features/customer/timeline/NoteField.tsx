'use client';
import { readAs, useNotePeople } from '@raylinea/data/react';
import { LEAD_NOTE_MAX, MENTIONS_MAX } from '@raylinea/domain';
import { AnimatePresence, Button, Chip, ChipMenu, Textarea, Unfold } from '@raylinea/ui';
import { useState } from 'react';
import { Failure, useDraft } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';

const ROWS = 2;
/** The name that is being typed at the end of the words: "@ro". */
const NAMING = /@([^\s@]{0,30})$/u;

interface Named {
  readonly id: string;
  readonly name: string;
}
interface NoteForm {
  readonly text: string;
  readonly named: readonly Named[];
}
const NOTHING: NoteForm = { text: '', named: [] };

export interface WrittenNote {
  readonly text: string;
  readonly mentions: string[];
}

interface NoteFieldProps {
  /** A note that is there already, to change its words. */
  readonly start?: { readonly id: string; readonly text: string; readonly named: readonly Named[] };
  readonly failure: unknown;
  readonly isOut: boolean;
  /** Answers whether it is saved. */
  readonly onWrite: (note: WrittenNote) => Promise<boolean>;
  readonly onCancel?: () => void;
}

/** Words for the team about this customer. Whoever is named with an @ is told. */
export function NoteField({ start, failure, isOut, onWrite, onCancel }: NoteFieldProps) {
  const t = useT();
  const { customer, lead } = useCustomerPage();
  const draft = useDraft<NoteForm>(
    start === undefined ? NOTHING : { text: start.text, named: start.named },
    {
      keepAs: start === undefined ? `customer:${customer.id}:note` : undefined,
    },
  );
  const { text, named } = draft.value;
  const typed = NAMING.exec(text)?.[1] ?? null;
  const [query, setQuery] = useState('');
  const subject =
    lead === null
      ? { kind: 'customer' as const, id: customer.id }
      : { kind: 'lead' as const, id: lead.id };
  const found = useNotePeople(subject, typed);
  const searched = useNotePeople(subject, query);
  const isFull = named.length >= MENTIONS_MAX;
  const name = (person: Named) => {
    const words =
      typed === null
        ? `${text.trimEnd()} @${person.name} `
        : text.replace(NAMING, `@${person.name} `);
    draft.set({
      text: words.trimStart(),
      named: [...named.filter(({ id }) => id !== person.id), person],
    });
  };
  const write = async () => {
    const mentions = named.filter((each) => text.includes(`@${each.name}`)).map(({ id }) => id);
    if (await onWrite({ text: text.trim(), mentions })) draft.reset();
  };
  const isOpen = text.trim() !== '' || start !== undefined;
  return (
    <div>
      <Textarea
        label={t('customer.note')}
        helper={t('customer.noteWhat')}
        rows={ROWS}
        maxLength={LEAD_NOTE_MAX}
        value={text}
        onChange={(next) => draft.set({ text: next })}
      />
      <AnimatePresence initial={false}>
        {isOpen ? (
          <Unfold>
            <div className="flex flex-col gap-(--sp-3) pt-(--sp-2)">
              {typed !== null && found.kind === 'ready' ? (
                <ul aria-label={t('customer.tell')} className="flex flex-wrap gap-(--sp-2)">
                  {found.value.map((person) => (
                    <li key={person.id}>
                      <Chip onClick={() => name(person)}>{person.name}</Chip>
                    </li>
                  ))}
                </ul>
              ) : null}
              <Failure of={failure} />
              <div className="flex flex-wrap items-center gap-(--sp-2)">
                <Button
                  size="sm"
                  loading={isOut}
                  disabled={text.trim() === ''}
                  onClick={() => void write()}
                >
                  {start === undefined ? t('customer.writeIt') : t('save.changes')}
                </Button>
                {onCancel === undefined ? null : (
                  <Button size="sm" variant="ghost" onClick={onCancel}>
                    {t('save.cancel')}
                  </Button>
                )}
                {isFull ? null : (
                  <ChipMenu
                    glyph="user-plus"
                    label={t('customer.tell')}
                    finds={{ placeholder: t('task.whoPlaceholder'), onQuery: setQuery }}
                    none={t('customer.nobodyToTell')}
                    options={readAs(searched, (people) =>
                      people.map((person) => ({ value: person.id, label: person.name })),
                    )}
                    onPick={({ value, label }) => name({ id: value, name: label })}
                  >
                    {t('customer.tell')}
                  </ChipMenu>
                )}
              </div>
            </div>
          </Unfold>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
