'use client';
import type { DataRequestCase } from '@raylinea/contracts';
import { useCompanyDays, useDataRequestActs } from '@raylinea/data/react';
import { DATA_REQUESTS } from '@raylinea/domain';
import { Button, Text, Textarea } from '@raylinea/ui';
import { useState } from 'react';
import { useT } from './deal/words';
import { Failure } from './Failure';
import { useMoment } from './use-moment';

const ROWS = 2;

/** One person's question about their data: until when it has to be answered, and what was answered. */
export function DataCase({ of }: { readonly of: DataRequestCase }) {
  const t = useT();
  const { dateOf } = useMoment();
  const today = useCompanyDays()?.today ?? '';
  const { change } = useDataRequestActs();
  const [answer, setAnswer] = useState('');
  const { id, version, askedOn, confirmBy, confirmedAt, answerBy, answeredAt } = of;
  const kind = DATA_REQUESTS.find((each) => each === of.kind);
  const isLate = answeredAt === null && answerBy !== null && answerBy < today;
  const isToConfirm = confirmBy !== null && confirmedAt === null && answeredAt === null;
  return (
    <li className="flex flex-col gap-(--sp-3)">
      <div className="flex flex-col">
        <Text variant="label">{kind === undefined ? of.kind : t(`dataRequest.${kind}`)}</Text>
        <Text color={isLate ? 'danger' : 'secondary'}>
          {answeredAt === null
            ? answerBy === null
              ? t('dataRequest.askedOn', { day: dateOf(askedOn) })
              : t('dataRequest.answerBy', { day: dateOf(answerBy) })
            : t('dataRequest.answeredOn', {
                day: dateOf(answeredAt),
                who: of.answeredByName ?? '',
              })}
        </Text>
        {of.answer === null ? null : <Text>{of.answer}</Text>}
      </div>
      {isToConfirm ? (
        <div>
          <Button
            size="sm"
            variant="secondary"
            disabled={change.pending}
            onClick={() => void change.run({ id, version, isConfirmed: true })}
          >
            {t('dataRequest.confirm', { day: dateOf(confirmBy) })}
          </Button>
        </div>
      ) : null}
      {answeredAt === null ? (
        <div className="flex flex-col gap-(--sp-3)">
          <Textarea
            label={t('dataRequest.answer')}
            rows={ROWS}
            value={answer}
            onChange={setAnswer}
          />
          <Failure of={change.failure} />
          <div>
            <Button
              size="sm"
              variant="secondary"
              loading={change.pending}
              disabled={answer.trim() === ''}
              onClick={() => void change.run({ id, version, answer })}
            >
              {t('dataRequest.isAnswered')}
            </Button>
          </div>
        </div>
      ) : null}
    </li>
  );
}
