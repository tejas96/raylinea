'use server';
import { createProductCalls, type ProductCalls } from '@raylinea/data/server';
import { notFound } from 'next/navigation';
import { API_URL } from '../../lib/env';
import { testProductKey } from '../../lib/test-product';
import {
  companyCardOf,
  dealCardOf,
  proposalDefaultsOf,
  TEST_COMPANY,
  TEST_PEOPLE,
  type TestChoices,
  type TestDeal,
  type TestPerson,
} from './cards';

/** An action is an address of its own, so each one asks for the key again. */
function calls(): ProductCalls {
  const key = testProductKey();
  if (key === null) notFound();
  return createProductCalls(API_URL, key);
}

/** The company's two records, and the number that both went out with. */
async function sendCompanyOf(product: ProductCalls, choices: TestChoices): Promise<number> {
  const number = Date.now();
  await product.sendCompany(TEST_COMPANY, companyCardOf(number, choices));
  await product.sendProposalDefaults(TEST_COMPANY, proposalDefaultsOf(number, choices));
  return number;
}

/** Sends the company and the customer as they are now, and opens that customer's design. */
export async function openDeal(deal: TestDeal, choices: TestChoices): Promise<string> {
  const product = calls();
  const number = await sendCompanyOf(product, choices);
  const { dealId } = await product.sendDeal(TEST_COMPANY, deal, dealCardOf(number, deal, choices));
  // Made as an editor: a viewer and a person of other deals then see what they get of it.
  const editor = { company: TEST_COMPANY, person: TEST_PEOPLE[0].ref };
  const { designId } = await product.openDesign(editor, dealId);
  return `/designs/${designId}`;
}

/** Sends the company as it is now: who may come in, and if it is paused. */
export async function sendCompany(choices: TestChoices): Promise<void> {
  await sendCompanyOf(calls(), choices);
}

export async function lendToken(person: TestPerson): Promise<string> {
  return (await calls().lend({ company: TEST_COMPANY, person })).token;
}

/** All that the studio tells the product of a customer: the deal, then each design and each proposal of it. */
export async function readDeal(deal: TestDeal): Promise<string> {
  const product = calls();
  const read = await product.readDeal(TEST_COMPANY, deal);
  const designs = await Promise.all(
    read.designs.map(({ id }) => product.readDesign(TEST_COMPANY, deal, id)),
  );
  const proposals = await Promise.all(
    read.proposals.map(({ id }) => product.readProposal(TEST_COMPANY, deal, id)),
  );
  return JSON.stringify({ deal: read, designs, proposals }, null, 2);
}
