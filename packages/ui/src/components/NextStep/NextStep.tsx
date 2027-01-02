import { Text } from '../../primitives/Text';
import { Button } from '../Button';
import { TextLink } from '../TextLink';
import { EmptyLine, RestLine } from '../WayLine';
import type { FirstPageProps, NextAct, NextStepProps } from './NextStep.types';

/**
 * **What to do now**, in big words, with its act at the end of the row. No box, no icon and no label:
 * the sentence is the one thing to read. Without an act it is one quiet line.
 */
export function NextStep({ sentence, open, note, act, other }: NextStepProps) {
  if (act === undefined && other === undefined) {
    return (
      <div className="flex max-w-prose flex-col gap-1">
        <Text color="secondary">{sentence}</Text>
        {note === undefined ? null : <Text color="secondary">{note}</Text>}
      </div>
    );
  }
  return (
    // The acts go under the sentence where it would have less than its `basis`: by the room, not the window.
    <div className="flex flex-wrap items-start justify-between gap-x-12 gap-y-4">
      <div className="flex max-w-160 min-w-0 shrink grow basis-100 flex-col gap-2">
        <Text variant="display" as="h2">
          {open === undefined ? (
            sentence
          ) : (
            <TextLink tone="ink" href={open.href} onNavigate={open.onOpen}>
              {sentence}
            </TextLink>
          )}
        </Text>
        {note === undefined ? null : <Text color="secondary">{note}</Text>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2 max-md:w-full max-md:flex-col-reverse max-md:*:w-full">
        {other === undefined ? null : <Act act={other} variant="ghost" />}
        {act === undefined ? null : <Act act={act} variant="primary" />}
      </div>
    </div>
  );
}

function Act({ act, variant }: { act: NextAct; variant: 'primary' | 'ghost' }) {
  return (
    <Button size="lg" variant={variant} loading={act.isOut} onClick={act.onPress}>
      {act.label}
    </Button>
  );
}

/** The first look at a list with nothing in it: where its records stand on the way, and how the first one comes. */
export function FirstPage({ at, ...step }: FirstPageProps) {
  return (
    <div className="flex flex-col gap-12 pt-6">
      {at === undefined ? <RestLine of="empty" /> : <EmptyLine at={at} />}
      <NextStep {...step} />
    </div>
  );
}
