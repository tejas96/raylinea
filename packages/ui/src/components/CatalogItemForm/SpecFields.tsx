import { optionalFolded, optionalGroupsOf, panelPowerOff } from '@raylinea/domain';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Explainer } from '../Explainer/Explainer';
import { Input } from '../Input/Input';
import { NumberField } from '../NumberField/NumberField';
import { RangeField } from '../RangeField/RangeField';
import { Select } from '../Select/Select';
import type { SpecCell } from './CatalogItemForm.layout';
import { OPTIONAL_COLUMNS, optionalCellOf, SPEC_LAYOUT } from './CatalogItemForm.layout';
import {
  choiceFieldOf,
  figureFieldOf,
  type SpecCellFacts,
  textFieldOf,
} from './CatalogItemForm.logic';
import { windowFieldOf } from './CatalogItemForm.window';
import './SpecFields.css';
import type { SpecFieldsProps, WideProps } from './CatalogItemForm.parts.types';

type CellProps = SpecCellFacts & { cell: SpecCell };

/**
 * The kind's typed specification, its rows and columns as the board lays them out
 * (`SPEC_LAYOUT`), then its optional values — folded behind *Add optional values* while every one
 * is blank, under *Optional* once one holds a figure or the fold was opened. The facts of no side
 * come first and need no head of their own.
 */
export function SpecFields(props: SpecFieldsProps & WideProps) {
  const layout = SPEC_LAYOUT[props.draft.kind];
  const off = panelPowerOff(props.draft);
  const rows = props.wide ? layout.wide : layout.narrow;
  return (
    <div className="hg-item-spec">
      {rows.map((row) => (
        <div
          key={row.cells.map((cell) => cell.path).join('|')}
          className="hg-item-grid"
          data-columns={row.columns}
        >
          {row.cells.map((cell) => (
            <SpecCellField key={cell.path} {...props} cell={cell} />
          ))}
        </div>
      ))}
      {off === null ? null : (
        <Banner kind="review-needed" title={props.words.powerOff(off)} density="functional" />
      )}
      <OptionalValues {...props} />
    </div>
  );
}

function OptionalValues(props: SpecFieldsProps & WideProps) {
  const { words, draft, disabled, onChange } = props;
  const ask = words.optionalAsk;
  const explainer =
    ask === null ? null : (
      <Explainer
        label={ask.label}
        title={ask.title}
        pages={ask.body}
        density="functional"
        placement="bottom"
      />
    );
  if (optionalFolded(draft)) {
    return (
      <div className="hg-item-optional-head">
        <Button
          variant="secondary"
          size="sm"
          disabled={disabled}
          icon={<ShellGlyph name="plus" size="sm" tone="primary" />}
          onClick={() => onChange({ type: 'unfold' })}
        >
          {words.addOptional}
        </Button>
        {explainer}
      </div>
    );
  }
  const groups = optionalGroupsOf(draft.kind);
  const columns = props.wide ? OPTIONAL_COLUMNS.wide : OPTIONAL_COLUMNS.narrow;
  return (
    <>
      <div className="hg-item-optional-head">
        <span className="hg-item-optional-title">{words.optional}</span>
        {explainer}
      </div>
      {groups.map(({ group, fields }) => (
        <div key={group} className="hg-item-group">
          {group === 'other' ? null : (
            <span className="hg-item-optional-title">{words.groups[group]}</span>
          )}
          <div className="hg-item-grid" data-columns={columns}>
            {fields.map((field) => (
              <SpecCellField key={field.path} {...props} cell={optionalCellOf(field)} />
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

/** One field of the block: a figure, a choice, a line of words, or the inverter's MPPT window. */
function SpecCellField({ cell, ...facts }: CellProps) {
  if (cell.as === 'window') return <RangeField {...windowFieldOf(facts, cell)} />;
  if (cell.as === 'number') return <NumberField {...figureFieldOf(facts, cell)} />;
  if (cell.as === 'text') return <Input {...textFieldOf(facts, cell)} />;
  return <Select {...choiceFieldOf(facts, cell)} />;
}
