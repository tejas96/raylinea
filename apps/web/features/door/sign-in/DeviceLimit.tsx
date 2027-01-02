'use client';
import type { NamedDevice } from '@raylinea/data/react';
import { useReader } from '@raylinea/i18n/react';
import { Button, SettingRow, TextAct } from '@raylinea/ui';
import { Failure, useDeviceName } from '../../shared';
import { DoorPage } from '../DoorPage';
import { useWhen } from './use-when';

interface DeviceLimitProps {
  readonly devices: readonly NamedDevice[];
  readonly isOut: boolean;
  readonly failure: unknown;
  readonly onChoose: (id: string) => void;
  readonly onBack: () => void;
}

/** The company allows no more devices: the person says which one goes, and is in with the same press. */
export function DeviceLimit({ devices, isOut, failure, onChoose, onBack }: DeviceLimitProps) {
  const { t } = useReader();
  const nameOf = useDeviceName();
  const whenOf = useWhen();
  return (
    <DoorPage
      title={t('door.devices')}
      lead={t('door.devicesWhy', { count: devices.length })}
      other={<TextAct onPress={onBack}>{t('door.backToSignIn')}</TextAct>}
    >
      <div>
        {devices.map((device) => (
          <SettingRow
            key={device.id}
            name={nameOf(device)}
            about={t('me.deviceSeen', { when: whenOf(device.lastSeenAt) })}
          >
            <Button
              size="sm"
              variant="secondary"
              disabled={isOut}
              onClick={() => onChoose(device.id)}
            >
              {t('door.signOut')}
            </Button>
          </SettingRow>
        ))}
      </div>
      <Failure of={failure} />
    </DoorPage>
  );
}
