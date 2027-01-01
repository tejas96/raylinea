import type { AtRestProps } from './AtRest.types';
import './AtRest.css';

/** See `AtRestProps`. A disabled `fieldset` rests each control in it, and takes no place of its own. */
export function AtRest({ resting, children }: AtRestProps) {
  if (!resting) return children;
  return (
    <fieldset disabled className="hg-at-rest">
      {children}
    </fieldset>
  );
}
