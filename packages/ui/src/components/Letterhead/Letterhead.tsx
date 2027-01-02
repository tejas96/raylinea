import { motion } from 'motion/react';
import type { LetterheadProps, PaperNumber } from './Letterhead.types';

/** Lines of a letter that is not written: the head and the foot are what this shows. */
const LINES = ['w-1/3', 'w-full', 'w-11/12', 'w-4/5'] as const;

/** A sheet with its middle left out. What is not filled in yet leaves no gap. */
export function Letterhead({
  name,
  logo,
  colour,
  address = [],
  contacts = [],
  numbers = [],
  foot = [],
  about,
}: LetterheadProps) {
  return (
    <div className="overflow-hidden rounded-lg bg-muted p-6 pb-0">
      <div
        data-paper=""
        className="flex flex-col gap-5 rounded-t-sm bg-card px-6 pt-6 pb-6 text-xs text-foreground shadow-sm"
      >
        <div className="flex flex-col gap-3">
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
          <Lines address={address} contacts={contacts} />
        </div>
        <div
          className="h-0.5 bg-border"
          style={colour === undefined ? undefined : { background: colour }}
        />
        <Numbers of={numbers} />
        {about === undefined ? null : (
          <p className="m-0 text-pretty whitespace-pre-line text-muted-foreground">{about}</p>
        )}
        <div aria-hidden="true" className="flex flex-col gap-2.5 pt-2">
          {LINES.map((width) => (
            <span key={width} className={`h-1.5 rounded-full bg-muted ${width}`} />
          ))}
        </div>
        {foot.length === 0 ? null : (
          <div className="border-0 border-t border-solid border-border pt-4">
            <Numbers of={foot} />
          </div>
        )}
      </div>
    </div>
  );
}

/** Where the company is at the start, and how one reaches it at the end. */
function Lines({ address, contacts }: Required<Pick<LetterheadProps, 'address' | 'contacts'>>) {
  if (address.length === 0 && contacts.length === 0) return null;
  return (
    <div className="flex flex-wrap justify-between gap-x-6 gap-y-3">
      {[address, contacts].map((lines, at) =>
        lines.length === 0 ? null : (
          <address key={at === 0 ? 'address' : 'contacts'} className="min-w-0 not-italic">
            {lines.map((line) => (
              <div key={line} className="[overflow-wrap:anywhere]">
                {line}
              </div>
            ))}
          </address>
        ),
      )}
    </div>
  );
}

function Numbers({ of }: { readonly of: readonly PaperNumber[] }) {
  if (of.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
      {of.map(({ name, value }) => (
        <span key={`${name} ${value}`} className="[overflow-wrap:anywhere]">
          {name} {value}
        </span>
      ))}
    </div>
  );
}
