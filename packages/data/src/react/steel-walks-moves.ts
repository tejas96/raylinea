import {
  type GroundPoint,
  historyWithWalksPutOff,
  type SteelUse,
  type SteelWalk,
  type StudioDocument,
  steelUseSet,
  type WalkId,
  walkNearestOn,
  walksAdded,
  walksChanged,
  walksJoined,
} from '@raylinea/domain';
import { walkOwnOf } from './steel-own-size';
import {
  changedBy,
  edgeChanged,
  endChanged,
  fixChanged,
  heightChanged,
  kindChanged,
  lifelineSet,
  startApplied,
  upChanged,
  walkUpFactsOf,
  widthChanged,
} from './steel-walks-changes';
import {
  PICK_M,
  roofTapped,
  type WalksMovesContext,
  walkPointed,
  walkTapped,
} from './steel-walks-page';
import { walkShapeMovesOf } from './steel-walks-shape-moves';
import type { WalksMoves, WalksSheet } from './steel-walks-view';

export { WALKS_PAGE_START, type WalksPage } from './steel-walks-page';

/**
 * The walkways' acts: each change of the design is one Undo step through the step's
 * commit; what is only looked at (a tick, a sheet, a point in hand) stays on the page.
 */

/** A point of a walkway drawn by hand, snapped; a tap on another roof than its first gives none, and says so. */
function drawTapped(
  c: WalksMovesContext,
  hit: { readonly on: string; readonly at: GroundPoint },
): boolean {
  const draft = c.page.draft;
  if (draft !== null && draft.on !== hit.on) {
    c.set((page) => ({ ...page, draft: page.draft && { ...page.draft, elsewhere: true } }));
    return true;
  }
  const before = draft?.points[draft.points.length - 1] ?? null;
  const at = c.snapped(hit.on, hit.at, before);
  c.set((page) => ({
    ...page,
    draft: { on: hit.on, points: [...(page.draft?.points ?? []), at], elsewhere: false },
  }));
  return true;
}

