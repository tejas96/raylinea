import { release } from '../../lib/release';

export const dynamic = 'force-dynamic';

/** Which build the server runs, for a page that was open while a new one came. */
export async function GET(): Promise<Response> {
  return new Response(await release(), { headers: { 'cache-control': 'no-store' } });
}
