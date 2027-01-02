import { motion } from 'motion/react';
import type { LetterheadProps } from './Letterhead.types';

/** Lines of a letter that is not written: the head is what this shows. */
const LINES = ['w-1/3', 'w-full', 'w-11/12', 'w-4/5'] as const;

/** The first third of a sheet. What is not filled in yet leaves no gap. */
export function Letterhead({
  name,
  logo,
  colour,
  address = [],
  numbers = [],
  contacts = [],
  about,
}: LetterheadProps) {
  return (
    <div className="overflow-hidden rounded-lg bg-muted p-6 pb-0">
      <div
        data-paper=""
        className="flex flex-col gap-5 rounded-t-sm bg-card px-6 pt-6 pb-10 text-xs text-foreground shadow-sm"
      >
        <div className="flex items-start justify-between gap-6">
          <div className="flex min-w-0 flex-col gap-3">
            {logo === undefined ? null : (
              <motion.img
                key={logo}
                src={logo}
                alt=""
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-12 max-w-48 self-start object-contain object-left"
              />
            )}
            <span className="text-base font-semibold text-pretty [overflow-wrap:anywhere]">
              {name}
            </span>
          </div>
          <address className="max-w-1/2 shrink-0 text-end not-italic [overflow-wrap:anywhere]">
            {[...address, ...contacts].map((line) => (
              <div key={line}>{line}</div>
            ))}
          </address>
        </div>
        <div
          className="h-0.5 bg-border"
          style={colour === undefined ? undefined : { background: colour }}
        />
        {numbers.length === 0 ? null : (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
            {numbers.map(({ name: label, value }) => (
              <span key={label}>
                {label} {value}
              </span>
            ))}
          </div>
        )}
        {about === undefined ? null : (
          <p className="m-0 text-pretty whitespace-pre-line text-muted-foreground">{about}</p>
        )}
        <div aria-hidden="true" className="flex flex-col gap-2.5 pt-2">
          {LINES.map((width) => (
            <span key={width} className={`h-1.5 rounded-full bg-muted ${width}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
