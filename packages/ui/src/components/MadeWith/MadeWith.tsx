import { Wordmark } from '../Wordmark';
import { MARK_SIZE, madeWithParts } from './MadeWith.logic';
import type { MadeWithProps } from './MadeWith.types';

/** Whose tool made what the customer reads: small, at its foot, and never in the company's own place. */
export function MadeWith({ line, ground }: MadeWithProps) {
  const { before, after, heard } = madeWithParts(line);
  return (
    <span className="hg-made-with" role="img" aria-label={heard}>
      {before}
      <Wordmark size={MARK_SIZE} {...(ground === undefined ? {} : { ground })} />
      {after}
    </span>
  );
}
