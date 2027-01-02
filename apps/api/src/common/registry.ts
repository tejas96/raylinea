/**
 * A list that modules add to when they start (`onModuleInit`), so that `common/` never names a module
 * and a new part never edits an old one. Names are unique: two entries of one name are a mistake.
 */
export abstract class Registry<Entry extends { readonly name: string }> {
  private readonly entries = new Map<string, Entry>();

  register(entry: Entry): void {
    if (this.entries.has(entry.name)) {
      throw new Error(`${this.constructor.name} already holds an entry named ${entry.name}`);
    }
    this.entries.set(entry.name, entry);
  }

  all(): readonly Entry[] {
    return [...this.entries.values()];
  }

  named(name: string): Entry | undefined {
    return this.entries.get(name);
  }
}
