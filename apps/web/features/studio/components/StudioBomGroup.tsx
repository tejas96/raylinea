'use client';
import type { BomGroupName, ShownGroup } from '@raylinea/domain';
import { Chip, IconButton, Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { type BomFacts, BomItem, BomRow } from './StudioBomLine';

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

export interface GroupFacts extends BomFacts {
  readonly group: ShownGroup;
  readonly closed: boolean;
  /** `null`: with only the lines changed by hand in sight, no group closes. */
  readonly onToggle: ((group: BomGroupName) => void) | null;
}

/** The head of a group: a press closes its lines, or opens them again; its + adds an item to it. */
function GroupHead({ group: { group, lines }, closed, words, may, acts, onToggle }: GroupFacts) {
  const items = lines.filter(({ counts }) => counts).length;
  const said = (
    <>
      <ShellGlyph name={GROUP_GLYPH[group]} size="md" tone="current" />
      <span className="hg-bom-group-said">
        <b>{words.group(group)}</b>
        {items === 0 ? null : <span>{words.items(items)}</span>}
      </span>
    </>
  );
  return (
    <div className="hg-bom-group-head">
      {onToggle === null ? (
        <div className="hg-bom-group">{said}</div>
      ) : (
        <Pressable
          className="hg-bom-group"
          accessibilityState={{ expanded: !closed }}
          onPress={() => onToggle(group)}
        >
          {said}
          <ShellGlyph name={closed ? 'chevron-right' : 'chevron'} size="md" tone="current" />
        </Pressable>
      )}
      {may ? (
        <IconButton
          className="hg-bom-group-add"
          label={words.change.addTo(words.group(group))}
          variant="ghost"
          onClick={() => {
            // What is added stands in it: a closed group opens.
            if (closed) onToggle?.(group);
            acts.startAdd(group);
          }}
        >
          <ShellGlyph name="plus" size="md" />
        </IconButton>
      ) : null}
    </div>
  );
}

/** What a job may need and no drawing says: one tap adds it. */
function Offers({ group: { offers }, words, say, acts }: GroupFacts) {
  return (
    <div className="hg-bom-offers">
      <span>{words.change.optional}</span>
      {offers.map((option) => (
        <Chip key={option} density="pick" glyph="plus" onClick={() => acts.addOption(option)}>
          {words.option(option, say)}
        </Chip>
      ))}
    </div>
  );
}

/** The columns of the laptop's table: the tick, the item, its three counts, their unit, the make and the note. */
const COLUMNS = 8;

/** A group of the BOM as a part of the laptop's table. */
export function BomGroupRows(facts: GroupFacts) {
  const { group, closed } = facts;
  return (
    <tbody>
      <tr>
        <th colSpan={COLUMNS} scope="rowgroup">
          <GroupHead {...facts} />
        </th>
      </tr>
      {closed ? null : group.lines.map((line) => <BomRow key={line.key} {...facts} line={line} />)}
      {closed || group.offers.length === 0 ? null : (
        <tr data-of="offers">
          <td />
          <td colSpan={COLUMNS - 1}>
            <Offers {...facts} />
          </td>
        </tr>
      )}
    </tbody>
  );
}

/** The same group on a phone, a list of blocks. */
export function BomGroupList(facts: GroupFacts) {
  const { group, closed, words } = facts;
  return (
    <section aria-label={words.group(group.group)}>
      <GroupHead {...facts} />
      {closed || group.lines.length === 0 ? null : (
        <ul className="hg-bom-items">
          {group.lines.map((line) => (
            <BomItem key={line.key} {...facts} line={line} />
          ))}
        </ul>
      )}
      {closed || group.offers.length === 0 ? null : <Offers {...facts} />}
    </section>
  );
}
