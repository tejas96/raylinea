'use client';
import { useLeadActs } from '@raylinea/data/react';
import type { ContactChannel } from '@raylinea/domain';
import { useChat, useSayFailure } from '../shared';
import type { useT } from './words';

/** The ways of writing that a press can open, in the order they are offered. */
export const WRITTEN: readonly ContactChannel[] = ['whatsapp', 'sms', 'mail'];

/** Why nobody can write to them: nothing is known, or they said so. */
export const noWayOf = (
  t: ReturnType<typeof useT>,
  { phone, email }: Pick<Reached, 'phone' | 'email'>,
) => t(phone === null && email === null ? 'customer.noWay' : 'customer.wantsNone');

export interface Reached {
  readonly phone: string | null;
  readonly email: string | null;
  /** The ways that the customer has and allows. */
  readonly channels: readonly string[];
  /** The sale on whose timeline it is written down. */
  readonly leadId: string | null;
}

/**
 * One press reaches the customer: the phone rings and the page is ready to write down how it went, or the
 * chat opens. That a message was written is kept, as nobody would note it by hand.
 */
export function useReachOf(): (customer: Reached, onCalled: () => void) => Reach {
  const chat = useChat();
  const sayFailure = useSayFailure();
  const { talk } = useLeadActs();
  return ({ phone, email, channels, leadId }, onCalled) => {
    const ways = new Set(channels);
    const openIn = (channel: ContactChannel) => {
      if (channel === 'whatsapp') chat(phone, '');
      else if (channel === 'sms') window.location.href = `sms:${phone ?? ''}`;
      else window.location.href = `mailto:${email ?? ''}`;
    };
    const keep = async (channel: ContactChannel) => {
      if (leadId === null) return;
      sayFailure(await talk.run({ id: leadId, kind: 'message', channel, result: 'opened' }));
    };
    return {
      canCall: phone !== null && ways.has('call'),
      call: (another) => {
        const number = another ?? phone;
        if (number === null) return;
        window.location.href = `tel:${number}`;
        if (leadId !== null) onCalled();
      },
      written: WRITTEN.filter((channel) => ways.has(channel)),
      write: (channel) => {
        openIn(channel);
        void keep(channel);
      },
    };
  };
}

export interface Reach {
  readonly canCall: boolean;
  /** `another`: the number of somebody of theirs. */
  readonly call: (another?: string) => void;
  readonly written: readonly ContactChannel[];
  readonly write: (channel: ContactChannel) => void;
}
