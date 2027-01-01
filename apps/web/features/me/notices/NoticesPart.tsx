'use client';
import type { Me } from '@raylinea/contracts';
import { useNoticeSwitches } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { PageHead, Switch, useToast } from '@raylinea/ui';
import { useRefusal } from '../../shared';

/** What the bell tells of. Each switch is kept at once. */
export function NoticesPart({ me }: { me: Me }) {
  const t = useT();
  const say = useRefusal();
  const toast = useToast();
  const { switches, toggle } = useNoticeSwitches();
  const turn = async (kind: Parameters<typeof toggle>[0]): Promise<void> => {
    const answer = await toggle(kind);
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
  };
  return (
    <div>
      <PageHead
        title={t('me.notices')}
        lead={t('me.noticesWhat', { company: me.company?.name ?? '' })}
      />
      <div className="flex flex-col gap-(--sp-4)">
        {switches.map(({ kind, isOn }) => (
          <Switch
            key={kind}
            label={t(`noticeKind.${kind}`)}
            checked={isOn}
            toggleAt="end"
            onChange={() => void turn(kind)}
          />
        ))}
      </div>
    </div>
  );
}
