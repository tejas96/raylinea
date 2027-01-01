'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { IconButton, ShellGlyph } from '@raylinea/ui';

/** Each arrow's way on the screen, east and north before the view's turn. */
const ARROWS = [
  { key: 'up', screen: [0, 1], glyph: 'chevron-up' },
  { key: 'left', screen: [-1, 0], glyph: 'chevron-left' },
  { key: 'right', screen: [1, 0], glyph: 'chevron-right' },
  { key: 'down', screen: [0, -1], glyph: 'chevron' },
] as const;

/**
 * Four 10 cm arrows as one small cross — up over left, down, right — turned by the view, so each
 * moves the way it points on the screen (a roof's sheet in LiDAR, the line-up sheet). Every arrow always works.
 */
export function NudgeCross({
  name,
  labels,
  turnOf,
  onNudge,
  showName = true,
}: {
  name: TranslatedText;
  labels: {
    readonly up: TranslatedText;
    readonly down: TranslatedText;
    readonly left: TranslatedText;
    readonly right: TranslatedText;
  };
  turnOf: () => number;
  /** An arrow pressed: its way on the screen, east and north, and the view's turn in radians. */
  onNudge: (screenEast: number, screenNorth: number, turn: number) => void;
  /** The cross's name beside it; spoken alone where its row names it already. */
  showName?: boolean;
}) {
  return (
    <div className="hg-lidar-nudge">
      {showName ? <span>{name}</span> : null}
      <fieldset className="hg-lidar-cross" aria-label={name}>
        {ARROWS.map((arrow) => {
          return (
            <IconButton
              key={arrow.key}
              label={labels[arrow.key]}
              variant="ghost"
              onClick={() => onNudge(arrow.screen[0], arrow.screen[1], turnOf())}
            >
              <ShellGlyph name={arrow.glyph} size="sm" />
            </IconButton>
          );
        })}
      </fieldset>
    </div>
  );
}
