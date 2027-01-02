'use client';
import type { Role } from '@raylinea/contracts';
import { type RoleForm, rightNamed, type TurnedAlong, useRoleRights } from '@raylinea/data/react';
import type { Right } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { Accordion, CheckboxGroup, useToast } from '@raylinea/ui';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useRoleName } from '../../shared';
import { GivesTo } from './GivesTo';
import { NeedsAsk } from './NeedsAsk';
import { useAlongSaid } from './use-along-said';

interface RightTicksProps {
  readonly role: Role;
  readonly roles: readonly Role[];
  readonly value: RoleForm;
  readonly set: (part: Partial<RoleForm>) => void;
}

interface Asking {
  readonly right: Right;
  readonly needs: TurnedAlong;
}

/** Every right and every page with its tick. What turns along with one is asked about, or said. */
export function RightTicks({ role, roles, value, set }: RightTicksProps) {
  const t = useT();
  const toast = useToast();
  const roleName = useRoleName();
  const said = useAlongSaid();
  const box = useRef<HTMLDivElement>(null);
  const { groups, pages, missingFor, give, take, turnPage } = useRoleRights(
    value,
    role.preset,
    set,
  );
  const [asking, setAsking] = useState<Asking | null>(null);
  const asked = rightNamed(useSearchParams().get('right'));
  const sought = groups.find(({ rights }) => rights.some(({ right }) => right === asked))?.group;

  useEffect(() => {
    if (asked === null) return;
    const tick = box.current?.querySelector<HTMLElement>(`[data-choice="${asked}"]`);
    tick?.scrollIntoView({ block: 'center' });
    tick?.focus({ preventScroll: true });
  }, [asked]);

  const tellGone = (along: TurnedAlong, before: Pick<RoleForm, 'rights' | 'pages'>) => {
    if (along.rights.length === 0) return;
    toast.say({
      tone: 'info',
      title: t('roles.wentToo'),
      message: t('roles.wentWhat', { names: said(along) }),
      act: { label: t('save.undo'), onPress: () => set(before) },
    });
  };
  const press = (right: Right, isOn: boolean) => {
    const before = { rights: value.rights, pages: value.pages };
    if (isOn) return tellGone(take(right), before);
    const needs = missingFor(right);
    if (needs.rights.length + needs.pages.length === 0) give(right);
    else setAsking({ right, needs });
  };
  const reasonOf = (why: 'byRole' | 'beyond' | null) => {
    if (why === null) return undefined;
    return why === 'beyond'
      ? t('roles.beyond')
      : t('roles.lockedByRole', { role: roleName({ ...role, name: null }) });
  };

  return (
    <div ref={box} className="flex flex-col gap-(--sp-12)">
      <Accordion
        startOpen={sought === undefined ? undefined : [sought]}
        rows={groups.map(({ group, rights }) => ({
          key: group,
          title: t(`rightGroup.${group}`),
          fact: t('roles.ofAll', {
            count: rights.filter(({ isOn }) => isOn).length,
            all: rights.length,
          }),
          body: (
            <div className="flex flex-col gap-(--sp-6)">
              <CheckboxGroup
                label={t(`rightGroup.${group}`)}
                value={rights.filter(({ isOn }) => isOn).map(({ right }) => right)}
                onChange={(next) => {
                  const turned = rights.find(({ right, isOn }) => next.includes(right) !== isOn);
                  if (turned !== undefined) press(turned.right, turned.isOn);
                }}
                options={rights.map(({ right, needs, whyNot }) => ({
                  value: right,
                  label: t(`right.${right}`),
                  about:
                    needs.length === 0
                      ? undefined
                      : t('roles.needs', { rights: said({ rights: needs, pages: [] }) }),
                  disabled: whyNot !== null,
                  disabledReason: reasonOf(whyNot),
                }))}
              />
              {group === 'tasks' && value.rights['task.give'] === true ? (
                <GivesTo
                  roles={roles}
                  value={value.givesTo}
                  onChange={(givesTo) => set({ givesTo })}
                />
              ) : null}
            </div>
          ),
        }))}
      />
      <Accordion
        rows={[
          {
            key: 'pages',
            title: t('roles.pages'),
            fact: t('roles.ofAll', {
              count: pages.filter(({ isHidden }) => !isHidden).length,
              all: pages.length,
            }),
            body: (
              <CheckboxGroup
                label={t('roles.pages')}
                helper={t('roles.pagesWhat')}
                value={pages.filter(({ isHidden }) => !isHidden).map(({ page }) => page)}
                onChange={(next) => {
                  const turned = pages.find(
                    ({ page, isHidden }) => next.includes(page) === isHidden,
                  );
                  const before = { rights: value.rights, pages: value.pages };
                  if (turned !== undefined) tellGone(turnPage(turned.page), before);
                }}
                options={pages.map(({ page }) => ({ value: page, label: t(`page.${page}`) }))}
              />
            ),
          },
        ]}
      />
      <NeedsAsk
        right={asking?.right ?? null}
        needs={asking === null ? null : said(asking.needs)}
        onClose={() => setAsking(null)}
        onYes={() => {
          if (asking !== null) give(asking.right, asking.needs);
          setAsking(null);
        }}
      />
    </div>
  );
}
