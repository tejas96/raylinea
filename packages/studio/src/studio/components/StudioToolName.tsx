'use client';
import type { RefObject } from 'react';
import { useToolNames } from '../hooks/use-tool-names';

/**
 * The studio's one tooltip: a round tool draws no word, so its name shows over it while a mouse rests on
 * it, the keyboard stands on it or a finger is held on it. It is the tool's spoken name, so a screen
 * reader has it already.
 */
export function StudioToolName({ within }: { within: RefObject<HTMLElement | null> }) {
  const name = useToolNames(within);
  if (name === null) return null;
  const { x, y, w, h } = name.box;
  return (
    <span
      // A new tool's name waits and fades in anew.
      key={`${name.word} ${x} ${y}`}
      className="hg-tip hg-tool-name"
      data-tip={name.word}
      data-said="true"
      data-at={name.at}
      data-below={name.isBelow}
      data-held={name.isHeld}
      style={{ insetInlineStart: x, insetBlockStart: y, inlineSize: w, blockSize: h }}
      aria-hidden
    />
  );
}
