'use client';
import type { EmptyPlace, PanelKind, PanelRow, PanelsFoot } from '@raylinea/domain';
import type { RoofAsk } from '@raylinea/domain/studio-kernel';
import { useContext, useEffect, useState } from 'react';
import { SiteReaderContext } from './site-readers';
import type { PanelGround } from './use-panel-design';

/** Why the place a person pressed is empty: read off the page's thread, once a press. */

/** What the place is read against: the rows as they stand, and how that roof is laid. */
export interface PlaceAsked {
  readonly foot: Extract<PanelsFoot, { kind: 'why' }>;
  readonly rows: readonly PanelRow[];
  readonly kinds: readonly PanelKind[];
  readonly kind: PanelKind;
  readonly ask: RoofAsk;
  /** The panel the card would lay this roof with. */
  readonly lays: PanelKind;
}

let wish = 0;

/** The place's reason; `null` until it is read. One asked before goes as the next is pressed. */
export function useEmptyPlace(
  ground: PanelGround | null,
  asked: PlaceAsked | null,
): EmptyPlace | null {
  const { panels: reader } = useContext(SiteReaderContext);
  const [read, setRead] = useState<{
    readonly of: PlaceAsked;
    readonly place: EmptyPlace | null;
  } | null>(null);
  useEffect(() => {
    if (ground === null || asked === null) return;
    let wanted = true;
    wish += 1;
    const { foot, rows, kinds, kind, ask } = asked;
    const { on, at, reachM } = foot;
    void reader.why({ ...ground, wish, on, at, reachM, rows, kinds, kind, ask }).then((place) => {
      if (wanted) setRead({ of: asked, place });
    });
    return () => {
      wanted = false;
    };
  }, [reader, ground, asked]);
  return asked !== null && read?.of === asked ? read.place : null;
}
