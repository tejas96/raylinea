import { WAY_PARTS, type WayPart } from '@raylinea/domain';
import { useT } from '@raylinea/i18n/react';
import { useState } from 'react';
import { useOwnWidth } from '../../primitives/use-own-width';
import { useWindowStep } from '../../primitives/use-window-step';
import { cn } from '../../shadcn/cn';
import { Press } from '../../shadcn/press';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { useFormat } from '../LanguageProvider/use-format';
import { SidePanel } from '../SidePanel';
import { useWayNames } from './use-way-names';
import { WayDrawing } from './WayDrawing';
import { placeOf, ROW_WIDTH, WAY_BOXES } from './WayLine.shapes';
import type { CompanyLineProps, EmptyLineProps, WayLineProps, WayMarkProps } from './WayLine.types';
import { WayColumn, WayRow } from './WayPlace';

const COLUMNS = 'm-0 mt-2 grid list-none grid-cols-6 p-0';

/** The parts a reader meets: all six, or none after the one where the job ended. */
const partsOf = ({ at, isLost }: Pick<WayLineProps, 'at' | 'isLost'>): readonly WayPart[] =>
  isLost === true ? WAY_PARTS.slice(0, placeOf(at) + 1) : WAY_PARTS;

/**
 * **The way of one job**, as one line: done in ink, the customer's roof where it stands now, what is to
 * come in grey, and the sun where the power comes on. One for each page, never in a card. Under the
 * `md` step it names only the present part, and a press opens all six.
 */
export function WayLine(props: WayLineProps) {
  const wide = useWindowStep('--bp-tablet');
  if (wide === null) return null;
  return wide ? <FullLine {...props} /> : <PhoneLine {...props} />;
}

function FullLine(props: WayLineProps) {
  const { at, plant = 'ahead', isLost, label } = props;
  const [room, width] = useOwnWidth();
  return (
    <div ref={room}>
      {width === null ? null : (
        <WayDrawing box={WAY_BOXES.full} width={width} at={at} plant={plant} isLost={isLost} />
      )}
      <ol aria-label={label} className={COLUMNS}>
        {partsOf(props).map((part) => (
          <WayColumn key={part} part={part} {...props} />
        ))}
      </ol>
    </div>
  );
}

function PhoneLine(props: WayLineProps) {
  const { at, plant = 'ahead', isLost, label, facts } = props;
  const names = useWayNames();
  const [room, width] = useOwnWidth();
  const [open, setOpen] = useState(false);
  const fact = facts?.[at];
  return (
    <div ref={room}>
      {width === null ? null : (
        <WayDrawing box={WAY_BOXES.phone} width={width} at={at} plant={plant} isLost={isLost} />
      )}
      <Press
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="flex min-h-touch w-full cursor-pointer items-center gap-2 text-start text-reading"
      >
        <span className="font-medium text-foreground">{names[at]}</span>
        <span
          className={cn(
            'min-w-0 flex-1 truncate',
            fact?.isLate === true ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {fact?.said}
        </span>
        <ShellGlyph name="chevron" size="sm" />
      </Press>
      <SidePanel open={open} onClose={() => setOpen(false)} title={label}>
        <ol className="m-0 flex list-none flex-col p-0">
          {partsOf(props).map((part) => (
            <WayRow key={part} part={part} {...props} onLeave={() => setOpen(false)} />
          ))}
        </ol>
      </SidePanel>
    </div>
  );
}

/** The line in a row of a list, with the name of its part. */
export function WayMark({ at, plant = 'ahead', isLost }: WayMarkProps) {
  const names = useWayNames();
  const t = useT();
  return (
    <span className="inline-flex items-center gap-3 text-sm">
      <WayDrawing box={WAY_BOXES.row} width={ROW_WIDTH} at={at} plant={plant} isLost={isLost} />
      <span className={cn('truncate', isLost === true && 'text-muted-foreground')}>
        {isLost === true ? t('way.lost') : names[at]}
      </span>
    </span>
  );
}

/** All jobs of the company on one line: how many stand at each part. */
export function CompanyLine({ counts, isRunning, onNavigate, label }: CompanyLineProps) {
  const names = useWayNames();
  const format = useFormat();
  const wide = useWindowStep('--bp-tablet');
  const [room, width] = useOwnWidth();
  const box = wide === true ? WAY_BOXES.full : WAY_BOXES.phone;
  return (
    <div ref={room}>
      {width === null ? null : (
        <WayDrawing box={box} width={width} at={null} plant={isRunning ? 'running' : 'ahead'} />
      )}
      <ol aria-label={label} className={cn(COLUMNS, 'max-md:grid-cols-3 max-md:gap-y-4')}>
        {WAY_PARTS.map((part) => (
          <WayColumn
            key={part}
            part={part}
            at="service"
            label={label}
            figure={format.number(counts[part].count)}
            facts={factOf(part, counts[part].fact)}
            pages={{ [part]: counts[part].href }}
            onNavigate={onNavigate}
            name={names[part]}
            isOfAll
          />
        ))}
      </ol>
    </div>
  );
}

const factOf = (part: WayPart, said: string | undefined): WayLineProps['facts'] =>
  said === undefined ? {} : { [part]: { said } };

/** The line of an empty page: all of it still to come, with a roof where its records will stand. */
export function EmptyLine({ at }: EmptyLineProps) {
  const names = useWayNames();
  const wide = useWindowStep('--bp-tablet');
  const [room, width] = useOwnWidth();
  const box = wide === true ? WAY_BOXES.full : WAY_BOXES.phone;
  return (
    <div ref={room} aria-hidden="true">
      {width === null ? null : <WayDrawing box={box} width={width} at={at} plant="ahead" isEmpty />}
      <div className="mt-2 grid grid-cols-6 text-sm max-md:flex">
        {WAY_PARTS.map((part) => (
          <span
            key={part}
            className={cn(
              'truncate pe-2',
              part === at ? 'font-medium text-foreground' : 'text-placeholder max-md:hidden',
            )}
          >
            {names[part]}
          </span>
        ))}
      </div>
    </div>
  );
}
