import { Banner } from '../Banner/Banner';
import { CATALOG_KIND_LEADING } from '../CatalogItems/CatalogItems.rows';
import { Badge } from '../Chip/Chip';
import { FactRow } from '../FactRow/FactRow';
import { FactRows } from '../FactRow/FactRows';
import { Input } from '../Input/Input';
import { LoadingBars } from '../LoadingBars/LoadingBars';
import { NumberField } from '../NumberField/NumberField';
import { Select } from '../Select/Select';
import {
  bodyHeadOf,
  itemFieldsOf,
  priceFieldOf,
  SPEC_LOADING_BARS,
  schemeRowsOf,
} from './CatalogItemForm.logic';
import type { FieldFocus } from './CatalogItemForm.parts.types';
import type { CatalogItemFormProps } from './CatalogItemForm.types';
import { ItemCard } from './ItemCard';
import { SchemeSwitchRow } from './SchemeSwitchRow';
import { SheetAccelerator } from './SheetAccelerator';
import { SpecFields } from './SpecFields';
import { useRefusedField } from './use-refused-field';

interface BodyProps {
  props: CatalogItemFormProps;
  /** `useSidePanelWide`'s answer. */
  wide: boolean;
}

/** A card with fields a refused send may land focus on. */
interface CardProps extends BodyProps {
  focus: FieldFocus;
}

/**
 * The add form's body, top to bottom: the pre-fill's banner or the spreadsheet
 * tile with *What this form needs*, then the item, its specification, its
 * certification and — for a person who may write one — its price; on a wide panel the last
 * two side by side.
 */
export function ItemFormBody({ props, wide }: BodyProps) {
  const head = bodyHeadOf(props);
  const focus = useRefusedField(props);
  const { words } = props;
  return (
    <div className="hg-item-form" data-wide={wide}>
      {head.banner === null ? null : (
        <Banner kind="review-needed" title={head.banner} density="functional" />
      )}
      {head.spreadsheet === null ? null : (
        <SheetAccelerator
          title={words.spreadsheet}
          sub={words.spreadsheetSub}
          disabled={props.saving}
          wide={wide}
          onPress={head.spreadsheet}
        />
      )}
      {head.needs ? <FormNeeds words={words} /> : null}
      <TheItemCard props={props} wide={wide} focus={focus} />
      <SpecificationCard props={props} wide={wide} focus={focus} />
      <CertificationAndPrice props={props} wide={wide} focus={focus} />
    </div>
  );
}

function FormNeeds({ words }: { words: CatalogItemFormProps['words'] }) {
  const { needs } = words;
  return (
    <FactRows label={needs.label} density="functional">
      <FactRow label={needs.needed} values={[...needs.neededValues]} />
      <FactRow label={needs.optional} values={[...needs.optionalValues]} />
    </FactRows>
  );
}

function TheItemCard({ props, wide, focus }: CardProps) {
  const leading = CATALOG_KIND_LEADING[props.draft.kind];
  const fields = itemFieldsOf(props, focus);
  return (
    <ItemCard glyph={leading.glyph} hue={leading.hue} title={props.words.theItem} wide={wide}>
      {wide ? (
        <div className="hg-item-grid" data-columns={3}>
          <Select {...fields.kind} />
          <Input {...fields.brand} />
          <Input {...fields.model} />
        </div>
      ) : (
        <>
          <Select {...fields.kind} />
          <div className="hg-item-grid" data-columns={2}>
            <Input {...fields.brand} />
            <Input {...fields.model} />
          </div>
        </>
      )}
    </ItemCard>
  );
}

function SpecificationCard({ props, wide, focus }: CardProps) {
  const { words } = props;
  const loading = props.read.kind === 'loading';
  return (
    <ItemCard
      glyph="bolt"
      hue="teal"
      title={words.specification}
      wide={wide}
      trailing={
        loading ? null : (
          <Badge tone="neutral" density="functional">
            {words.yourOwn}
          </Badge>
        )
      }
    >
      {loading ? (
        <LoadingBars
          className="hg-item-spec-loading"
          label={words.loading}
          bars={SPEC_LOADING_BARS}
        />
      ) : (
        <SpecFields
          draft={props.draft}
          words={words}
          failures={props.failures}
          focus={focus}
          disabled={props.saving}
          wide={wide}
          onChange={props.onChange}
        />
      )}
    </ItemCard>
  );
}

/** Certification and Price: side by side on a wide panel, else each full width. */
function CertificationAndPrice({ props, wide, focus }: CardProps) {
  const certification =
    props.schemes.length === 0 ? null : (
      <CertificationCard props={props} wide={wide} focus={focus} />
    );
  const price = props.priced ? <PriceCard props={props} wide={wide} focus={focus} /> : null;
  if (wide && certification !== null && price !== null) {
    return (
      <div className="hg-item-form-pair">
        {certification}
        {price}
      </div>
    );
  }
  return (
    <>
      {certification}
      {price}
    </>
  );
}

function CertificationCard({ props, wide, focus }: CardProps) {
  return (
    <ItemCard glyph="shield-check" hue="plum" title={props.words.certification} wide={wide}>
      {schemeRowsOf(props, focus).map((row) => (
        <SchemeSwitchRow key={row.scheme} {...row} onChange={props.onChange} />
      ))}
      <p className="hg-item-card-note">{props.words.schemeNote}</p>
    </ItemCard>
  );
}

function PriceCard({ props, wide, focus }: CardProps) {
  const { priceNote } = props.words;
  return (
    <ItemCard glyph="rupee" hue="ocean" title={props.words.price} wide={wide}>
      <NumberField {...priceFieldOf(props, focus)} />
      {priceNote === null ? null : <p className="hg-item-card-note">{priceNote}</p>}
    </ItemCard>
  );
}
