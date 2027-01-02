'use client';
import type { OwnFieldRead } from '@raylinea/contracts';
import { useLeadListActs } from '@raylinea/data/react';
import { OWN_FIELD_KINDS } from '@raylinea/domain';
import { Menu, OrderList, Text, TextAct, useToast } from '@raylinea/ui';
import { useState } from 'react';
import { later, useSayFailure } from '../../shared';
import { useT } from './words';

const OwnFieldPanel = later(() => import('./OwnFieldPanel').then((file) => file.OwnFieldPanel));

/** What else this company asks of each lead. It stands on the lead, in the list, in the import and the file. */
export function OwnFields({ fields }: { readonly fields: readonly OwnFieldRead[] }) {
  const t = useT();
  const toast = useToast();
  const sayFailure = useSayFailure();
  const { orderOwnFields, removeOwnField, bringOwnField } = useLeadListActs();
  const [opened, setOpened] = useState<string | null>(null);
  const [isNew, setNew] = useState(false);
  const change = fields.find(({ id }) => id === opened) ?? null;
  const remove = async ({ id, name }: OwnFieldRead) => {
    if (!sayFailure(await removeOwnField.run(id))) return;
    toast.say({
      tone: 'success',
      title: t('leadSet.fieldGone', { name }),
      act: {
        label: t('leadSet.bringBack'),
        onPress: () => void bringOwnField.run(id).then(sayFailure),
      },
    });
  };
  return (
    <section className="flex flex-col gap-(--sp-3)">
      <div className="flex flex-col gap-(--sp-1)">
        <Text variant="heading" as="h2">
          {t('leadSet.ownFields')}
        </Text>
        <Text color="secondary">{t('leadSet.ownFieldsWhat')}</Text>
      </div>
      {fields.length === 0 ? null : (
        <OrderList
          label={t('leadSet.ownFields')}
          items={fields}
          keyOf={({ id }) => id}
          nameOf={({ name }) => name}
          onOrder={(ids) => void orderOwnFields.run([...ids]).then(sayFailure)}
        >
          {(field) => {
            const kind = OWN_FIELD_KINDS.find((each) => each === field.kind);
            return (
              <div className="flex items-center gap-(--sp-3) py-(--sp-2)">
                <span className="flex flex-1 flex-col wrap-anywhere">
                  <Text variant="label">{field.name}</Text>
                  <Text variant="caption" color="secondary">
                    {field.options.length > 0
                      ? field.options.join(', ')
                      : kind === undefined
                        ? null
                        : t(`leadSet.kind.${kind}`)}
                  </Text>
                </span>
                <Menu
                  label={t('leadSet.moreOf', { name: field.name })}
                  items={[
                    {
                      key: 'change',
                      label: t('leadSet.changeField'),
                      onSelect: () => setOpened(field.id),
                    },
                    {
                      key: 'remove',
                      label: t('leadSet.removeField'),
                      destructive: true,
                      onSelect: () => void remove(field),
                    },
                  ]}
                />
              </div>
            );
          }}
        </OrderList>
      )}
      <span className="text-sm">
        <TextAct onPress={() => setNew(true)}>{t('leadSet.addField')}</TextAct>
      </span>
      <OwnFieldPanel
        key={change === null ? 'none' : `${change.id}-${change.version}`}
        field={change}
        open={change !== null}
        onClose={() => setOpened(null)}
      />
      <OwnFieldPanel key="new" field={null} open={isNew} onClose={() => setNew(false)} />
    </section>
  );
}
