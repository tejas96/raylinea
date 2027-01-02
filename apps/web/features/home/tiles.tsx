'use client';
import { useKnownMe, useTaskPeople } from '@raylinea/data/react';
import type { Right } from '@raylinea/domain';
import { PeopleList, Text } from '@raylinea/ui';
import type { ComponentType } from 'react';
import { useFaces, useGo } from '../shared';
import { LateCalls } from './LateCalls';
import { useT } from './words';

interface HomeTile {
  readonly key: string;
  /** Who sees it. */
  readonly right: Right;
  /** Draws nothing while it has nothing to say. */
  readonly Tile: ComponentType;
}

/** As many as fit beside the day without a list of their own. */
const MOST_PEOPLE = 5;

/** Who of the team has something late or for today, the most first. */
function TeamToday() {
  const t = useT();
  const go = useGo();
  const people = useTaskPeople({ enabled: true });
  const me = useKnownMe()?.member?.id;
  const all = people.kind === 'ready' ? people.value : [];
  // One's own day stands on the page already.
  const shown = all.some(({ member }) => member.id !== me) ? all.slice(0, MOST_PEOPLE) : [];
  const faceOf = useFaces(shown.map(({ member }) => member));
  if (shown.length === 0) return null;
  return (
    <section className="flex flex-col gap-(--sp-2)">
      <Text as="h2" variant="heading">
        {t('home.team')}
      </Text>
      <PeopleList
        label={t('home.team')}
        people={shown.map(({ member, late, today }) => {
          const href = `/tasks?view=team&assigneeId=${member.id}`;
          return {
            key: member.id,
            ...faceOf(member),
            said: late > 0 ? t('home.teamLate', { late, today }) : t('home.teamToday', { today }),
            isLate: late > 0,
            open: { href, onOpen: () => go(href) },
          };
        })}
      />
    </section>
  );
}

/**
 * **What may stand beside the day**, in this order, and at most three in all: a part of the product adds
 * its line here. Nothing is shown that has no data, and no figure that nobody acts on.
 */
export const homeTiles: readonly HomeTile[] = [
  { key: 'team', right: 'task.seeTeam', Tile: TeamToday },
  { key: 'lateCalls', right: 'lead.seeAll', Tile: LateCalls },
];
