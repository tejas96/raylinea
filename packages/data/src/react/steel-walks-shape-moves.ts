import {
  type GroundPoint,
  type StudioDocument,
  type WalkId,
  walkChanged,
  walkCornerAdded,
  walkPointMoved,
  walkRemoved,
  walkSplit,
  walkSplitAt,
} from '@raylinea/domain';
import { edgeChanged, endChanged, lifelineSet, pathChanged } from './steel-walks-changes';
import { lineKeys } from './steel-walks-line';
import type { WalksMovesContext } from './steel-walks-page';
import type { WalksMoves, WalksSheet } from './steel-walks-view';

/** One walkway's path changed, its lifeline laid again along it. */
const alone = (
  document: StudioDocument,
  id: WalkId,
  change: (now: StudioDocument) => StudioDocument | null,
) =>
  pathChanged(document, id, (now) => {
    const next = change(now);
    return next === null ? null : { document: next, walks: [id] };
  });

/** A point of a walkway pulled to a new place. */
const moved = (document: StudioDocument, id: WalkId, index: number, to: GroundPoint) =>
  alone(document, id, (now) => walkPointMoved(now, id, index, to));

/**
 * A walkway's path by hand, and the line at the top: a point pressed, pulled and let go
 * (one Undo), or put back; a corner added; a split with its piece; the walkway taken away with its
 * lifeline; *Add a rail* and × on the line, for every walkway it names. A lifeline moves with every
 * change of the path.
 */
export function walkShapeMovesOf(
  c: WalksMovesContext,
  sheetWalk: WalkId | null,
  toSheet: (sheet: WalksSheet | null) => void,
): Pick<
  WalksMoves,
  | 'press'
  | 'pull'
  | 'letGo'
  | 'putBack'
  | 'pointTo'
  | 'cornerAdd'
  | 'split'
  | 'piece'
  | 'remove'
  | 'addRail'
  | 'hideLine'
> {
  const walks = c.document?.steel?.walks ?? [];
  return {
    // A corner pressed is where a split would cut, until a tap points elsewhere.
    press: (index) => {
      const corner = walks.find((one) => one.id === sheetWalk)?.line[index];
      c.set((page) => ({ ...page, at: index, cut: corner ?? page.cut }));
    },
    pull: (index, to) => {
      c.pulled.current = { index, to };
      c.set((page) => ({ ...page, at: index, pulling: { index, to } }));
    },
    letGo: () => {
      // Read at the moment of letting go, never a render behind: a quick flick saves its last point.
      const pulling = c.pulled.current;
      c.pulled.current = null;
      c.set((page) => ({ ...page, pulling: null }));
      if (pulling === null || sheetWalk === null) return;
      c.commit((now) => moved(now, sheetWalk, pulling.index, pulling.to));
    },
    putBack: () => {
      c.pulled.current = null;
      c.set((page) => ({ ...page, pulling: null }));
    },
    pointTo: (index, to) => {
      if (sheetWalk !== null) c.commit((now) => moved(now, sheetWalk, index, to));
    },
    cornerAdd: () => {
      if (sheetWalk === null) return;
      const walk = walks.find((one) => one.id === sheetWalk);
      if (walk === undefined) return;
      const after = Math.min(Math.max(0, c.page.at ?? 0), walk.line.length - 2);
      c.commit((now) => alone(now, sheetWalk, (on) => walkCornerAdded(on, sheetWalk, after)));
    },
    split: (on) => c.set((page) => ({ ...page, splitting: on })),
    // Cut where the person pointed; a point it cannot be cut at offers no piece, so none comes here.
    piece: (piece) => {
      const cut = c.page.cut;
      const walk = walks.find((one) => one.id === sheetWalk);
      if (sheetWalk === null || cut === null || walk === undefined) return;
      if ('refused' in walkSplitAt(walk, cut, walks)) return;
      c.commit((now) =>
        pathChanged(now, sheetWalk, (on) => {
          const split = walkSplit(on, sheetWalk, cut, piece);
          // Refused only where the design changed under the sheet: nothing to do, nothing said.
          if ('refused' in split) return { document: on, walks: [sheetWalk] };
          const walks = split.id === null ? [sheetWalk] : [sheetWalk, split.id];
          return { document: split.document, walks };
        }),
      );
      c.set((page) => ({ ...page, splitting: false, cut: null }));
    },
    remove: () => {
      if (sheetWalk === null) return;
      const done = c.commit((now) => {
        const freed = lifelineSet(now, sheetWalk, false) ?? now;
        return walkRemoved(freed, sheetWalk);
      });
      if (done) toSheet({ kind: 'offers' });
    },
    // Every side the line names gets its rail in one change: one Undo.
    addRail: () => {
      const line = c.line;
      if (line?.kind !== 'no_rail') return;
      c.commit((now) =>
        line.sides.reduce<StudioDocument | null>(
          (doc, { walk, side }) =>
            doc === null
              ? null
              : walkChanged(doc, walk, (one) =>
                  side === 'left' || side === 'right'
                    ? edgeChanged(one, side, 'rail')
                    : endChanged(one, side, true),
                ),
          now,
        ),
      );
    },
    hideLine: () => {
      const line = c.line;
      if (line === null) return;
      const keys = lineKeys(line);
      if (keys.length > 0)
        c.set((page) => ({ ...page, hidden: new Set([...page.hidden, ...keys]) }));
    },
  };
}
