const UNIQUE_VIOLATION = '23505';

function isDuplicate(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { code, cause } = error as { code?: unknown; cause?: unknown };
  return code === UNIQUE_VIOLATION || isDuplicate(cause);
}

/**
 * For a value that only one row may have. The change looks first, for a clear answer; of two at the same
 * moment the database refuses the later, and that gives the same answer here.
 */
export async function unlessTaken<T>(run: Promise<T>, refuse: () => never): Promise<T> {
  try {
    return await run;
  } catch (error) {
    if (isDuplicate(error)) return refuse();
    throw error;
  }
}
