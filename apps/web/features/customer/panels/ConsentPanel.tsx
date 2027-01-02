'use client';
import type { Customer } from '@raylinea/contracts';
import { useCustomerActs } from '@raylinea/data/react';
import {
  CONSENT_PURPOSES,
  CONSENT_WAYS,
  CONTACT_CHANNELS,
  type ConsentPurpose,
  type ConsentWay,
} from '@raylinea/domain';
import { Button, Input, Select, SidePanel, Text, TextAct } from '@raylinea/ui';
import { useState } from 'react';
import { Failure, useCheck, useDealNames, useMoment } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';
import { Informed } from './Informed';

interface ConsentPanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

type View = Customer['consents'][number];
type Asked = { readonly view: View; readonly state: 'given' | 'stopped' };

/** What the company may send, by which way, and on whose word. A stop counts from the minute it is written. */
export function ConsentPanel({ open, onClose }: ConsentPanelProps) {
  const t = useT();
  const { customer } = useCustomerPage();
  const [asked, setAsked] = useState<Asked | null>(null);
  return (
    <SidePanel
      open={open}
      onClose={() => {
        setAsked(null);
        onClose();
      }}
      title={t('customer.mayWeWrite')}
    >
      <div className="flex flex-col gap-(--sp-12)">
        <Informed />
        {CONSENT_PURPOSES.map((purpose) => (
          <Purpose
            key={purpose}
            purpose={purpose}
            views={customer.consents.filter((each) => each.purpose === purpose)}
            asked={asked}
            onAsk={setAsked}
          />
        ))}
      </div>
    </SidePanel>
  );
}

interface PurposeProps {
  readonly purpose: ConsentPurpose;
  readonly views: readonly View[];
  readonly asked: Asked | null;
  readonly onAsk: (asked: Asked | null) => void;
}

function Purpose({ purpose, views, asked, onAsk }: PurposeProps) {
  const t = useT();
  const names = useDealNames();
  const said = useSaid();
  const { customer } = useCustomerPage();
  return (
    <section className="flex flex-col gap-(--sp-2)">
      <Text as="h3" variant="heading">
        {t(`consentPurpose.${purpose}`)}
      </Text>
      <Text color="secondary">
        {purpose === 'advert' ? t('customer.forAdvert') : t('customer.forOrder')}
      </Text>
      <ul className="flex flex-col">
        {views.map((view) => {
          const isAsked = asked?.view.channel === view.channel && asked.view.purpose === purpose;
          return (
            <li
              key={view.channel}
              className="flex flex-col gap-(--sp-3) border-0 border-b border-solid border-border py-(--sp-3) last:border-b-0"
            >
              <div className="flex items-start justify-between gap-(--sp-4) text-sm">
                <div className="flex flex-col wrap-anywhere">
                  <span className="text-foreground">{names.channel(view.channel)}</span>
                  <span className="text-muted-foreground">{said(view)}</span>
                </div>
                {customer.mayChange && !isAsked ? (
                  <TextAct
                    onPress={() =>
                      onAsk({
                        view,
                        state: view.state === 'given' || view.may ? 'stopped' : 'given',
                      })
                    }
                  >
                    {view.state === 'given' || view.may
                      ? t('customer.theySaidStop')
                      : t('customer.theySaidYes')}
                  </TextAct>
                ) : null}
              </div>
              {isAsked && asked !== null ? (
                <HowSaid asked={asked} onDone={() => onAsk(null)} />
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Why the company may write, or may not, with the day it stands on. */
function useSaid() {
  const t = useT();
  const { dateOf } = useMoment();
  return ({ why, on, until, writtenByName }: View) => {
    const day = on === null ? '' : dateOf(on);
    const said = {
      given: () => t('customer.whyGiven', { day, who: writtenByName ?? '' }),
      stopped: () => t('customer.whyStopped', { day }),
      enquiry: () => t('customer.whyEnquiry', { day: until === null ? '' : dateOf(until) }),
      needsYes: () => t('customer.whyNeedsYes'),
      needsSignedYes: () => t('customer.whyNeedsSignedYes'),
      never: () => t('customer.whyNever'),
      free: () => t('customer.whyFree'),
    };
    return (said[why as keyof typeof said] ?? said.needsYes)();
  };
}

/** How they said it: the proof that somebody may ask for years later. */
function HowSaid({ asked, onDone }: { readonly asked: Asked; readonly onDone: () => void }) {
  const t = useT();
  const names = useDealNames();
  const { customer } = useCustomerPage();
  const { consent } = useCustomerActs();
  const [way, setWay] = useState<ConsentWay | null>(null);
  const [words, setWords] = useState('');
  const check = useCheck<'way' | 'words'>();
  const { view, state } = asked;
  const channel = CONTACT_CHANNELS.find((each) => each === view.channel);
  const purpose = CONSENT_PURPOSES.find((each) => each === view.purpose);
  const send = async (isForAll: boolean) => {
    const isMissing = state === 'given' && words.trim() === '';
    const isWhole = check.passes([
      ['way', way === null ? t('customer.wayMissing') : null],
      ['words', isMissing ? t('customer.wordsMissing') : null],
    ]);
    if (!isWhole || way === null || purpose === undefined) return;
    const answer = await consent.run({
      id: customer.id,
      purpose,
      state,
      way,
      words: words.trim() === '' ? null : words,
      ...(isForAll || channel === undefined ? {} : { channel }),
    });
    if (answer.kind === 'done') onDone();
  };
  return (
    <div className="flex flex-col gap-(--sp-3)">
      <Select
        label={t('customer.howSaid')}
        value={way ?? undefined}
        error={check.errorOf('way')}
        onChange={(next) => {
          check.forget('way');
          setWay(CONSENT_WAYS.find((each) => each === next) ?? null);
        }}
        options={CONSENT_WAYS.map((each) => ({ value: each, label: t(`consentWay.${each}`) }))}
      />
      <Input
        label={state === 'given' ? t('customer.theirWords') : t('customer.theirStopWords')}
        value={words}
        {...check.field('words', setWords)}
      />
      <Failure of={consent.failure} />
      <div className="flex flex-wrap gap-(--sp-2)">
        <Button size="sm" loading={consent.pending} onClick={() => void send(false)}>
          {state === 'given'
            ? t('customer.writeYes', { channel: names.channel(view.channel) })
            : t('customer.writeStop', { channel: names.channel(view.channel) })}
        </Button>
        {state === 'stopped' ? (
          <Button
            size="sm"
            variant="secondary"
            disabled={consent.pending}
            onClick={() => void send(true)}
          >
            {t('customer.stopAll')}
          </Button>
        ) : null}
        <Button size="sm" variant="ghost" onClick={onDone}>
          {t('save.cancel')}
        </Button>
      </div>
    </div>
  );
}
