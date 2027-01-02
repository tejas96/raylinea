/**
 * React draws a part again in the same moment when its code was there already, and then forgets where in
 * the tree it stands: each `useId` under it differs from the server's. Code that comes a turn later is right.
 */
export async function nextTurn<Code>(load: Promise<Code>): Promise<Code> {
  const code = await load;
  if (typeof window !== 'undefined') await new Promise((done) => window.setTimeout(done, 0));
  return code;
}
