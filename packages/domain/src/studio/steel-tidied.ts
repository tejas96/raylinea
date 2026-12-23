import type { StudioDocument } from './document';
import { tidying } from './panels-ride';
import { STEEL_ROWS_MAX, type SteelPergola, type SteelWalk, type StudioSteel } from './steel';

type Tidying = Pick<ReturnType<typeof tidying>, 'only'>;

/**
 * A walkway without its joins to walkways that are gone, and without a wire of its lifeline that is
 * gone: any wire left keeps it tied; with none left, it has no lifeline.
 */
function walkKept(
  walk: SteelWalk,
  walkIds: ReadonlySet<string>,
  lifelines: ReadonlySet<string>,
  { only }: Tidying,
): SteelWalk {
  const { joins, wires, ...rest } = walk;
  const kept = joins === undefined ? undefined : only(joins, (join) => walkIds.has(join.walk));
  const [first, ...more] = wires === undefined ? [] : only(wires, (wire) => lifelines.has(wire));
  return {
    ...rest,
    ...(kept === undefined ? {} : { joins: kept }),
    ...(first === undefined ? {} : { wires: [first, ...more] }),
  };
}

/**
 * The design without what its steel keeps for a row, a roof or a frame that is gone: a
 * save never refuses one, a reader draws none, and the next change drops it here. A row's steel goes
 * with its frame. With its panel row gone it stays, kept and not drawn, until the Structure step names
 * it ("A row is gone with its panels") and its answer drops it (`steelAwaySeenEvery`) — a row nobody
 * changed by hand only while steel still stands on some row: with none left, the steel starts again.
 * Rows kept so leave room for steel on every panel row under the most rows a change may hold: past
 * it, the later of them go, the rows a hand changed kept first. A floor and a walkway go with their
 * roof; a pergola keeps the rows that stand, and goes with the last of them. A walkway forgets a join
 * to one that is gone, and a lifeline or a wire that is gone. The frames stay: they are the person's
 * choice. The very same design when there is nothing to drop.
 */
export function steelTidied(document: StudioDocument): StudioDocument {
  const { steel } = document;
  if (steel === undefined) return document;
  const roofs = new Set(document.roofs.map((roof) => roof.id));
  const rows = new Set((document.panels?.rows ?? []).map((row) => row.id));
  const frames = new Set<string>(steel.frames.map((frame) => frame.id));
  const lifelines = new Set((document.panels?.safety.lines ?? []).map((line) => line.id));
  const { only, dropped } = tidying();
  const walks = only(steel.walks, (walk) => roofs.has(walk.on));
  const walkIds = new Set<string>(walks.map((walk) => walk.id));
  const walkTidied = (walk: SteelWalk) => walkKept(walk, walkIds, lifelines, { only });
  const pergolaTidied = (pergola: SteelPergola): SteelPergola => ({
    ...pergola,
    rows: only(pergola.rows, (row) => rows.has(row)),
  });
  const framed = only(steel.rows, (row) => frames.has(row.frame));
  const gone = framed.filter((row) => !rows.has(row.row));
  const stands = gone.length < framed.length;
  const keptGone = new Set(
    [
      ...gone.filter((row) => row.hand !== undefined),
      ...(stands ? gone.filter((row) => row.hand === undefined) : []),
    ].slice(0, Math.max(0, STEEL_ROWS_MAX - rows.size)),
  );
  const steelRows = only(framed, (row) => rows.has(row.row) || keptGone.has(row));
  const kept: StudioSteel = {
    ...steel,
    rows: steelRows,
    floors: only(steel.floors, (floor) => roofs.has(floor.on)),
    walks: walks.map(walkTidied),
    // A mark goes only with its row: a row moved keeps it, and asks again (`steelRowsByEngineer`).
    ...(steel.byEngineer === undefined
      ? {}
      : { byEngineer: only(steel.byEngineer, (mark) => rows.has(mark.row)) }),
    ...(steel.pergolas === undefined
      ? {}
      : {
          pergolas: only(steel.pergolas.map(pergolaTidied), (pergola) => pergola.rows.length > 0),
        }),
  };
  return dropped() ? { ...document, steel: kept } : document;
}
