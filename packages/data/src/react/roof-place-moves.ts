import {
  type GroundPoint,
  type History,
  type KindLine,
  kindLineOf,
  materialForSite,
  type RoofFacts,
  type RoofStepEvent,
  type RoofStepState,
  roofHeightOf,
  roofStartHeightM,
  SITE_ROOF_HINTS,
  type StudioDocument,
} from '@raylinea/domain';
import {
  handFaceClosed,
  handFaceTurned,
  holeFitOf,
  meetingOf,
  meetingOfRoof,
  outlineJoined,
  roofCutToEdge,
  roofLineEndMoved,
  roofLineFinished,
  roofLineRemoved,
} from '@raylinea/domain/studio-kernel';
import type { RefObject } from 'react';
import { aKey } from '../client/creation-key';
import type { ClosingWith, LineActs, RoofPlaceMoves } from './roof-step-view';

/**
 * A roof's place among the others, asked of the studio's kernel: how a
 * closed roof meets the roofs already standing, and the chips that fix a wrong guess. The roof
 * step decides; this only hands it what the kernel worked out.
 */

/** The placing for a roof closed on a design as it stands. */
export function closingOf(
  facts: RoofFacts,
  /**
   * What the host knows of the site's roof: the first roof starts as it. A hint this studio does
   * not know — a later host's — is none.
   */
  siteRoof: string | null | undefined,
  /** The site's pin: its latitude says which side a face drawn by hand first slopes down to. */
  pin: { readonly latitude: number } | null,
): (document: StudioDocument, faces: number | undefined) => ClosingWith {
  const hint = SITE_ROOF_HINTS.find((known) => known === siteRoof);
  const latitude = pin?.latitude ?? 0;
  // A roof closed takes its place among the others; a face drawn by hand closes onto roof `faces`.
  return (document, faces) =>
    faces === undefined
      ? {
          placing: {
            meet: (corners) => meetingOf(document, corners, facts),
            facts,
            fitHole: holeFitOf,
            ...(hint === undefined ? {} : { siteMaterial: materialForSite(hint) }),
          },
        }
      : { face: (corners) => handFaceClosed(document, faces, corners, facts, latitude) };
}

/** What the kernel works out for lines on a design as it stands: a line finished, taken off, dragged. */
export function lineActsOf(
  facts: RoofFacts,
  pin: { readonly latitude: number } | null,
): (document: StudioDocument) => LineActs {
  const latitude = pin?.latitude ?? 0;
  return (document) => ({
    finish: (roof, line, loose) => roofLineFinished(document, roof, line, loose, facts, latitude),
    removed: ({ roof, line }) => roofLineRemoved(document, roof, line, facts, latitude),
    endMover:
      ({ roof, line, end }) =>
      (to: GroundPoint) =>
        roofLineEndMoved(document, roof, line, end, to, facts, latitude),
    turned: (roof, face) => handFaceTurned(document, roof, face),
  });
}

type Act = (event: RoofStepEvent) => void;

/** Join: the new roof and the roof its line offers, on the one outline they make. */
function join(design: StudioDocument, line: KindLine, facts: RoofFacts, act: Act) {
  const { roof, became } = line;
  if (became.joinWith === null) return;
  const outline = outlineJoined(design, design.roofs[roof]?.corners ?? [], became.joinWith);
  if (outline !== null) act({ kind: 'join', roof, with: became.joinWith, outline, facts });
}

/** Cut to edge: the new roof trimmed to the others' edge, and placed again by how it meets them now. */
function cut(design: StudioDocument, roof: number, facts: RoofFacts, act: Act) {
  const corners = roofCutToEdge(design, roof);
  if (corners === null) return;
  const meeting = meetingOfRoof(design, roof, corners, facts);
  act({ kind: 'cut_to_edge', roof, corners, placing: { meeting, facts, fitHole: holeFitOf } });
}

export function roofPlaceMoves({
  latest,
  step,
  act,
  facts,
}: {
  latest: RefObject<History<StudioDocument> | null>;
  step: RefObject<RoofStepState>;
  act: Act;
  facts: RoofFacts;
}): RoofPlaceMoves {
  return {
    chooseKind: (choice) => {
      const design = latest.current?.present;
      const line = design === undefined ? null : kindLineOf(step.current, design);
      if (design === undefined || line === null) return;
      if (choice !== 'join' && choice !== 'cut_to_edge') {
        act({ kind: 'make', roof: line.roof, into: choice, facts, fitHole: holeFitOf });
        return;
      }
      // Join and Cut to edge act on a roof that stands by itself: a joined one is parted first.
      if (line.joined !== null) return;
      if (choice === 'join') join(design, line, facts, act);
      else cut(design, line.roof, facts, act);
    },
    pickRoof: (index) => {
      const design = latest.current?.present;
      const roof = design?.roofs[index];
      if (design === undefined || roof === undefined) return;
      const metres = roofHeightOf(roof, roofStartHeightM(design, roof, facts)).metres;
      act({ kind: 'pick_roof', roof: index, metres });
    },
    copyRoof: (roof) => {
      const design = latest.current?.present;
      if (design === undefined) return;
      // One new name for the copy and for each roof that goes with it.
      act({ kind: 'copy_roof', roof, ids: design.roofs.map(() => aKey()) });
    },
    deleteRoofAt: (roof) => act({ kind: 'delete_roof', roof, facts }),
  };
}
