'use client';
import { type NamedDevice, useDevices, useSignOutDevice } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, ConfirmDialog, PageHead, ReadFrame, SettingRow, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { useDeviceName, useLeave, useRefusal, useSignOut, useWhen } from '../../shared';

/** Everywhere a person is signed in, and the way to end it. */
export function DevicesPart() {
  const t = useT();
  const devices = useDevices();
  return (
    <div>
      <PageHead title={t('me.devices')} lead={t('me.devicesWhat')} />
      <ReadFrame
        read={devices}
        isNone={(all) => all.length === 0}
        empty={null}
        failed={t('me.devicesFailed')}
      >
        {(all) =>
          all === null ? null : (
            <>
              {all.map((device) => (
                <DeviceRow key={device.id} device={device} />
              ))}
              {all.length > 1 ? <Everywhere /> : null}
            </>
          )
        }
      </ReadFrame>
    </div>
  );
}

function DeviceRow({ device }: { device: NamedDevice }) {
  const t = useT();
  const say = useRefusal();
  const toast = useToast();
  const whenOf = useWhen();
  const nameOf = useDeviceName();
  const end = useSignOutDevice();
  const name = nameOf(device);
  const out = async (): Promise<void> => {
    const answer = await end.run(device.id);
    if (answer.kind === 'done') {
      toast.say({ tone: 'success', title: t('me.deviceIsOut', { device: name }) });
    }
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
  };
  const seen = device.isThis
    ? t('me.deviceThis')
    : t('me.deviceSeen', { when: whenOf(device.lastSeenAt) });
  return (
    <SettingRow
      name={name}
      about={device.address === null ? seen : t('me.deviceFrom', { seen, address: device.address })}
    >
      {device.isThis ? null : (
        <Button
          size="sm"
          variant="secondary"
          loading={end.pendingFor(device.id)}
          onClick={() => void out()}
        >
          {t('me.deviceOut')}
        </Button>
      )}
    </SettingRow>
  );
}

function Everywhere() {
  const t = useT();
  const { leave } = useLeave();
  const { signOutEverywhere, pending } = useSignOut();
  const [isAsked, setAsked] = useState(false);
  return (
    <div className="pt-(--sp-6)">
      <Button
        variant="secondary"
        tone="danger"
        loading={pending}
        onClick={() => leave(() => setAsked(true))}
      >
        {t('me.everywhere')}
      </Button>
      <ConfirmDialog
        open={isAsked}
        title={t('me.everywhereAsk')}
        body={t('me.everywhereWhat')}
        confirm={t('me.everywhere')}
        cancel={t('me.cancel')}
        onCancel={() => setAsked(false)}
        onConfirm={() => {
          setAsked(false);
          signOutEverywhere();
        }}
      />
    </div>
  );
}
