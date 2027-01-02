'use client';
import type { Me } from '@raylinea/contracts';
import { useChangePhoto } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Avatar, Button, Dialog, hueOf, SettingRow, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { Failure, FileSend, useRefusal } from '../../shared';
import { usePicture } from '../../shell';

const FACE = 64;

/** The face beside everything a person does, and how another one comes in. */
export function PhotoRow({ me }: { me: Me }) {
  const t = useT();
  const say = useRefusal();
  const toast = useToast();
  const change = useChangePhoto();
  const photoId = me.member?.photoFileId ?? null;
  const photo = usePicture(photoId);
  const [isOpen, setOpen] = useState(false);
  /** Sent and not chosen yet: the person sees it first as the others will. */
  const [next, setNext] = useState<string | null>(null);
  const open = (isOpening: boolean) => {
    setOpen(isOpening);
    setNext(null);
  };
  const set = async (fileId: string | null): Promise<void> => {
    const answer = await change.run(fileId);
    if (answer.kind === 'done') {
      open(false);
      const title = fileId === null ? t('me.photoGone') : t('me.photoDone');
      toast.say({ tone: 'success', title });
    } else if (answer.kind === 'failed' && !isOpen) {
      toast.say({ tone: 'danger', title: say(answer.error) });
    }
  };
  return (
    <SettingRow
      name={t('me.photo')}
      about={t('me.photoWhat', { company: me.company?.name ?? '' })}
      mark={
        <Avatar
          size={FACE}
          name={me.person.name}
          hue={hueOf(me.member?.id ?? me.person.id)}
          photo={photo}
        />
      }
    >
      {photoId === null ? null : (
        <Button
          size="sm"
          variant="ghost"
          loading={change.pending && !isOpen}
          onClick={() => void set(null)}
        >
          {t('me.photoRemove')}
        </Button>
      )}
      <Button size="sm" variant="secondary" onClick={() => open(true)}>
        {photoId === null ? t('me.photoAdd') : t('me.photoChange')}
      </Button>
      <Dialog open={isOpen} onClose={() => open(false)} title={t('me.photoNew')}>
        <div className="flex flex-col gap-(--sp-3)">
          {next === null ? (
            <FileSend
              kind="photo"
              label={t('me.photo')}
              kinds={t('me.photoKinds')}
              most={1}
              onSent={({ id }) => setNext(id)}
            />
          ) : (
            <Preview
              id={next}
              me={me}
              isOut={change.pending}
              onUse={() => void set(next)}
              onOther={() => setNext(null)}
            />
          )}
          <Failure of={change.failure} />
        </div>
      </Dialog>
    </SettingRow>
  );
}

interface PreviewProps {
  readonly id: string;
  readonly me: Me;
  readonly isOut: boolean;
  readonly onUse: () => void;
  readonly onOther: () => void;
}

const IN_A_LIST = 40;
const IN_THE_MENU = 24;
const SIZES = [FACE, IN_A_LIST, IN_THE_MENU] as const;

/** The photo in the sizes it is shown in: a face that is too small to know shows here. */
function Preview({ id, me, isOut, onUse, onOther }: PreviewProps) {
  const t = useT();
  const photo = usePicture(id);
  return (
    <>
      <div className="flex items-center gap-(--sp-4)">
        {SIZES.map((size) => (
          <Avatar
            key={size}
            size={size}
            name={me.person.name}
            hue={hueOf(me.member?.id ?? me.person.id)}
            photo={photo}
          />
        ))}
      </div>
      <div className="flex flex-wrap justify-end gap-(--sp-2)">
        <Button variant="ghost" disabled={isOut} onClick={onOther}>
          {t('me.photoOther')}
        </Button>
        <Button loading={isOut} onClick={onUse}>
          {t('me.photoUse')}
        </Button>
      </div>
    </>
  );
}