export function walksMovesOf(c: WalksMovesContext): WalksMoves {
  const walks = c.document?.steel?.walks ?? [];
  const sheetWalk =
    c.page.sheet?.kind === 'one' || c.page.sheet?.kind === 'shape' ? c.page.sheet.walk : null;
  const change = (make: (walk: SteelWalk) => SteelWalk) => {
    if (sheetWalk === null) return;
    c.commit((now) => changedBy(now, sheetWalk, c.page.all, make));
  };
  const upFacts = (walk: SteelWalk) =>
    c.site === null
      ? null
      : walkUpFactsOf(
          c.site,
          c.facts,
          walks.filter((other) => other.id !== walk.id),
        );
  const toSheet = (sheet: WalksSheet | null) =>
    c.set((page) => ({
      ...page,
      sheet,
      all: false,
      at: null,
      cut: null,
      pulling: null,
      splitting: false,
      draft: null,
    }));
  const closeAll = () => {
    toSheet(null);
    if (c.footOpen) c.dispatch({ type: 'close' });
    else c.set((page) => ({ ...page, declined: true }));
  };
  // *Not now* (or ×) on the first offer is kept in the design, quietly — no Undo step: it waits under
  // All steel and is not asked again on the next visit (`E26`). The list opened from More only closes.
  const putOff = () => {
    if (!c.footOpen && c.editable) c.keep(historyWithWalksPutOff);
    closeAll();
  };
  return {
    open: () => {
      c.set((page) => ({ ...page, sheet: { kind: 'offers' } }));
      c.dispatch({ type: 'open_walks' });
    },
    tick: (key) =>
      c.set((page) => {
        const unticked = new Set(page.unticked);
        if (unticked.has(key)) unticked.delete(key);
        else unticked.add(key);
        return { ...page, unticked };
      }),
    tickAll: (keys, ticked) =>
      c.set((page) => {
        const unticked = new Set(page.unticked);
        for (const key of keys) {
          if (ticked) unticked.delete(key);
          else unticked.add(key);
        }
        return { ...page, unticked };
      }),
    addTicked: () => {
      const drafts = c.offered
        .filter((one) => !c.page.unticked.has(one.key))
        .map((one) => one.draft);
      if (drafts.length === 0) return;
      if (!c.commit((now) => walksAdded(now, drafts)?.document ?? null)) return;
      // From More the list stays, the walkways just added at its top; the first offer is done.
      if (c.footOpen) c.set((page) => ({ ...page, unticked: new Set() }));
      else closeAll();
    },
    raisedRails: (rails) => c.set((page) => ({ ...page, raised: { ...page.raised, rails } })),
    raisedUp: (up) => c.set((page) => ({ ...page, raised: { ...page.raised, up } })),
    notNow: putOff,
    close: putOff,
    setUse: (use: SteelUse) =>
      c.commit((now) => {
        const told = steelUseSet(now, use);
        return walksChanged(told, (walk) => {
          const up = upFacts(walk);
          return up === null ? walk : startApplied(walk, c.facts, use, up);
        });
      }),
    draw: () => {
      c.set((page) => ({ ...page, sheet: { kind: 'draw' }, draft: null }));
      // From the first offer, which stands by itself, the walkways' own foot opens to draw in.
      if (!c.footOpen) c.dispatch({ type: 'open_walks' });
    },
    tapAt: (sight) => {
      const document = c.document;
      if (document === null || !c.editable) return false;
      if (c.page.sheet?.kind === 'draw') {
        const hit = roofTapped(document, c.scene, sight);
        return hit !== null && drawTapped(c, hit);
      }
      const walk = walkTapped(document, c.scene, sight, walks);
      if (walk === undefined) return false;
      // While one is shaped, a tap on it points where a split cuts it.
      if (c.page.sheet?.kind === 'shape' && walk.id === sheetWalk) {
        const at = walkPointed(document, c.scene, sight, walk);
        c.set((page) => ({ ...page, cut: at }));
        return true;
      }
      c.set((page) => ({ ...page, sheet: { kind: 'one', walk: walk.id }, all: false }));
      if (!c.footOpen) c.dispatch({ type: 'open_walks' });
      return true;
    },
    drawBack: () =>
      c.set((page) => {
        const points = page.draft?.points.slice(0, -1) ?? [];
        return {
          ...page,
          draft:
            points.length === 0 || page.draft === null
              ? null
              : { ...page.draft, points, elsewhere: false },
        };
      }),
    drawDone: () => {
      const draft = c.page.draft;
      if (draft === null || draft.points.length < 2) return;
      const made = c.drawnDraft(draft.on, draft.points);
      if (made === null) return;
      let added: WalkId | null = null;
      const done = c.commit((now) => {
        const next = walksAdded(now, [made]);
        if (next === null) return null;
        const [id] = next.ids;
        // Laid already (a list of a moment before named it): nothing to add, nothing said.
        if (id === undefined) return next.document;
        added = id;
        // An end laid on another walkway joins it at a T.
        const ends = [made.line[0], made.line[made.line.length - 1]] as GroundPoint[];
        return (next.document.steel?.walks ?? [])
          .filter((other) => other.id !== id && other.on === made.on)
          .filter((other) =>
            ends.some(
              (end) => walkNearestOn(other.line, end).off <= other.widthM.metres / 2 + PICK_M,
            ),
          )
          .reduce((doc, other) => walksJoined(doc, other.id, id) ?? doc, next.document);
      });
      if (done && added !== null) toSheet({ kind: 'shape', walk: added });
    },
    pick: (walk) => toSheet({ kind: 'one', walk }),
    kind: (kind) => {
      const site = c.site;
      if (site !== null) change((walk) => kindChanged(walk, kind, site, c.facts));
    },
    made: (made) => change((walk) => ({ ...walk, made })),
    own: (typed) => {
      const own = walkOwnOf(typed);
      if (own.wrong !== null) return own.wrong;
      const { name, kgM2, widthM } = own;
      change((walk) => ({ ...widthChanged(walk, widthM), made: { own: name, kgM2 } }));
      return null;
    },
    width: (metres) => change((walk) => widthChanged(walk, metres)),
    height: (metres) => change((walk) => heightChanged(walk, metres, c.facts)),
    fix: (fix) => change((walk) => fixChanged(walk, fix)),
    edge: (side, choice) => {
      if (sheetWalk === null) return;
      c.commit((now) => {
        const edged = changedBy(now, sheetWalk, c.page.all, (walk) =>
          edgeChanged(walk, side, choice),
        );
        if (edged === null) return null;
        const ids = c.page.all ? walks.map((walk) => walk.id) : [sheetWalk];
        const lifeline = choice === 'lifeline';
        // A lifeline is the Panels step's own part, run along the walkway; any other choice of an open side takes it away.
        if (!lifeline && choice !== 'none') return edged;
        return ids.reduce<StudioDocument | null>(
          (doc, id) => (doc === null ? null : lifelineSet(doc, id, lifeline)),
          edged,
        );
      });
    },
    end: (end, closed) =>
      change((walk) =>
        end === 'both'
          ? endChanged(endChanged(walk, 'start', closed), 'end', closed)
          : endChanged(walk, end, closed),
      ),
    up: (kind) =>
      change((walk) => {
        const up = upFacts(walk);
        return up === null ? walk : upChanged(walk, kind, up);
      }),
    all: (all) => c.set((page) => ({ ...page, all })),
    shape: () => {
      if (sheetWalk !== null) toSheet({ kind: 'shape', walk: sheetWalk });
    },
    ...walkShapeMovesOf(c, sheetWalk, toSheet),
  };
}
