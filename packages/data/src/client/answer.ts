import { normalizeClientError, toApiError } from '../errors/read-error';

interface Answer {
  readonly status: number;
  readonly body: unknown;
}

/**
 * The body of the one answer a caller wants; every other ends as a `DataError`. A repository's method is
 * this one line: `answerOf(api.task.read({ params: { id } }), 200)`.
 */
export async function answerOf<A extends Answer, const S extends A['status']>(
  sent: Promise<A>,
  wanted: S,
): Promise<Extract<A, { status: S }>['body']> {
  let answer: A;
  try {
    answer = await sent;
  } catch (error) {
    throw normalizeClientError(error);
  }
  if (answer.status === wanted) return (answer as Extract<A, { status: S }>).body;
  throw toApiError(answer);
}
