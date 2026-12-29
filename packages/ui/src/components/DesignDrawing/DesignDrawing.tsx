import {
  DRAWING_MM,
  type DrawingInk,
  type DrawingMark,
  type DrawnLine,
  type DrawnLogo,
  type DrawnWords,
  PAPER_LANGUAGE,
} from '@raylinea/domain';
import { memo, useState } from 'react';
import type { DesignDrawingProps } from './DesignDrawing.types';

const inkOf = (ink: DrawingInk | undefined): string =>
  ink === undefined ? 'none' : `var(--hg-drawing-${ink})`;

/** A thin line of the sheet, dashed: so many millimetres of it, then so many without. */
const DASH = '2 1.2';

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

/** The letters of a tile, and how round it is: shares of its height, as `TenantHeader.Mark` has them. */
const LETTERS = 0.42;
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
        fontSize={mark.high * LETTERS}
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
          style={{ fill: inkOf(mark.fill), stroke: inkOf(mark.ink) }}
        />
      );
    case 'line':
      return (
        <path
          d={pathOf(mark)}
          strokeWidth={mark.wide}
          strokeDasharray={mark.dashed === true ? DASH : undefined}
          style={{
            fill: inkOf(mark.fill),
            stroke: inkOf(mark.wide === 0 ? undefined : mark.ink),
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
