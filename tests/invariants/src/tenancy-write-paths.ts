/** What the tenancy proofs assert with. */
export function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`tenancy: ${msg}`);
}

/** The write MUST be refused; any thrown error counts, so the acceptance is always proven first. */
export async function expectFail(p: Promise<unknown>, msg: string): Promise<void> {
  let failed = false;
  try {
    await p;
  } catch {
    failed = true;
  }
  assert(failed, msg);
}
