'use client';
import type { NamedDevice } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, SettingRow } from '@raylinea/ui';
import { useDeviceName } from './device-name';
import { useMoment } from './use-moment';

interface DeviceRowProps {
  readonly device: NamedDevice;
  readonly isOut: boolean;
  /** Signs the device out. */
  readonly onOut: () => void;
}

/** A device that somebody is signed in on. The one in hand has no way out here: that is "Sign out". */
export function DeviceRow({ device, isOut, onOut }: DeviceRowProps) {
  const t = useT();
  const { momentOf } = useMoment();
  const nameOf = useDeviceName();
  const seen = device.isThis
    ? t('me.deviceThis')
    : t('me.deviceSeen', { when: momentOf(device.lastSeenAt, 'inText') });
  return (
    <SettingRow
      name={nameOf(device)}
      about={device.address === null ? seen : t('me.deviceFrom', { seen, address: device.address })}
    >
      {device.isThis ? null : (
        <Button size="sm" variant="secondary" loading={isOut} onClick={onOut}>
          {t('me.deviceOut')}
        </Button>
      )}
    </SettingRow>
  );
}
