import { type HouseWanted, house3dPlaceOf, type StudioDocument } from '@raylinea/domain';
import type { FileRepository } from '../file/repository';
import type { DesignProposalRepository } from '../studio/design-proposal-repository';
import { type HouseShots, type HouseShutter, shotsStored } from './use-house-camera';
import type { ReadHouseSun } from './use-house-sun';

/** What an answer says it wants; an api of before says nothing of what it does not know. */
export const wantedOf = (
  said: {
    readonly [Of in keyof HouseWanted]?: string | null | undefined;
  },
): HouseWanted => ({
  houseWantedFor: said.houseWantedFor ?? null,
  sunWantedFor: said.sunWantedFor ?? null,
  house3dWantedFor: said.house3dWantedFor ?? null,
});

interface Keeping {
  readonly designId: string;
  /** What stood drawn at the press: that version of the design. */
  readonly drawn: StudioDocument;
  /** Changed since, the 3D is of another version, and what a version keeps is its own for good. */
  readonly isOfIt: () => boolean;
  readonly file: Pick<FileRepository, 'store'>;
  readonly designProposal: Pick<DesignProposalRepository, 'keepHouse' | 'keepSun' | 'keepHouse3d'>;
  readonly sunOf: ReadHouseSun;
}

/**
 * The house pictured and kept, and then the sun on its panels, and its 3D: none waits for another to be stored, and what
 * goes wrong with one leaves the others as they are.
 */
export async function houseKept(
  camera: HouseShutter,
  { houseWantedFor, sunWantedFor, house3dWantedFor }: HouseWanted,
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
  const sunRead = sunWantedFor === null && house3dWantedFor === null ? null : sunOf(drawn);
  /** Worked out once for the two that need it, while the house is pictured: the camera takes one after the other. */
  const sunNow = async () => {
    const [read] = await Promise.all([sunRead, taken.catch(() => null)]);
    return read;
  };
  const sun = async () => {
    if (sunWantedFor === null) return;
    const read = (await sunNow())?.sun ?? null;
    // A place that has a day with next to no sun has no such page.
    if (read === null) return;
    const shots = ofIt(await camera.sun(ofIt(read)));
    const files = await shotsStored(file, designId, shots);
    await designProposal.keepSun(designId, sunWantedFor, {
      facts: { ...read.facts, from: [...read.facts.from] },
      ...{ files, googleMap: shots.googleMap },
    });
  };
  const turned = async () => {
    if (house3dWantedFor === null) return;
    const read = await sunNow();
    if (read === null) return;
    const made = ofIt(
      await camera.house3d(
        ofIt({
          // A place with next to no sun has none worked out: its house turns with no shade of what the scan sees.
          scan: read.sun?.scan ?? null,
          place: house3dPlaceOf(read.place),
          timeZone: read.timeZone,
        }),
      ),
    );
    const files = await shotsStored(file, designId, made);
    await designProposal.keepHouse3d(designId, house3dWantedFor, {
      files,
      googleMap: made.googleMap,
    });
  };
  const ended = await Promise.allSettled([house(), sun(), turned()]);
  const failed = ended.flatMap((one) => (one.status === 'rejected' ? [one.reason] : []));
  if (failed.length > 0) throw new AggregateError(failed, 'The house is not all kept.');
}
