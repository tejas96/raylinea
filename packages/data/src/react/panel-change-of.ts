import {
  kwOfPanels,
  kwpShown,
  type PanelKind,
  type PanelRow,
  type PanelsStepState,
  panelsIn,
  panelsInRows,
  panelsOf,
  type RoofScene,
  type RowDraft,
  type RowGround,
  roofNameOf,
  type StudioDocument,
} from '@raylinea/domain';
import { rowSurfaceOf } from '@raylinea/domain/studio-kernel';
import { quadsOf } from './panel-card-plan';
import type { Quad } from './panel-card-view';
import type { CardChange } from './panel-change-view';
import { type PanelOffered, panelOfDesign } from './panel-kind-of';
import type { CardAsks } from './use-card-asks';

/** What the card that changes rows says of them. */

const kwOf = (rows: readonly PanelRow[], kinds: readonly PanelKind[]): number =>
  rows.reduce((sum, row) => {
    const watt = kinds.find(({ id }) => id === row.kind)?.spec.watt ?? 0;
    return sum + kwOfPanels(panelsIn(row), watt);
  }, 0);

/** The model most of some panels are of. */
function mostOf(rows: readonly PanelRow[], kinds: readonly PanelKind[]): PanelOffered | null {
  const counted = kinds.map((kind) => ({
    kind,
    count: panelsInRows(rows.filter((row) => row.kind === kind.id)),
  }));
  const [most] = counted.sort((a, b) => b.count - a.count);
  return most === undefined || most.count === 0 ? null : panelOfDesign(most.kind);
}

/** Why a new layout would change nothing: every row there stays, and no new one is on offer; `null` with none there. */
function restsOf(
  here: readonly PanelRow[],
  { kept }: CardAsks,
  rows: readonly RowDraft[],
): CardChange['rests'] {
  if (here.length === 0) return null;
  const stays = new Set<RowDraft>(kept.stays);
  if (!here.every((row) => stays.has(row)) || !rows.every((row) => stays.has(row))) return null;
  return here.every((row) => row.locked === true) ? 'locked' : 'kept';
}

export function changeOf(input: {
  readonly card: PanelsStepState['card'];
  readonly document: StudioDocument;
  readonly scene: RoofScene;
  readonly asks: CardAsks;
  readonly panel: PanelOffered | null;
  /** The new panels with those that stay: their rows, how many, and their size; `null` while they come. */
  readonly next: {
    readonly rows: readonly RowDraft[];
    readonly groundOf: (row: RowDraft) => RowGround;
    readonly count: number;
    readonly kwp: number;
    /** So many fit there. */
    readonly fits: number;
  } | null;
}): CardChange | null {
  const { card, document, scene, asks, panel, next } = input;
  if (card.changes === null) return null;
  const { rows, kinds } = panelsOf(document);
  const here = rows.filter((row) => card.on === null || row.on === card.on);
  const elsewhere = rows.filter((row) => card.on !== null && row.on !== card.on);
  const quads = (some: readonly PanelRow[]): readonly Quad[] =>
    kinds.flatMap((kind) =>
      quadsOf(
        some.filter((row) => row.kind === kind.id),
        groundIn(document, scene),
        kind.spec,
      ),
    );
  const from = panelsInRows(here);
  const spec = asks.kind?.spec;
  const options = asks.all.flatMap((roof) => {
    const name = roofNameOf(
      document,
      document.roofs.findIndex(({ id }) => id === roof),
    );
    return name === null ? [] : [{ roof, name }];
  });
  const others = new Set([...elsewhere, ...asks.kept.stays].map((row) => row.kind));
  const main = kinds.find(({ id }) => others.has(id));
  return {
    ...{ what: card.changes, from },
    roofs: options.length < 2 ? null : { on: card.on, options },
    keeps: asks.kept.own === 0 ? null : { on: card.keep, count: asks.kept.own },
    rests: card.changes === 'layout' && next !== null ? restsOf(here, asks, next.rows) : null,
    fitsOnly: card.changes === 'panel' && next !== null && next.fits < from ? next.fits : null,
    now: {
      ...{ panel: mostOf(here, kinds), count: from, kwp: kwpShown(kwOf(here, kinds)) },
      panels: quads(rows),
    },
    next:
      next === null || spec === undefined
        ? null
        : {
            ...{ panel, count: next.count, kwp: next.kwp },
            panels: [...quads(elsewhere), ...quadsOf(next.rows, next.groundOf, spec)],
          },
    mixed: main !== undefined && main.item !== asks.kind?.item,
  };
}

const groundIn = (document: StudioDocument, scene: RoofScene) => (row: RowDraft) => {
  const roof = document.roofs.findIndex(({ id }) => id === row.on);
  return rowSurfaceOf(scene, roof, row.at).ground;
};
