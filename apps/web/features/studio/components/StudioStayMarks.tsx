'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { PanelsDrawn } from '@raylinea/data/react';
import type { ModelPoint } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { ShellGlyph } from '@raylinea/ui';
import { Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import type { Camera, Object3D } from 'three';
import type { ChromeRoom } from '../hooks/use-chrome-room';
import type { MarkBox } from './row-handle-place';
import { type ScenePoint, type StayStand, stayStands } from './stay-marks-place';

/**
 * Each row a person moved, which stays while a new layout is on offer: named beside it,
 * so the rows themselves, one another's words and the card stay clear of it. Where a word has no room its
 * lock alone stands on the row.
 */

/** In the top view everything lies on the map, this much over the panels. */
const FLAT_UP_M = 0.07;
const MARK_Z: [number, number] = [2, 0];
/** Past so many rows each keeps its lock alone: words over every row would hide the roof. */
const NAMED_UP_TO = 3;

type Stays = NonNullable<PanelsDrawn['stays']>;

export function StudioStayMarks({
  stays,
  flat,
  words,
  layer,
  free,
  wordsAt,
}: {
  stays: Stays;
  flat: boolean;
  words: StudioCanvasWords['panel'];
  layer: RefObject<HTMLDivElement | null>;
  /** The room the bars and the card take over the map. */
  free: ChromeRoom;
  /** Filled with where they stand: the things' marks keep clear of them. */
  wordsAt: RefObject<readonly MarkBox[]>;
}) {
  const word = stays.rows.length > NAMED_UP_TO ? null : words.movedByYou;
  const rings = useMemo(() => {
    const placed = (at: ModelPoint): ScenePoint => [at.east, flat ? FLAT_UP_M : at.up, -at.north];
    return {
      own: stays.rows.map((ring) => ring.map(placed)),
      others: stays.others.map((ring) => ring.map(placed)),
      from: placed(stays.from),
    };
  }, [stays, flat]);
  const [standsFor] = useState(stayStands);
  /** The size each has with its word, read before a word is first put aside: all of them say the same. */
  const own = useRef({ wide: 0, high: 0 });
  const invalidate = useThree((three) => three.invalidate);
  useEffect(
    () => () => {
      wordsAt.current = [];
    },
    [wordsAt],
  );
  return rings.own.map((ring, i) => {
    const [corner] = ring;
    if (corner === undefined) return null;
    return (
      <StayMark
        key={`${corner[0]}:${corner[2]}`}
        {...{ corner, word, layer, own }}
        standAt={(el, camera, size) => {
          const asked = { rings, free, size, word: word === null ? null : own.current };
          const stands = standsFor(el, camera, asked);
          if (wordsAt.current !== stands) {
            wordsAt.current = stands;
            invalidate();
          }
          return stands[i];
        }}
      />
    );
  });
}

function StayMark({
  corner,
  word,
  layer,
  own,
  standAt,
}: {
  corner: ScenePoint;
  word: TranslatedText | null;
  layer: RefObject<HTMLDivElement | null>;
  own: RefObject<{ wide: number; high: number }>;
  standAt: (
    el: Object3D,
    camera: Camera,
    size: { readonly width: number; readonly height: number },
  ) => StayStand | undefined;
}) {
  const mark = useRef<HTMLSpanElement | null>(null);
  return (
    <Html
      position={[...corner]}
      center
      portal={layer as RefObject<HTMLElement>}
      zIndexRange={MARK_Z}
      calculatePosition={(el, camera, size) => {
        const at = standAt(el, camera, size);
        if (at === undefined) return [0, 0];
        if (mark.current !== null) mark.current.dataset.look = at.look;
        return [at.x, at.y];
      }}
    >
      <span
        ref={(node) => {
          mark.current = node;
          if (node === null || node.dataset.look === 'alone') return;
          const { offsetWidth: wide, offsetHeight: high } = node;
          if (wide > 0 && (own.current.wide !== wide || own.current.high !== high)) {
            own.current = { wide, high };
          }
        }}
        className="hg-panels-stays"
        data-short={word === null}
      >
        <ShellGlyph name="lock" size="xs" tone="current" />
        {word === null ? null : <span>{word}</span>}
      </span>
    </Html>
  );
}
