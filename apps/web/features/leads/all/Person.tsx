'use client';
import type { MemberFace } from '@raylinea/contracts';
import { Avatar, Text } from '@raylinea/ui';
import type { useFaces } from '../../shared';

const FACE = 24;
interface PersonProps {
  readonly of: MemberFace | null;
  readonly faceOf: ReturnType<typeof useFaces>;
}

/** Somebody of the team in one line of a table. */
export function Person({ of, faceOf }: PersonProps) {
  if (of === null) return null;
  return (
    <span className="inline-flex max-w-full items-center gap-(--sp-2)">
      <Avatar {...faceOf(of)} size={FACE} />
      <Text variant="body" oneLine>
        {of.name}
      </Text>
    </span>
  );
}
