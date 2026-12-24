'use client';
import type { BomGroup, BomGroupName } from '@raylinea/domain';
import type { BomFigures, StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { BomItem, BomRow } from './StudioBomLine';

type BomWords = StudioCanvasWords['bom'];

const GROUP_GLYPH: Readonly<Record<BomGroupName, ShellGlyphName>> = {
  panels: 'sun',
  inverters: 'inverter',
  mms: 'hammer',
  dc: 'cable',
  ac: 'plug-zap',
  protection: 'shield-check',
  civil: 'package',
  monitoring: 'monitor',
  consumables: 'box',
  services: 'wrench',
};

interface GroupFacts {
  readonly group: BomGroup;
  readonly closed: boolean;
  readonly words: BomWords;
  readonly say: BomFigures;
  readonly onToggle: (group: BomGroupName) => void;
}

/** The head of a group: a press closes its lines, or opens them again. */
function GroupHead({ group, closed, words, onToggle }: Omit<GroupFacts, 'say'>) {
  return (
    <Pressable
      className="hg-bom-group"
      accessibilityState={{ expanded: !closed }}
      onPress={() => onToggle(group.group)}
    >
      <ShellGlyph name={GROUP_GLYPH[group.group]} size="md" tone="current" />
      <span className="hg-bom-group-said">
        <b>{words.group(group.group)}</b>
        <span>{words.items(group.lines.length)}</span>
      </span>
      <ShellGlyph name={closed ? 'chevron-right' : 'chevron'} size="md" tone="current" />
    </Pressable>
  );
}

/** The columns of the laptop's table: the glyph, the item, its three counts and their unit. */
const COLUMNS = 6;

/** A group of the BOM as a part of the laptop's table. */
export function BomGroupRows(facts: GroupFacts) {
  const { group, closed, words, say } = facts;
  return (
    <tbody>
      <tr>
        <th colSpan={COLUMNS} scope="rowgroup">
          <GroupHead {...facts} />
        </th>
      </tr>
      {closed
        ? null
        : group.lines.map((line) => <BomRow key={line.key} {...{ line, words, say }} />)}
    </tbody>
  );
}

/** The same group on a phone, a list of blocks. */
export function BomGroupList(facts: GroupFacts) {
  const { group, closed, words, say } = facts;
  return (
    <section aria-label={words.group(group.group)}>
      <GroupHead {...facts} />
      {closed ? null : (
        <ul className="hg-bom-items">
          {group.lines.map((line) => (
            <BomItem key={line.key} {...{ line, words, say }} />
          ))}
        </ul>
      )}
    </section>
  );
}
