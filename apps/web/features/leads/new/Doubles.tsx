'use client';
import type { LeadDouble } from '@raylinea/contracts';
import { useLeadActs } from '@raylinea/data/react';
import { AnimatePresence, Banner, Button, useToast } from '@raylinea/ui';
import { addressOf, useDealNames, useGo, useSayFailure } from '../../shared';
import { useT } from './words';

interface DoublesProps {
  readonly of: readonly LeadDouble[];
  /** The one that is here already is used in place of a new one. */
  readonly onDone: () => void;
}

const SHOWN = 2;

/** Somebody with this number is here already: open them, or write down that they asked again. */
export function Doubles({ of, onDone }: DoublesProps) {
  return (
    <AnimatePresence initial={false}>
      {of.slice(0, SHOWN).map((double) => (
        <Double key={`${double.customerId}:${double.leadId}`} of={double} onDone={onDone} />
      ))}
    </AnimatePresence>
  );
}

function Double({ of, onDone }: { readonly of: LeadDouble; readonly onDone: () => void }) {
  const t = useT();
  const go = useGo();
  const toast = useToast();
  const names = useDealNames();
  const sayFailure = useSayFailure();
  const { askAgain } = useLeadActs();
  const { customerId, leadId, name, place, stageId, ownerName, maySee, isOpen } = of;
  const who = name ?? '';
  const stage = stageId === null ? '' : names.stageName(stageId);
  const open = () => {
    onDone();
    go(
      leadId === null
        ? (addressOf('customer', customerId) ?? '/leads')
        : `/customers/${customerId}?lead=${leadId}`,
    );
  };
  const again = async () => {
    if (leadId === null || !sayFailure(await askAgain.run({ id: leadId }))) return;
    open();
    toast.say({ tone: 'success', title: t('lead.askedAgain', { name: who }) });
  };
  const handled = ownerName === null ? t('lead.hasNobody') : t('lead.hasIt', { who: ownerName });
  const said = [place, stage, handled].filter((part) => part !== null && part !== '').join('. ');
  if (!maySee) {
    return <Banner tone="warning" title={t('lead.hereHidden')} message={handled} />;
  }
  return (
    <Banner
      tone="warning"
      title={t(of.by === 'address' ? 'lead.hereHouse' : 'lead.here', { name: who })}
      message={t('lead.hereWhat', { said })}
      act={
        <div className="flex flex-wrap gap-(--sp-2)">
          <Button size="sm" variant="secondary" onClick={open}>
            {t('lead.openIt')}
          </Button>
          {isOpen ? (
            <Button
              size="sm"
              variant="secondary"
              loading={askAgain.pending}
              onClick={() => void again()}
            >
              {t('lead.askAgain')}
            </Button>
          ) : null}
        </div>
      }
    />
  );
}
