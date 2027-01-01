import { useId } from 'react';
import { cn } from '../../shadcn/cn';
import { FieldMessage } from '../../shadcn/field';
import { Pop } from '../../shadcn/pop';
import {
  Progress as BaseProgress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
} from '../../shadcn/progress';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import type { ProgressProps } from './Progress.types';

/** The label and its figure over one thin bar. Once full, a tick says so beside the figure. */
export function Progress({ label, value, max = 100, write, helper, error }: ProgressProps) {
  const id = useId();
  const full = value !== null && value >= max && error === undefined;
  return (
    <div>
      <BaseProgress
        value={value}
        max={max}
        aria-describedby={error === undefined && helper === undefined ? undefined : id}
        getAriaValueText={(_, at) => (at === null ? label : write(at))}
        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5"
      >
        <ProgressLabel className="text-sm font-medium text-foreground">{label}</ProgressLabel>
        <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums">
          <Pop show={full} className="inline-flex text-success">
            <ShellGlyph name="check" size="sm" tone="current" />
          </Pop>
          {/* The bar says it aloud. */}
          {value === null ? null : <span aria-hidden="true">{write(value)}</span>}
        </span>
        <ProgressTrack waiting={value === null && error === undefined}>
          <ProgressIndicator className={cn(error !== undefined && 'bg-destructive')} />
        </ProgressTrack>
      </BaseProgress>
      <FieldMessage id={id} error={error} helper={helper} announce />
    </div>
  );
}
