'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { ModelRow } from '@raylinea/data/react';
import { Button, ShellGlyph } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { WiringCard, type WiringFacts } from './StudioWiringCard';
import { InverterArt, WiringNote, WiringRow } from './StudioWiringParts';
import { inverterName } from './wiring-name';

/** What a model would carry here, or why it is not for this roof. */
function lineOf(row: ModelRow, { facts, all, others: rest }: ListFacts): TranslatedText {
  const words = facts.words.wiring.models;
  if (!row.fits) return words.why(row.why);
  const { count, panels, others, left, load, lines } = row;
  if (load === 'over') return words.over;
  if (left > 0) return words.most(all - left, all);
  if (lines !== null) return facts.words.wiring.small.lines(lines.count, lines.longest);
  if (rest > 0) {
    const own = words.onIt(panels[1]);
    return others === null ? own : words.both(own, words.others(others, rest));
  }
  return words.sized(count > 1 ? words.each(panels) : words.takesAll(panels[1]), load);
}

/** What every row of the list is said by. */
interface ListFacts {
  readonly facts: WiringFacts;
  /** The panels to carry. */
  readonly all: number;
  /** One of several changes, and so many others stand beside it; 0 where all change. */
  readonly others: number;
}

/** The tick on the one that stands now. */
const InUse = ({ label }: { label: TranslatedText }) => (
  <span className="hg-wiring-tag">
    <ShellGlyph name="check" size="xs" tone="current" />
    {label}
  </span>
);

/** Two of one brand and size are told apart by their model. */
function saidOf(row: ModelRow, list: ListFacts): TranslatedText {
  const line = lineOf(row, list);
  return row.twin ? list.facts.words.wiring.models.model(row.model, line) : line;
}

function ModelLine({ row, ...list }: ListFacts & { row: ModelRow }) {
  const { studio, words, say } = list.facts;
  const said = words.wiring.models;
  const count = row.fits && list.others === 0 ? row.count : 1;
  const end: ReactNode = row.inUse ? (
    <InUse label={said.inUse} />
  ) : row.picked ? (
    <InUse label={said.picked} />
  ) : row.stock === null ? null : (
    <span className="hg-wiring-tag hg-wiring-tag-quiet">{said.stock(row.stock)}</span>
  );
  return (
    <WiringRow
      lead={<InverterArt count={count} small={row.small === true} />}
      title={inverterName(row, words.wiring, say, count)}
      line={saidOf(row, list)}
      end={end}
      off={!row.fits}
      onPress={row.fits ? () => studio.wiring.moves.model(row.key) : null}
    />
  );
}

/**
 * Every inverter of the catalog with what it would carry (`E06`): the ones that fit first, each a press; one
 * that cannot work says why. `nth`: one of several changes, and each row says what the others get then.
 */
export function StudioWiringModels({
  facts,
  models,
  nth,
  others,
  failed,
  panels,
  added,
  onAdd,
}: {
  facts: WiringFacts;
  models: readonly ModelRow[] | null;
  nth: number | null;
  others: number;
  failed: boolean;
  /** The panels to carry. */
  panels: number;
  /** The one just added to the catalog: it stands first. */
  added: string | null;
  onAdd: (() => void) | null;
}) {
  const { studio, words } = facts;
  const { moves } = studio.wiring;
  const said = words.wiring.models;
  const rows = [...(models ?? [])].sort(
    (a, b) => Number(b.key === added) - Number(a.key === added),
  );
  return (
    <WiringCard
      facts={facts}
      part="models"
      title={nth === null ? said.title : said.one(nth)}
      sub={models === null ? null : words.wiring.offer.inCatalog(rows.length)}
      undo={false}
      busy={models === null && !failed}
      onClose={moves.close}
      foot={
        onAdd === null
          ? null
          : {
              act: (
                <Button variant="secondary" size="md" onClick={onAdd}>
                  {said.add}
                </Button>
              ),
            }
      }
    >
      {failed ? (
        <WiringNote tone="amber" title={said.failed} line={said.failedWhy} onPress={moves.retry} />
      ) : (
        <ul className="hg-wiring-list">
          {models === null
            ? ['a', 'b', 'c'].map((bone) => (
                <li key={bone} className="hg-wiring-row">
                  <span className="hg-panel-bone hg-wiring-art-bone" />
                  <span className="hg-wiring-said">
                    <span className="hg-panel-bone" />
                    <span className="hg-panel-bone" data-short />
                  </span>
                </li>
              ))
            : rows.map((row) => (
                <ModelLine
                  key={`${row.key}:${row.fits ? row.count : 0}`}
                  {...{ row, facts }}
                  {...{ all: panels, others }}
                />
              ))}
        </ul>
      )}
    </WiringCard>
  );
}
