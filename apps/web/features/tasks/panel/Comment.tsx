'use client';
import { useTaskActs } from '@raylinea/data/react';
import { TASK_COMMENT_MAX } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { AnimatePresence, Button, Textarea, Unfold } from '@raylinea/ui';
import { Failure, useDraft } from '../../shared';

const ROWS = 2;
const NOTHING = { text: '' };

/** A few words to everybody who sees the to-do. They stand in its history. */
export function Comment({ id }: { id: string }) {
  const t = useT();
  const { comment } = useTaskActs();
  const draft = useDraft(NOTHING, { keepAs: `task:${id}:comment` });
  const text = draft.value.text.trim();
  const write = async (): Promise<void> => {
    const answer = await comment.run({ id, text });
    if (answer.kind === 'done') draft.reset();
  };
  return (
    <div>
      <Textarea
        label={t('task.comment')}
        rows={ROWS}
        maxLength={TASK_COMMENT_MAX}
        value={draft.value.text}
        onChange={(next) => draft.set({ text: next })}
      />
      <AnimatePresence initial={false}>
        {text === '' ? null : (
          <Unfold>
            <div className="flex flex-col items-start gap-(--sp-2) pt-(--sp-2)">
              <Failure of={comment.failure} />
              <Button
                size="sm"
                variant="secondary"
                loading={comment.pending}
                onClick={() => void write()}
              >
                {t('task.commentWrite')}
              </Button>
            </div>
          </Unfold>
        )}
      </AnimatePresence>
    </div>
  );
}
