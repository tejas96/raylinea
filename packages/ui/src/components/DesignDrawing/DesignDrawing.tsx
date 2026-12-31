import {
  DRAWING_DASH_MM,
  DRAWING_MM,
  type DrawingMark,
  type DrawnLine,
  type DrawnLogo,
  type DrawnWords,
  LOGO_LETTERS,
  PAPER_LANGUAGE,
} from '@raylinea/domain';
import { memo, useState } from 'react';
import type { DesignDrawingProps } from './DesignDrawing.types';

/** A kept sheet may name an ink of a later release: a line or a word is drawn in the plain one. */
const inkOf = (ink: string): string => `var(--hg-drawing-${ink}, var(--hg-drawing-ink))`;
/** And nothing is filled with it: the plain one would hide what lies under. */
const fillOf = (ink: string | undefined): string =>
  ink === undefined ? 'none' : `var(--hg-drawing-${ink}, none)`;

const DASH = DRAWING_DASH_MM.join(' ');

function pathOf({ at, closed }: DrawnLine): string {
  const end = closed === true ? 'Z' : '';
  return at
    .map((line) => {
      let path = '';
      for (let i = 0; i < line.length; i += 2) {
        path += `${i === 0 ? 'M' : 'L'}${line[i]} ${line[i + 1]}`;
      }
      return path + end;
    })
    .join('');
}

function Words({ mark }: { mark: DrawnWords }) {
  const [x, y] = mark.at;
  return (
    <text
      {...{ x, y }}
      fontSize={mark.size}
      textAnchor={mark.from}
      data-bold={mark.bold}
      data-serif={mark.serif}
      transform={mark.turnDeg === undefined ? undefined : `rotate(${-mark.turnDeg} ${x} ${y})`}
      style={{ fill: inkOf(mark.ink) }}
    >
      {mark.text}
    </text>
  );
}

/** How round the tile of the letters is: a share of its height, as `TenantHeader.Mark` has it. */
const ROUND = 0.3;

/** The company's logo in its room; its first letters where there is no picture, or it does not come. */
function Logo({ mark, logoUrl }: { mark: DrawnLogo; logoUrl: string | null }) {
  const [notThere, setNotThere] = useState<string | null>(null);
  const room = { x: mark.at[0], y: mark.at[1], width: mark.wide, height: mark.high };
  if (logoUrl !== null && logoUrl !== notThere)
    return <image href={logoUrl} {...room} onError={() => setNotThere(logoUrl)} />;
  return (
    <>
      <rect {...room} rx={mark.high * ROUND} style={{ fill: inkOf('head') }} />
      <text
        {...{ x: room.x + room.width / 2, y: room.y + room.height / 2 }}
        fontSize={mark.high * LOGO_LETTERS}
        textAnchor="middle"
        dominantBaseline="central"
        data-bold={true}
        style={{ fill: inkOf('soft') }}
      >
        {mark.letters}
      </text>
    </>
  );
}

function Mark({ mark, logoUrl }: { mark: DrawingMark; logoUrl: string | null }) {
  switch (mark.is) {
    case 'words':
      return <Words mark={mark} />;
    case 'round':
      return (
        <circle
          {...{ cx: mark.at[0], cy: mark.at[1], r: mark.r }}
          strokeWidth={mark.wide}
          style={{ fill: fillOf(mark.fill), stroke: inkOf(mark.ink) }}
        />
      );
    case 'line':
      return (
        <path
          d={pathOf(mark)}
          strokeWidth={mark.wide}
          strokeDasharray={mark.dashed === true ? DASH : undefined}
          style={{
            fill: fillOf(mark.fill),
            stroke: mark.wide === 0 ? 'none' : inkOf(mark.ink),
          }}
        />
      );
    case 'logo':
      return <Logo {...{ mark, logoUrl }} />;
  }
}

/** One sheet of a design's drawings, as wide as its holder: lines and letters, so it is sharp at any size. */
export const DesignDrawing = memo(function DesignDrawing({
  sheet,
  label,
  logoUrl,
}: DesignDrawingProps) {
  const marks = [...sheet.frame, ...sheet.page, ...sheet.views.flatMap((view) => view.marks)];
  return (
    <div
      className="hg-drawing"
      data-paper=""
      lang={PAPER_LANGUAGE}
      {...(label === null ? {} : { role: 'img', 'aria-label': label })}
    >
      <svg viewBox={`0 0 ${DRAWING_MM.wide} ${DRAWING_MM.deep}`} aria-hidden="true">
        {marks.map((mark, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a sheet's marks are drawn once, in their order
          <Mark key={i} {...{ mark, logoUrl }} />
        ))}
      </svg>
    </div>
  );
});
