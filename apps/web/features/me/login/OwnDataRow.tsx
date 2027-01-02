'use client';
import { csvOf, useDevices, useKnownMe } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, SettingRow } from '@raylinea/ui';
import { saveFile } from '../../../lib/save-file';
import { useDeviceName, useRoleName } from '../../shared';

/** What Raylinea holds of the person themselves, as a table. What they did belongs to their companies. */
export function OwnDataRow() {
  const t = useT();
  const me = useKnownMe();
  const devices = useDevices();
  const roleName = useRoleName();
  const deviceName = useDeviceName();
  if (me === null || devices.kind !== 'ready') return null;
  const { name, email, phoneE164, language } = me.person;
  const save = () =>
    saveFile(
      `${t('me.data')}.csv`,
      csvOf([
        [t('field.name'), name],
        [t('field.email'), email],
        [t('field.phoneE164'), phoneE164],
        [t('me.language'), language],
        ...me.companies.map((company) => [t('me.companies'), company.name, roleName(company.role)]),
        ...devices.value.map((device) => [
          ...[t('me.devices'), deviceName(device), device.address],
          ...[device.signedInAt, device.lastSeenAt],
        ]),
      ]),
      'text/csv;charset=utf-8',
    );
  return (
    <SettingRow name={t('me.data')} about={t('me.dataWhat')}>
      <Button size="sm" variant="secondary" onClick={save}>
        {t('settings.downloadOpen')}
      </Button>
    </SettingRow>
  );
}
