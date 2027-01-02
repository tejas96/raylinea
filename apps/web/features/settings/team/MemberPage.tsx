'use client';
import type { Member } from '@raylinea/contracts';
import { useAccess, useKnownMe, useMember, useMemberActs, useRoles } from '@raylinea/data/react';
import { useT } from '@raylinea/i18n/react';
import {
  Avatar,
  Banner,
  Button,
  PageHead,
  ReadFrame,
  Select,
  SettingRow,
  Text,
  useFormat,
  useToast,
} from '@raylinea/ui';
import {
  AppLink,
  PageMessage,
  RecordHistory,
  useCopy,
  useFaces,
  useGo,
  useMoment,
  useRefusal,
  useRoleAbout,
  useRoleName,
  useSayFailure,
  useSeeAs,
} from '../../shared';
import { useOpened } from '../opened';
import { MemberAccess } from './MemberAccess';
import { MemberLogin } from './MemberLogin';

const FACE = 64;

/** One person of the team: who they are, what they may do, and how they get in. */
export function MemberPage({ id }: { id: string }) {
  const t = useT();
  const go = useGo();
  const member = useMember(id);
  if (member.kind === 'failed' && member.failure === 'gone') {
    return (
      <PageMessage
        glyph="user"
        title={t('team.gone')}
        message={t('team.goneWhat')}
        act={<Button onClick={() => go('/settings/team')}>{t('team.toAll')}</Button>}
      />
    );
  }
  return (
    <div className="flex flex-col">
      <ReadFrame read={member} isNone={() => false} empty={null} failed={t('list.failed')}>
        {(value) => (value === null ? null : <Opened member={value} />)}
      </ReadFrame>
    </div>
  );
}

function Opened({ member }: { member: Member }) {
  const t = useT();
  const format = useFormat();
  const { dayOf, momentOf } = useMoment();
  const { can } = useAccess();
  const faceOf = useFaces([member]);
  const { id, name, isOn, isErased, email, phoneE164, joinedAt, lastSeenAt, showsLastSeen } =
    member;
  // Not `member.isMe`: that was read before the app was opened as this person.
  const isMe = useKnownMe()?.member?.id === id;
  const mayChange = member.may.change && can('team.manage') && !isMe;
  const copy = useCopy();
  useOpened(name);
  const login = [
    { said: email, name: t('field.email') },
    { said: phoneE164 === null ? null : format.phone(phoneE164), name: t('field.phoneE164') },
  ];
  return (
    <div className="flex flex-col gap-(--sp-12)">
      <div>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-(--sp-4)">
          <Avatar size={FACE} {...faceOf(member)} />
          <PageHead
            title={name}
            lead={
              isOn
                ? showsLastSeen
                  ? t('team.since', {
                      day: dayOf(joinedAt, 'inText'),
                      when:
                        lastSeenAt === null ? t('team.neverSeen') : momentOf(lastSeenAt, 'inText'),
                    })
                  : t('team.sinceOnly', { day: dayOf(joinedAt, 'inText') })
                : t(isErased ? 'team.isErased' : 'team.isOff')
            }
          />
        </div>
        <Waiting member={member} />
        <RoleRow member={member} mayChange={mayChange} />
        {login.map((way) =>
          way.said === null ? null : (
            <SettingRow key={way.name} name={way.name} about={way.said}>
              <Button
                size="sm"
                variant="ghost"
                spokenName={t('copy.of', { name: way.name })}
                onClick={() => copy(way.said ?? '')}
              >
                {t('copy.act')}
              </Button>
            </SettingRow>
          ),
        )}
        {isMe ? (
          <div className="pt-(--sp-4) text-sm">
            <AppLink href="/me">{t('shell.profile')}</AppLink>
          </div>
        ) : null}
        <SeeAs member={member} />
      </div>
      {mayChange && isOn ? <MemberLogin member={member} /> : null}
      {mayChange ? <MemberAccess member={member} /> : null}
      <HandOverHint member={member} />
      {can('log.see') ? (
        <section className="flex flex-col gap-(--sp-4)">
          <Text as="h2" variant="heading">
            {t('history.title')}
          </Text>
          <RecordHistory kind="member" id={id} />
        </section>
      ) : null}
    </div>
  );
}

