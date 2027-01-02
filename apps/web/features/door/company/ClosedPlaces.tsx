'use client';
import type { Me } from '@raylinea/contracts';
import { useSignInHelp } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, Text } from '@raylinea/ui';
import { useGo } from '../../shared';
import { OwnerHelp } from '../password/OwnerHelp';

/** Companies whose door is shut to this person, each with why and what opens it, so that nobody has to guess. */
export function ClosedPlaces({ me }: { me: Me }) {
  const t = useT();
  const go = useGo();
  const help = useSignInHelp();
  const isOwner = me.closedPlaces.some(({ why }) => why === 'waitsOwner');
  const isMailSet = help.kind === 'ready' && help.value.isMailSet;
  const sayOf = ({ name: company, why }: Me['closedPlaces'][number]) => {
    if (why === 'waits') return t('door.closedWaits', { company });
    return why === 'waitsOwner'
      ? t('door.closedOwner', { company })
      : t('door.closedEnded', { company });
  };
  if (me.closedPlaces.length === 0) return null;
  return (
    <div className="flex flex-col gap-(--sp-3)">
      {me.closedPlaces.map((place) => (
        <Text key={place.id} color="secondary">
          {sayOf(place)}
        </Text>
      ))}
      {isOwner && isMailSet ? (
        <div>
          <Button size="sm" variant="secondary" onClick={() => go('/forgot')}>
            {t('door.sendLink')}
          </Button>
        </div>
      ) : null}
      {isOwner && help.kind === 'ready' ? <OwnerHelp help={help.value} /> : null}
    </div>
  );
}
