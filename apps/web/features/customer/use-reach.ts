'use client';
import { useCustomerPage } from './page-state';
import { type Reach, useReachOf } from './reach';

/** One press reaches the customer of this page. */
export function useReach(): Reach {
  const { customer, lead, open } = useCustomerPage();
  const reachOf = useReachOf();
  const { phone, email, channels } = customer;
  return reachOf({ phone, email, channels, leadId: lead?.id ?? null }, () => open('talk'));
}
