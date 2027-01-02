import type {
  DealRead,
  DesignRead,
  DesignSignStand,
  MemberRef,
  PersonRead,
  SignAsk,
} from '@raylinea/contracts';
import type { DesignStands, DesignWhole } from '@raylinea/studio-server/studio';
import type { PeopleRefs } from './reads.repository';

/** A person of the studio by the product's own id. */
type Named = (person: MemberRef) => PersonRead;
const namedBy =
  (refs: PeopleRefs): Named =>
  ({ userId, name }) => ({ ref: refs.get(userId) ?? null, name });

/** A design as the deal's read lists it. */
export function listedDesign(stands: DesignStands, refs: PeopleRefs): DealRead['designs'][number] {
  const { steel, electric } = stands.signs.signs;
  return {
    ...sharedOf(stands, namedBy(refs)),
    stage: stands.stage.stage,
    signs: { steel: steel.state, electric: electric.state },
  };
}

/** A design whole, as its own read says it. */
export function wholeDesign(whole: DesignWhole, refs: PeopleRefs): Omit<DesignRead, 'readAt'> {
  const named = namedBy(refs);
  const { stage, construction, changes } = whole.stage;
  const { steel, electric } = whole.signs.signs;
  return {
    ...sharedOf(whole, named),
    stage: { stage, construction, siteChanges: changes },
    signs: { steel: signOf(steel, named), electric: signOf(electric, named) },
    versions: whole.versions.map(({ version, madeAt, by }) => ({
      ...{ version, by: named(by) },
      madeAt: madeAt.toISOString(),
    })),
    version: whole.version,
    papers: whole.papers.map(({ madeAt, ...paper }) => ({
      ...paper,
      madeAt: madeAt.toISOString(),
    })),
  };
}

function sharedOf({ design, signs }: DesignStands, named: Named) {
  const { id, ordinal, mount, size, picture, recommended, updatedAt } = design;
  return {
    ...{ id, mount, recommended, updatedAt },
    number: ordinal,
    size: size ?? null,
    picture: picture ?? null,
    signAsked: signs.ask && askOf(signs.ask, named),
  };
}

const askOf = ({ to, by, at, note }: SignAsk, named: Named) => ({
  ...{ at, note },
  to: named(to),
  by: named(by),
});

function signOf({ state, line, changes }: DesignSignStand, named: Named) {
  return { state, changes, line: line && lineOf(line, named) };
}

function lineOf(line: NonNullable<DesignSignStand['line']>, named: Named) {
  const { decision, at, version, signer, note, papers, sentTo } = line;
  return {
    ...{ decision, at, version, signer, note, papers },
    by: named(line.by),
    sentTo: sentTo && named(sentTo),
  };
}