/** Another company helped the person with a password. Here the door stays shut until one press opens it. */
function Waiting({ member }: { member: Member }) {
  const t = useT();
  const toast = useToast();
  const sayFailure = useSayFailure();
  const { letIn } = useMemberActs();
  const { momentOf } = useMoment();
  const { id, name, waitsSince, isOwner, may } = member;
  if (waitsSince === null) return null;
  const open = async (): Promise<void> => {
    if (sayFailure(await letIn.run(id)))
      toast.say({ tone: 'success', title: t('team.isLetIn', { name }) });
  };
  return (
    <div className="py-(--sp-4)">
      <Banner
        tone="warning"
        title={t('team.waits', { name })}
        message={
          isOwner
            ? t('team.waitsOwner', { name })
            : t('team.waitsWhat', { name, when: momentOf(waitsSince, 'inText') })
        }
        act={
          may.letIn ? (
            <Button size="sm" loading={letIn.pending} onClick={() => void open()}>
              {t('team.letIn')}
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}

/** What the person may do. Another role counts at once. */
function RoleRow({ member, mayChange }: { member: Member; mayChange: boolean }) {
  const t = useT();
  const say = useRefusal();
  const toast = useToast();
  const roleName = useRoleName();
  const aboutOf = useRoleAbout();
  const roles = useRoles();
  const { giveRole } = useMemberActs();
  const give = async (roleId: string, version: number, before: string | null): Promise<void> => {
    const answer = await giveRole.run({ id: member.id, roleId, version });
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    if (answer.kind !== 'done') return;
    const { version: now } = answer.output;
    toast.say({
      tone: 'success',
      title: t('team.roleGiven', { name: member.name }),
      act:
        before === null
          ? undefined
          : { label: t('save.undo'), onPress: () => void give(before, now, null) },
    });
  };
  const isOwn =
    roles.kind === 'ready' &&
    roles.value.find(({ id }) => id === member.role.id)?.isReady === false;
  const about = isOwn
    ? t('roles.madeFrom', { role: roleName({ ...member.role, name: null }) })
    : aboutOf(member.role.preset);
  const all = roles.kind === 'ready' ? roles.value.filter(({ preset }) => preset !== 'owner') : [];
  return (
    <SettingRow name={t('field.role')} about={about}>
      {mayChange && all.length > 0 ? (
        <Select
          ariaLabel={t('field.role')}
          density="functional"
          value={member.role.id}
          onChange={(roleId) => void give(roleId, member.version, member.role.id)}
          options={all.map((role) => ({ value: role.id, label: roleName(role) }))}
        />
      ) : (
        <span className="text-sm">{roleName(member.role)}</span>
      )}
    </SettingRow>
  );
}

/** Only looking changes nothing; working as somebody writes, and the log names who did it. */
function SeeAs({ member }: { member: Member }) {
  const t = useT();
  const { can } = useAccess();
  const { lookAs, actAs, isLooking, isActing } = useSeeAs();
  const isNested = useKnownMe()?.actingName !== null;
  if (!member.isOn || member.isMe || isNested) return null;
  const mayLook = can('role.manage') && !member.isOwner;
  if (!mayLook && !member.may.actAs) return null;
  return (
    <SettingRow
      name={t('team.seeAs')}
      about={member.may.actAs ? t('team.seeAsWhat') : t('shell.lookingWhat')}
    >
      {mayLook ? (
        <Button size="sm" variant="secondary" loading={isLooking} onClick={() => lookAs(member.id)}>
          {t('team.lookAs')}
        </Button>
      ) : null}
      {member.may.actAs ? (
        <Button size="sm" variant="secondary" loading={isActing} onClick={() => actAs(member.id)}>
          {t('team.actAs')}
        </Button>
      ) : null}
    </SettingRow>
  );
}

/** The owner's own page says how the company goes to somebody else. */
function HandOverHint({ member }: { member: Member }) {
  const t = useT();
  return member.isMe && member.isOwner ? (
    <Text color="secondary">{t('team.ownerHint')}</Text>
  ) : null;
}
