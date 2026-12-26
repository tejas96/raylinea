import { SITE_LOAD_MAX_KW } from '@raylinea/domain';
import { Text } from '../../primitives/Text/Text';
import { Input } from '../Input/Input';
import { useFormat } from '../MarketProvider/market-context';
import { SegmentedControl } from '../SegmentedControl/SegmentedControl';
import { Select } from '../Select/Select';
import {
  areaOptionsOf,
  districtFieldOf,
  operatorFieldOf,
  phaseOf,
  phaseOptionsOf,
  SITE_LOAD_MAX_LENGTH,
  type SiteConnectionFieldsProps,
} from './SiteDetails.logic';

/**
 * The connection, under its own overline: the state and its district, the operator, then the supply
 * phase and the sanctioned load. None is asked for — each can be filled later.
 */
export function SiteConnectionFields({
  form,
  areas,
  districts,
  operators,
  saving,
  acts,
  words,
}: SiteConnectionFieldsProps) {
  const format = useFormat();
  const district = districtFieldOf(form, districts, words);
  const operator = operatorFieldOf(form, areas, operators, words);
  return (
    <>
      <Text variant="overline" color="secondary" className="hg-site-over hg-site-wide">
        {words.connection}
      </Text>
      <Select
        label={words.state}
        value={form.area?.area}
        placeholder={words.statePlaceholder}
        closeLabel={words.closeList}
        options={areaOptionsOf(areas)}
        disabled={saving}
        helper={form.areaFromPlace ? words.fromPlace : undefined}
        onChange={acts.onArea}
      />
      <Select
        label={words.district}
        value={form.area?.district ?? undefined}
        placeholder={district.placeholder}
        closeLabel={words.closeList}
        options={[...districts]}
        disabled={saving || district.disabled}
        helper={district.helper}
        onChange={acts.onDistrict}
      />
      <Select
        className="hg-site-wide"
        label={words.operator}
        value={form.utilityOperator ?? undefined}
        placeholder={operator.placeholder}
        closeLabel={words.closeList}
        options={[...operators]}
        disabled={saving || operator.disabled}
        helper={operator.helper}
        onChange={acts.onOperator}
      />
      <SegmentedControl
        label={words.phase}
        fill
        value={form.supplyPhase ?? ''}
        options={phaseOptionsOf(words)}
        onChange={(value) => {
          const phase = phaseOf(value);
          if (phase !== null && !saving) acts.onPhase(phase);
        }}
      />
      <Input
        label={words.load}
        mono
        value={form.sanctionedLoad}
        maxLength={SITE_LOAD_MAX_LENGTH}
        trailing={
          <Text variant="body-sm" color="secondary" as="span">
            {words.loadUnit}
          </Text>
        }
        disabled={saving}
        helper={form.sanctionedLoad === '' ? words.loadLater : undefined}
        {...(form.loadFaults > 0 && { error: words.loadWrong(format.number(SITE_LOAD_MAX_KW)) })}
        focusRequest={form.loadFaults}
        onChange={acts.onLoad}
      />
    </>
  );
}
