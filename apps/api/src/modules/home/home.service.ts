import { Inject, Injectable } from '@nestjs/common';
import type { Home, HomeCounts, Waiting } from '@raylinea/contracts';
import { HOME_GROUPS, HOME_STEPS, inHomeOrder } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import {
  type HomeLineSource,
  HomeLines,
  HomeSteps,
  WaitingCounts,
  Welcomes,
} from '../../common/home/home-sources';

/** The first page. What stands on it each part of the product says itself. */
@Injectable()
export class HomeService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(HomeSteps) private readonly steps: HomeSteps,
    @Inject(HomeLines) private readonly lines: HomeLines,
    @Inject(WaitingCounts) private readonly counts: WaitingCounts,
    @Inject(Welcomes) private readonly welcomes: Welcomes,
  ) {}

  read(actor: Actor, limit: number): Promise<Home> {
    return this.db.read(actor.companyId, async (tx) => ({
      steps: await this.stepsOf(tx, actor),
      welcome: await this.welcomeOf(tx, actor),
      ...(await this.linesOf(tx, actor, limit)),
    }));
  }

  waiting(actor: Actor): Promise<Waiting[]> {
    return this.db.read(actor.companyId, async (tx) => {
      const { counts } = await this.linesOf(tx, actor, 1);
      const found: Waiting[] = [
        { place: 'home', count: counts.late + counts.today, isLate: counts.late > 0 },
      ];
      for (const { name, read } of this.counts.all()) {
        if (!actor.hiddenPages.has(name)) found.push({ place: name, ...(await read(tx, actor)) });
      }
      return found.filter(({ count }) => count > 0);
    });
  }

  private async welcomeOf(tx: CompanyTx, actor: Actor): Promise<Home['welcome']> {
    for (const source of this.welcomes.all()) {
      const welcome = await source.read(tx, actor);
      if (welcome !== null) return welcome;
    }
    return null;
  }

  /** In the order of the list, whichever module started first. */
  private async stepsOf(tx: CompanyTx, actor: Actor): Promise<Home['steps']> {
    const found: Home['steps'] = [];
    for (const name of HOME_STEPS) {
      const step = this.steps.named(name);
      if (step?.isFor(actor) !== true) continue;
      found.push({ name, isDone: await step.isDone(tx, actor) });
    }
    return found;
  }

  private async linesOf(tx: CompanyTx, actor: Actor, limit: number) {
    const answers: Awaited<ReturnType<HomeLineSource['read']>>[] = [];
    for (const source of this.lines.all()) answers.push(await source.read(tx, actor, limit));
    const sumOf = (group: keyof HomeCounts) =>
      answers.reduce((sum, { counts }) => sum + (counts[group] ?? 0), 0);
    const counts: HomeCounts = {
      late: sumOf('late'),
      today: sumOf('today'),
      next: sumOf('next'),
      others: sumOf('others'),
      tomorrow: sumOf('tomorrow'),
      noDay: sumOf('noDay'),
    };
    const placed = answers.flatMap(({ lines }) =>
      lines.map((line) => ({
        ...line,
        group: HOME_GROUPS.find((each) => each === line.group) ?? 'others',
      })),
    );
    return { lines: placed.sort(inHomeOrder).slice(0, limit), counts };
  }
}
