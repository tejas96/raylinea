'use client';
import type { Customer, Lead } from '@raylinea/contracts';
import { createContext, useContext } from 'react';

/** What opens beside the customer's page. A later part adds its panel here and in `CustomerPanels`. */
export const CUSTOMER_PANELS = [
  'talk',
  'visitOver',
  'followUp',
  'visit',
  'give',
  'lost',
  'askPapers',
  'house',
  'contact',
  'consent',
  'privacy',
  'same',
] as const;
export type CustomerPanel = (typeof CUSTOMER_PANELS)[number];

export interface CustomerPageState {
  readonly customer: Customer;
  /** The sale that the page shows; `null` for a customer whose sales the reader may not see. */
  readonly lead: Lead | null;
  /** All sales with this customer, the one at work first. */
  readonly leads: readonly Lead[];
  /** The panel that is open, and what it is about: the id of a contact, of a house. */
  readonly panel: { readonly name: CustomerPanel; readonly of: string | null } | null;
  readonly open: (name: CustomerPanel, of?: string) => void;
  readonly close: () => void;
  /** The fact that is being changed in place: one on the whole page. */
  readonly fact: string | null;
  readonly setFact: (key: string | null) => void;
  /** The part in view, kept in the address. */
  readonly part: string;
  readonly setPart: (part: string) => void;
}

const PageContext = createContext<CustomerPageState | null>(null);
export const CustomerPageProvider = PageContext.Provider;

/** The customer of this page, with what is open on it. */
export function useCustomerPage(): CustomerPageState {
  const state = useContext(PageContext);
  if (state === null) throw new Error('useCustomerPage outside of a customer page');
  return state;
}
