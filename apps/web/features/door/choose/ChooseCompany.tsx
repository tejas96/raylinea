'use client';
import type { Me } from '@raylinea/contracts';
import { useSwitchCompany } from '@raylinea/data/react';
import { useReader } from '@raylinea/i18n/react';
import { ListRow, ShellGlyph } from '@raylinea/ui';
import { useRouter } from 'next/navigation';
import { AppLink, Failure, useRoleName } from '../../shared';
import { ClosedPlaces } from '../ClosedPlaces';
import { ForPerson } from '../DoorGate';
import { DoorPage } from '../DoorPage';

export function ChooseCompany() {
  return <ForPerson at="/choose-company">{(me) => <Companies me={me} />}</ForPerson>;
}

function Companies({ me }: { me: Me }) {
  const { t } = useReader();
  const roleName = useRoleName();
  const { replace } = useRouter();
  const enter = useSwitchCompany();
  const open = async (id: string): Promise<void> => {
    const answer = await enter.run(id);
    if (answer.kind === 'done') replace('/');
  };
  return (
    <DoorPage
      title={t('door.chooseCompany')}
      other={<AppLink href="/new-company">{t('door.makeCompany')}</AppLink>}
    >
      <div>
        {me.companies.map(({ id, name, role }) => (
          <ListRow
            key={id}
            icon={<ShellGlyph name="building" />}
            title={name}
            subtitle={roleName(role)}
            trailing={<ShellGlyph name="chevron-right" size="sm" />}
            onClick={() => void open(id)}
          />
        ))}
      </div>
      <Failure of={enter.failure} />
      <ClosedPlaces me={me} />
    </DoorPage>
  );
}
