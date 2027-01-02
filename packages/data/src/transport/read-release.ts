import { openRequestDeadline } from './deadline';

/**
 * Which release of the app its own server has now; `null` while it does not answer. It is the page's
 * server and not the api, so there is no contract for it.
 */
export async function readRelease(address: string, signal?: AbortSignal): Promise<string | null> {
  const deadline = openRequestDeadline(signal);
  try {
    const answer = await fetch(address, { cache: 'no-store', signal: deadline.signal });
    return answer.ok ? (await answer.text()).trim() : null;
  } catch {
    return null;
  } finally {
    deadline.release();
  }
}
