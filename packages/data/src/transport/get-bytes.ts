/**
 * The bytes behind a signed address of the store, for a page that looks inside a picture. Never from the
 * browser's own copy: a picture that was only drawn is kept there without the leave to read it.
 */
export async function getBytes(address: string, signal?: AbortSignal): Promise<Blob> {
  const answer = await fetch(address, { signal, cache: 'no-store', credentials: 'omit' });
  if (!answer.ok) throw new Error(`the store answered ${answer.status}`);
  return answer.blob();
}
