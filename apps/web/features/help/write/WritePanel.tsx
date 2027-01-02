'use client';
import { useKnownMe, useSupportMessages, useWriteToSupport } from '@raylinea/data/react';
import { SUPPORT_TEXT_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Text, Textarea, useToast } from '@raylinea/ui';
import { FormPanel, useCheck, useDraft, useMoment } from '../../shared';

const NOTHING = { text: '' };

interface WritePanelProps {
  readonly open: boolean;
  /** The one they were on: it goes with the words. */
  readonly page: string | null;
  readonly onClose: () => void;
}

/** A few words to whoever runs the product, and under them what came back on the ones before. */
export function WritePanel({ open, page, onClose }: WritePanelProps) {
  const t = useT();
  const toast = useToast();
  const write = useWriteToSupport();
  const draft = useDraft(NOTHING, { keepAs: 'support' });
  const check = useCheck<'text'>();
  const company = useKnownMe()?.company?.name ?? '';
  const { text } = draft.value;
  const close = () => {
    onClose();
    write.clear();
    check.passes([]);
  };
  const send = async (): Promise<void> => {
    const answer = await write.run({ text: text.trim(), page });
    if (answer.kind !== 'done') return;
    draft.reset();
    close();
    toast.say({ tone: 'success', title: t('help.written') });
  };
  return (
    <FormPanel
      open={open}
      title={t('help.writeAct')}
      act={t('help.writeSend')}
      isDirty={draft.isDirty}
      isOut={write.pending}
      failure={write.failure}
      onClose={close}
      onSend={() => {
        const isEmpty = text.trim() === '';
        if (check.passes([['text', isEmpty ? t('help.messageMissing') : null]])) void send();
      }}
    >
      <Text>{t('help.writeHow')}</Text>
      <Textarea
        label={t('help.message')}
        helper={
          page === null ? t('help.goesWith', { company }) : t('help.goesWithPage', { company })
        }
        maxLength={SUPPORT_TEXT_MAX}
        rows={6}
        value={text}
        {...check.field('text', (typed: string) => draft.set({ text: typed }))}
      />
      <Before isOpen={open} />
    </FormPanel>
  );
}

/** What they wrote before, the newest first, each with its answer. */
function Before({ isOpen }: { isOpen: boolean }) {
  const t = useT();
  const { momentOf } = useMoment();
  const messages = useSupportMessages({ enabled: isOpen });
  if (messages.kind !== 'ready') return null;
  return (
    <section className="flex flex-col gap-(--sp-4) pt-(--sp-6)">
      <Text as="h3" variant="heading">
        {t('help.wrote')}
      </Text>
      {messages.value.map(({ id, text, sentAt, answer, answeredAt }) => (
        <div key={id} className="flex flex-col gap-(--sp-1)">
          <Text>{text}</Text>
          <Text color="secondary">{momentOf(sentAt)}</Text>
          {answer === null || answeredAt === null ? (
            <Text color="secondary">{t('help.noAnswer')}</Text>
          ) : (
            <div className="mt-(--sp-2) flex flex-col gap-(--sp-1) rounded-md bg-muted px-(--sp-4) py-(--sp-3)">
              <Text>{answer}</Text>
              <Text color="secondary">
                {t('help.answered', { when: momentOf(answeredAt, 'inText') })}
              </Text>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
