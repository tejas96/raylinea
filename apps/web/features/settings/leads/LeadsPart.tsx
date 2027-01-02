'use client';
import { useLeadSetUp } from '@raylinea/data/react';
import { PageHead, ReadFrame } from '@raylinea/ui';
import { Boards } from './Boards';
import { Lists } from './Lists';
import { OwnFields } from './OwnFields';
import { useT } from './words';

/** How a lead goes from its first day to its end here, and what can be said about it. */
export function LeadsPart() {
  const t = useT();
  const setUp = useLeadSetUp();
  return (
    <div>
      <PageHead title={t('leadSet.stages')} lead={t('leadSet.stagesWhat')} />
      <ReadFrame read={setUp} isNone={() => false} empty={null} failed={t('settings.failed')}>
        {(value) =>
          value === null ? null : (
            <div className="flex flex-col gap-(--sp-12)">
              <Boards boards={value.boards} />
              <Lists choices={value.choices} />
              <OwnFields fields={value.ownFields} />
            </div>
          )
        }
      </ReadFrame>
    </div>
  );
}
