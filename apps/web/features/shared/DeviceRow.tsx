'use client';
import type { NamedDevice } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, SettingRow } from '@raylinea/ui';
import { useDeviceName } from './device-name';
import { useMoment } from './use-moment';
import { usePlaceName } from './use-place-name';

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
  const placeOf = usePlaceName();
  const seen = device.isThis
    ? t('me.deviceThis')
    : t('me.deviceSeen', { when: momentOf(device.lastSeenAt, 'inText') });
  const { address, region } = device;
  const about = () => {
    if (address === null) return seen;
    return region === null
      ? t('me.deviceFrom', { seen, address })
      : t('me.deviceIn', { seen, address, place: placeOf(region) });
  };
  return (
    <SettingRow name={nameOf(device)} about={about()}>
      {device.isThis ? null : (
        <Button size="sm" variant="secondary" loading={isOut} onClick={onOut}>
          {t('me.deviceOut')}
        </Button>
      )}
    </SettingRow>
  );
}
