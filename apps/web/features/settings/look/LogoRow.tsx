'use client';
import type { CompanyProfile } from '@raylinea/contracts';
import { useChangeCompany } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Button, Dialog, Letterhead, SettingRow, TenantMark, useToast } from '@raylinea/ui';
import { Failure, FileSend, useNewPicture } from '../../shared';
import { usePicture } from '../../shell';

const MARK = 48;

/** The logo, and how another one comes in: it is seen first where it will stand. */
export function LogoRow({ company }: { company: CompanyProfile }) {
  const t = useT();
  const toast = useToast();
  const change = useChangeCompany();
  const { brandName, logoFileId, version } = company;
  const { isOpen, next, setNext, open, close, use } = useNewPicture({
    change,
    set: (fileId) => change.run({ logoFileId: fileId, version }),
    onDone: (fileId) =>
      toast.say({
        tone: 'success',
        title: fileId === null ? t('settings.logoGone') : t('settings.logoDone'),
      }),
  });
  const logo = usePicture(logoFileId);
  return (
    <SettingRow
      name={t('field.logoFileId')}
      about={t('settings.logoWhat')}
      mark={<TenantMark name={brandName} logo={logo} size={MARK} showName={false} />}
    >
      {logoFileId === null ? null : (
        <Button
          size="sm"
          variant="ghost"
          loading={change.pending && !isOpen}
          onClick={() => use(null)}
        >
          {t('me.photoRemove')}
        </Button>
      )}
      <Button size="sm" variant="secondary" onClick={open}>
        {logoFileId === null ? t('settings.logoAdd') : t('me.photoChange')}
      </Button>
      <Dialog open={isOpen} onClose={close} title={t('settings.logoNew')}>
        <div className="flex flex-col gap-(--sp-4)">
          {next === null ? (
            <FileSend
              kind="logo"
              label={t('field.logoFileId')}
              kinds={t('me.photoKinds')}
              most={1}
              onSent={({ id }) => setNext(id)}
            />
          ) : (
            <LogoPreview
              id={next}
              company={company}
              isOut={change.pending}
              onUse={() => use(next)}
              onOther={() => setNext(null)}
            />
          )}
          <Failure of={change.failure} />
        </div>
      </Dialog>
    </SettingRow>
  );
}

interface LogoPreviewProps {
  readonly id: string;
  readonly company: CompanyProfile;
  readonly isOut: boolean;
  readonly onUse: () => void;
  readonly onOther: () => void;
}

/** The logo on paper and small in the menu: both places it will stand in. */
function LogoPreview({ id, company, isOut, onUse, onOther }: LogoPreviewProps) {
  const t = useT();
  const { brandName, colour } = company;
  const logo = usePicture(id);
  return (
    <>
      <Letterhead name={brandName} logo={logo} colour={colour ?? undefined} />
      <TenantMark name={brandName} logo={logo} />
      <div className="flex flex-wrap justify-end gap-(--sp-2)">
        <Button variant="ghost" disabled={isOut} onClick={onOther}>
          {t('settings.logoOther')}
        </Button>
        <Button loading={isOut} onClick={onUse}>
          {t('settings.logoUse')}
        </Button>
      </div>
    </>
  );
}
