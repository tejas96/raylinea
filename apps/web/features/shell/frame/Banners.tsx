'use client';
import type { Me, TranslatedText } from '@raylinea/contracts';
import {
  type Action,
  useAccess,
  useIsOnline,
  useKeepAccount,
  useKeepCompany,
  useStopActing,
} from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import { Banner, Button, useFormat, useToast } from '@raylinea/ui';
import { useLeave, useRefusal, useRoleName } from '../../shared';
import { Newer } from './Newer';

/** What stands over every page until it is settled. Most days there is none of it, and no room for it. */
export function Banners({ me }: { me: Me }) {
  return (
    <div className="flex flex-col gap-(--sp-2) not-empty:has-[[data-slot=banner]]:pb-(--sp-6)">
      <Acting me={me} />
      <Offline />
      <Newer />
      <CompanyDeletion me={me} />
      <AccountDeletion me={me} />
    </div>
  );
}

/** One press that settles a banner, and what is said when it is done or refused. */
function useSettle(call: Action<undefined, unknown>, done?: TranslatedText): () => void {
  const say = useRefusal();
  const toast = useToast();
  const settle = async (): Promise<void> => {
    const answer = await call.run(undefined);
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    if (answer.kind === 'done' && done !== undefined) toast.say({ tone: 'success', title: done });
  };
  return () => void settle();
}

/** Somebody works as a teammate, or only looks at the app as another person or a role sees it. */
function Acting({ me }: { me: Me }) {
  const t = useT();
  const roleName = useRoleName();
  const stop = useStopActing();
  const stopNow = useSettle(stop);
  const { leave } = useLeave();
  const { looking, actingName, member } = me;
  const name = member?.name ?? '';
  const seen =
    looking?.kind === 'role' && member !== null
      ? t('shell.lookingRole', { role: roleName(member.role) })
      : t('shell.lookingPerson', { name });
  return (
    <Banner
      open={actingName !== null || looking !== null}
      tone="warning"
      title={looking === null ? t('shell.actingTitle', { name }) : seen}
      message={
        looking === null ? t('shell.actingWhat', { who: actingName ?? '' }) : t('shell.lookingWhat')
      }
      act={
        <Button size="sm" variant="secondary" loading={stop.pending} onClick={() => leave(stopNow)}>
          {t('shell.stopActing')}
        </Button>
      }
    />
  );
}

function Offline() {
  const t = useT();
  const isOnline = useIsOnline();
  return (
    <Banner
      open={!isOnline}
      tone="warning"
      title={t('shell.offline')}
      message={t('shell.offlineWhat')}
    />
  );
}

/** Everybody in the company knows that it ends, and who can change the company can stop it. */
function CompanyDeletion({ me }: { me: Me }) {
  const t = useT();
  const format = useFormat();
  const { can } = useAccess();
  const keep = useKeepCompany();
  const keepNow = useSettle(keep, t('shell.companyKept'));
  const deletesAt = me.company?.deletesAt ?? null;
  const day = deletesAt === null ? '' : format.date(deletesAt);
  return (
    <Banner
      open={deletesAt !== null}
      tone="warning"
      title={t('shell.companyDeletion', { company: me.company?.name ?? '', day })}
      message={t('shell.companyDeletionWhat')}
      act={
        can('company.edit') ? (
          <Button size="sm" variant="secondary" loading={keep.pending} onClick={keepNow}>
            {t('shell.keepCompany')}
          </Button>
        ) : undefined
      }
    />
  );
}

function AccountDeletion({ me }: { me: Me }) {
  const t = useT();
  const format = useFormat();
  const keep = useKeepAccount();
  const keepNow = useSettle(keep, t('me.kept'));
  const { deletesAt } = me.person;
  return (
    <Banner
      open={deletesAt !== null}
      tone="warning"
      title={t('shell.deletionTitle', { day: deletesAt === null ? '' : format.date(deletesAt) })}
      act={
        <Button size="sm" variant="secondary" loading={keep.pending} onClick={keepNow}>
          {t('shell.keepAccount')}
        </Button>
      }
    />
  );
}
