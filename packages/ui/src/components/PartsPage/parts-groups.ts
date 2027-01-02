import type { PagePart } from './PartsPage.types';

export interface PartsGroup {
  readonly name: PagePart['group'];
  readonly items: PagePart[];
}

/** In the order they come: a group starts where the name changes. */
export function groupsOf(parts: readonly PagePart[]): readonly PartsGroup[] {
  const groups: PartsGroup[] = [];
  for (const part of parts) {
    const last = groups.at(-1);
    if (last !== undefined && last.name === part.group) last.items.push(part);
    else groups.push({ name: part.group, items: [part] });
  }
  return groups;
}
