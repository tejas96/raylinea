import type { SiteDataGap } from '@raylinea/domain';

/** An ask's answer, and what it said of why it has none. */
interface Asked<T> {
  readonly answer: T | null;
  readonly gaps: readonly SiteDataGap[];
}

/**
 * One ask of Google for a kept key at a time: an opening that needs what
 * another is still asking — a retry after a timeout, a second tab — waits for that answer and
 * pays nothing. A big map takes Google longer than the studio's 10 s wait, and the retry used to
 * pay for it again.
 */
export class AskOnce {
  private readonly asking = new Map<string, Promise<Asked<unknown>>>();

  async run<T>(
    key: string,
    gaps: Set<SiteDataGap>,
    ask: () => Promise<T | null>,
  ): Promise<T | null> {
    const running = this.asking.get(key) as Promise<Asked<T>> | undefined;
    if (running !== undefined) {
      // The waiter says what the asker said: not covered, not answered, capped — or nothing.
      const asked = await running;
      for (const gap of asked.gaps) gaps.add(gap);
      return asked.answer;
    }
    const before = new Set(gaps);
    const started = ask()
      .then((answer) => ({ answer, gaps: [...gaps].filter((gap) => !before.has(gap)) }))
      .finally(() => this.asking.delete(key));
    this.asking.set(key, started);
    return (await started).answer;
  }
}
