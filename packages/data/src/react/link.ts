import { ApiError } from '../errors/errors';

const OVER = ['LINK_OVER', 'VALIDATION_FAILED'];

/** The link of a mail ran out, was used, or came with a part cut off. */
export const isLinkOver = (error: unknown): boolean =>
  error instanceof ApiError && OVER.includes(error.code);
