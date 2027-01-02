'use client';
import type { CompanyAccount } from '@raylinea/contracts';
import {
  type MarketRules,
  useAccess,
  useAccountActs,
  useAccounts,
  useMarketRules,
  useSaveAccount,
} from '@raylinea/data/react';
import { useReader } from '@raylinea/i18n/react';
import {
  Button,
  Menu,
  type MenuItem,
  PageHead,
  ReadFrame,
  SettingRow,
  Text,
  useToast,
} from '@raylinea/ui';
import { useState } from 'react';
import { useRefusal, useSayFailure } from '../../shared';
import { AccountPanel } from './AccountPanel';

type Open = CompanyAccount | 'new';

/** Where customers pay to. One account stands on invoices, and the owners hear of every change. */
export function PaidPart() {
  const { t } = useReader();
  const { can } = useAccess();
  const accounts = useAccounts();
  const rules = useMarketRules();
  const mayChange = can('books.keep');
  const [isOpen, setOpen] = useState(false);
  const [shown, setShown] = useState<Open>('new');
  const show = (which: Open) => {
    setShown(which);
    setOpen(true);
  };
  // The first account is the one thing to do here. With one, a second is rare.
  const hasOne = accounts.kind === 'ready' && accounts.value.length > 0;
  const add = (
    <Button onClick={() => show('new')} variant={hasOne ? 'secondary' : 'primary'}>
      {t('settings.accountAdd')}
    </Button>
  );
  return (
    <div>
      <PageHead
        title={t('settings.paid')}
        lead={t('settings.paidWhat')}
        act={mayChange ? add : undefined}
      />
      <ReadFrame read={accounts} isNone={() => false} empty={null} failed={t('settings.failed')}>
        {(all) =>
          all === null || rules.kind !== 'ready' ? null : (
            <>
              <AccountRows accounts={all} rules={rules.value} onChange={mayChange ? show : null} />
              <AccountPanel
                key={shown === 'new' ? `new:${all.length}` : `${shown.id}:${shown.version}`}
                saved={shown === 'new' ? null : shown}
                open={isOpen}
                onClose={() => setOpen(false)}
                rules={rules.value}
              />
            </>
          )
        }
      </ReadFrame>
    </div>
  );
}

interface AccountRowsProps {
  readonly accounts: readonly CompanyAccount[];
  readonly rules: MarketRules;
  /** `null` for who only looks. */
  readonly onChange: ((account: CompanyAccount) => void) | null;
}

function AccountRows({ accounts, rules, onChange }: AccountRowsProps) {
  const { t } = useReader();
  if (accounts.length === 0) {
    return (
      <Text color="secondary">
        {onChange === null ? t('settings.accountsNoneYet') : t('settings.accountsNone')}
      </Text>
    );
  }
  return accounts.map((account) => (
    <AccountRow
      key={account.id}
      account={account}
      isOnly={accounts.length === 1}
      rules={rules}
      onChange={onChange === null ? null : () => onChange(account)}
    />
  ));
}

interface AccountRowProps {
  readonly account: CompanyAccount;
  readonly isOnly: boolean;
  readonly rules: MarketRules;
  /** `null` for who only looks. */
  readonly onChange: (() => void) | null;
}

function AccountRow({ account, isOnly, rules, onChange }: AccountRowProps) {
  const { t, marketWords } = useReader();
  const { market, payments } = rules.pack;
  const acts = useAccountRowActs(account);
  const { fields, isOnInvoices } = account;
  const { holder, bank } = fields;
  const numbers = payments.accountFields.flatMap(({ name, label }) => {
    const value = fields[name] ?? '';
    if (value === '' || name === 'holder' || name === 'bank') return [];
    return [`${marketWords(label, `market.${market}.account.${name}`)} ${value}`];
  });
  const items: MenuItem[] = [
    ...(isOnInvoices
      ? []
      : [{ key: 'use', label: t('settings.accountUse'), onSelect: acts.putOnInvoices }]),
    {
      key: 'remove',
      label: t('settings.accountRemove'),
      destructive: true,
      disabled: isOnInvoices && !isOnly,
      disabledReason: isOnInvoices && !isOnly ? t('refusal.accountOnInvoices') : undefined,
      onSelect: acts.remove,
    },
  ];
  return (
    <SettingRow
      name={bank === undefined ? holder : t('settings.accountAt', { holder: holder ?? '', bank })}
      about={
        <span className="flex flex-col">
          <span>{numbers.join(', ')}</span>
          {isOnInvoices ? (
            <span className="text-foreground">{t('settings.accountOnInvoices')}</span>
          ) : null}
        </span>
      }
    >
      {onChange === null ? null : (
        <>
          <Button
            size="sm"
            variant="secondary"
            spokenName={t('me.changeOf', { name: numbers[0] ?? holder ?? '' })}
            onClick={onChange}
          >
            {t('me.change')}
          </Button>
          <Menu
            label={t('settings.accountMore', { name: numbers[0] ?? holder ?? '' })}
            items={items}
          />
        </>
      )}
    </SettingRow>
  );
}

function useAccountRowActs({ id, whole }: CompanyAccount) {
  const { t } = useReader();
  const say = useRefusal();
  const sayFailure = useSayFailure();
  const toast = useToast();
  const { putOnInvoices, remove } = useAccountActs();
  const save = useSaveAccount();
  const gone = async (): Promise<void> => {
    const answer = await remove.run(id);
    if (answer.kind === 'failed') toast.say({ tone: 'danger', title: say(answer.error) });
    if (answer.kind !== 'done' || whole === null) return;
    toast.say({
      tone: 'success',
      title: t('settings.accountGone'),
      act: { label: t('save.undo'), onPress: () => void save.run({ fields: whole }) },
    });
  };
  return {
    putOnInvoices: () => void putOnInvoices.run(id).then(sayFailure),
    remove: () => void gone(),
  };
}
