'use client';
import { type NamedDevice, useDevices, useSignOutDevice } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, ConfirmDialog, FirstPage, PageHead, ReadFrame, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { DeviceRow, useDeviceName, useLeave, useRefusal, useSignOut } from '../../shared';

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
                <OwnDevice key={device.id} device={device} />
              ))}
              {all.length === 1 ? <FirstPage sentence={t('me.devicesOne')} /> : <Everywhere />}
            </>
          )
        }
      </ReadFrame>
    </div>
  );
}

function OwnDevice({ device }: { device: NamedDevice }) {
  const say = useRefusal();
  const toast = useToast();
  const t = useT();
  const nameOf = useDeviceName();
  const end = useSignOutDevice();
  const out = async (): Promise<void> => {
    const answer = await end.run(device.id);
    if (answer.kind === 'done') {
      toast.say({ tone: 'success', title: t('me.deviceIsOut', { device: nameOf(device) }) });
    }
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
  };
  return <DeviceRow device={device} isOut={end.pendingFor(device.id)} onOut={() => void out()} />;
}

function Everywhere() {
  const t = useT();
  const { leave } = useLeave();
  const { signOutEverywhere, pending } = useSignOut();
  const [isAsked, setAsked] = useState(false);
  return (
    <div className="pt-(--sp-6)">
      <Button variant="secondary" tone="danger" loading={pending} onClick={() => setAsked(true)}>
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
          leave(signOutEverywhere);
        }}
      />
    </div>
  );
}
