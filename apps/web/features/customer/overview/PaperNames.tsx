'use client';
import type { Customer, CustomerNames } from '@raylinea/contracts';
import { CUSTOMER_NAME_MAX } from '@raylinea/domain';
import { type Fact, FactList, Input, ShellGlyph } from '@raylinea/ui';
import { useDealNames } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';
import type { CustomerFormState } from './use-customer-form';

type NameLine = CustomerNames['names'][number];

interface PaperNamesProps {
  readonly names: NonNullable<Customer['names']>;
  readonly form: CustomerFormState;
}

/**
 * The name as it stands on each paper. The state's help is refused when one letter differs, so the
 * letters that do are marked before anybody sends the papers in.
 */
export function PaperNames({ names, form }: PaperNamesProps) {
  const t = useT();
  const deal = useDealNames();
  const { customer, fact, setFact } = useCustomerPage();
  const { value, set } = form;
  const facts = names.names.map((line): Fact => {
    const label = t('customer.onPaper', { paper: deal.paper(line.paper) });
    return {
      key: `paper:${line.paper}`,
      label,
      value: line.state === 'missing' ? null : <NameOn line={line} />,
      field: customer.mayChange
        ? () => (
            <Input
              label={label}
              value={value.paperNames[line.paper] ?? ''}
              maxLength={CUSTOMER_NAME_MAX}
              onChange={(name) => set({ paperNames: { ...value.paperNames, [line.paper]: name } })}
            />
          )
        : undefined,
    };
  });
  return (
    <FactList
      title={t('customer.names')}
      isWide
      facts={facts}
      at={fact}
      onAt={setFact}
      more={<Result of={names.result} />}
    />
  );
}

/** The letters that differ from the first paper are red and underlined: the colour is not the only sign. */
function NameOn({ line: { name, state, pieces } }: { readonly line: NameLine }) {
  const t = useT();
  if (state !== 'different') return name;
  return (
    <>
      {pieces.map(({ text, isOther }, at) =>
        isOther ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one name, in their order
          <span key={at} className="text-destructive underline underline-offset-4">
            {text}
          </span>
        ) : (
          text
        ),
      )}
      <span className="block text-xs text-muted-foreground">{t('customer.nameDiffers')}</span>
    </>
  );
}

function Result({ of }: { readonly of: CustomerNames['result'] }) {
  const t = useT();
  if (of === 'open') return null;
  const isSame = of === 'same';
  return (
    <span className="inline-flex items-center gap-(--sp-1) text-sm text-muted-foreground">
      <ShellGlyph
        name={isSame ? 'check' : 'alert-circle'}
        size="dense"
        tone={isSame ? 'secondary' : 'danger'}
      />
      {isSame ? t('customer.namesSame') : t('customer.namesDiffer')}
    </span>
  );
}
