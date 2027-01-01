/**
 * At most `limit` pieces of work at a time, the rest in line, first come first served: what one api
 * process may ask of a free service at once. Work that others wait on goes ahead of the line.
 */
export class AtMost {
  private running = 0;
  private readonly ahead: (() => void)[] = [];
  private readonly line: (() => void)[] = [];

  constructor(private readonly limit: number) {}

  async run<T>(work: () => Promise<T>, goesAhead = false): Promise<T> {
    if (this.running >= this.limit) {
      await new Promise<void>((go) => (goesAhead ? this.ahead : this.line).push(go));
    } else this.running += 1;
    try {
      return await work();
    } finally {
      // Its place goes to the next in line, or is given back.
      const next = this.ahead.shift() ?? this.line.shift();
      if (next === undefined) this.running -= 1;
      else next();
    }
  }
}
