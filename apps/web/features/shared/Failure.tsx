'use client';
import { Banner } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { useRefusal } from './refusal';

interface FailureProps {
  /** What the act ended with (`Action.failure`); nothing is drawn while it is `null`. */
  readonly of: unknown;
  /** What to press about it, where there is something. */
  readonly act?: ReactNode;
}

/** Why the last press did not work, and what to do. It stands by the button that was pressed. */
export function Failure({ of, act }: FailureProps) {
  const say = useRefusal();
  const isThere = of !== null && of !== undefined;
  return <Banner open={isThere} tone="danger" title={say(of)} act={act} />;
}
