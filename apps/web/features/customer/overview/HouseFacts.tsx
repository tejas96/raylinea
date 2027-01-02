'use client';
import type { Site } from '@raylinea/contracts';
import { useCustomerActs, useMarketRules } from '@raylinea/data/react';
import { ROOF_TYPES, type RoofType } from '@raylinea/domain';
import { type Fact, FactList, PinMap, Select } from '@raylinea/ui';
import { SaveFailure, useAutosave, useDealNames, useMapTiles } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';

interface HouseForm {
  readonly roofType: RoofType | null;
}

/** Where the plant will stand: the place on the map, the address, the roof. */
export function HouseFacts({ site }: { readonly site: Site }) {
  const t = useT();
  const names = useDealNames();
  const rules = useMarketRules();
  const tiles = useMapTiles();
  const { customer, fact, setFact, open } = useCustomerPage();
  const { changeSite } = useCustomerActs();
  const roofOf = (type: string | null) => ROOF_TYPES.find((each) => each === type) ?? null;
  const form = useAutosave<HouseForm>({
    saved: { roofType: roofOf(site.roofType) },
    version: site.version,
    isFine: () => true,
    change: {
      ...changeSite,
      run: async (fields) => {
        const answer = await changeSite.run({ id: customer.id, siteId: site.id, ...fields });
        if (answer.kind !== 'done') return answer;
        const saved = answer.output.sites.find(({ id }) => id === site.id);
        return { kind: 'done', output: { version: saved?.version ?? site.version + 1 } };
      },
    },
  });
  const lines = rules.kind === 'ready' ? rules.value.addressLines(site.address) : [];
  const may = customer.mayChange;
  const facts: Fact[] = [
    {
      key: 'address',
      label: t('field.address'),
      value:
        lines.length === 0 ? null : <span className="whitespace-pre-line">{lines.join('\n')}</span>,
      onPress: may ? () => open('house', site.id) : undefined,
    },
    {
      key: `roof:${site.id}`,
      label: t('field.roofType'),
      value: form.value.roofType === null ? null : names.roof(form.value.roofType),
      field: may
        ? (done) => (
            <Select
              label={t('field.roofType')}
              startsOpen
              value={form.value.roofType ?? undefined}
              onChange={(type) => {
                form.set({ roofType: roofOf(type) });
                done();
              }}
              options={ROOF_TYPES.map((each) => ({ value: each, label: names.roof(each) }))}
            />
          )
        : undefined,
    },
  ];
  return (
    <FactList
      title={t('customer.house')}
      facts={facts}
      at={fact}
      onAt={setFact}
      foot={
        <>
          <SaveFailure of={form} />
          {site.pin === null || tiles === null ? null : (
            <PinMap
              label={t('customer.onMap')}
              tiles={tiles}
              instead={null}
              at={site.pin}
              near={null}
              isSmall
            />
          )}
        </>
      }
    />
  );
}
