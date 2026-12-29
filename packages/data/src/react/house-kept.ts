import type { HouseWanted, StudioDocument } from '@raylinea/domain';
import type { FileRepository } from '../file/repository';
import type { DesignProposalRepository } from '../studio/design-proposal-repository';
import { type HouseShots, type HouseShutter, shotsStored } from './use-house-camera';
import type { ReadHouseSun } from './use-house-sun';

/** What an answer says it wants; an api of before says nothing of what it does not know. */
export const wantedOf = (said: {
  readonly houseWantedFor?: string | null | undefined;
  readonly sunWantedFor?: string | null | undefined;
}): HouseWanted => ({
  houseWantedFor: said.houseWantedFor ?? null,
  sunWantedFor: said.sunWantedFor ?? null,
});

export const wantsAny = ({ houseWantedFor, sunWantedFor }: HouseWanted): boolean =>
  houseWantedFor !== null || sunWantedFor !== null;

interface Keeping {
  readonly designId: string;
  /** What stood drawn at the press: that version of the design. */
  readonly drawn: StudioDocument;
  /** Changed since, the 3D is of another version, and what a version keeps is its own for good. */
  readonly isOfIt: () => boolean;
  readonly file: Pick<FileRepository, 'store'>;
  readonly designProposal: Pick<DesignProposalRepository, 'keepHouse' | 'keepSun'>;
  readonly sunOf: ReadHouseSun;
}

/**
 * The house pictured and kept, and then the sun on its panels: the one never waits for the other to be stored, and what
 * goes wrong with one leaves the other as it is.
 */
export async function houseKept(
  camera: HouseShutter,
  { houseWantedFor, sunWantedFor }: HouseWanted,
  { designId, drawn, isOfIt, file, designProposal, sunOf }: Keeping,
): Promise<void> {
  /** What was made of the drawing is of that version: an Undo may come while the house is pictured. */
  const ofIt = <Made>(made: Made): Made => {
    if (!isOfIt()) throw new Error('The design changed while its house was pictured.');
    return made;
  };
  const taken: Promise<HouseShots | null> =
    houseWantedFor === null ? Promise.resolve(null) : camera.house().then(ofIt);
  const house = async () => {
    const shots = await taken;
    if (shots === null || houseWantedFor === null) return;
    const files = await shotsStored(file, designId, shots);
    await designProposal.keepHouse(designId, houseWantedFor, {
      files,
      googleMap: shots.googleMap,
    });
  };
  const sun = async () => {
    if (sunWantedFor === null) return;
    // It is worked out while the house is pictured; the camera takes one after the other.
    const [read] = await Promise.all([sunOf(drawn), taken.catch(() => null)]);
    if (read === null) throw new Error('The sun on the panels was not worked out.');
    const shots = ofIt(await camera.sun(ofIt(read)));
    const files = await shotsStored(file, designId, shots);
    await designProposal.keepSun(designId, sunWantedFor, {
      facts: { ...read.facts, from: [...read.facts.from] },
      ...{ files, googleMap: shots.googleMap },
    });
  };
  const ended = await Promise.allSettled([house(), sun()]);
  const failed = ended.flatMap((one) => (one.status === 'rejected' ? [one.reason] : []));
  if (failed.length > 0) throw new AggregateError(failed, 'The house is not all kept.');
}
