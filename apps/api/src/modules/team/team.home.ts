import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { Home, HomeLine } from '@raylinea/contracts';
import { dayAt } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { memberNames } from '../../common/db/versions';
import { HomeLines, HomeSteps, Welcomes } from '../../common/home/home-sources';
import { hasCompany, ownInvitations, takenInvitation } from './team.home.repository';

/** What the first page knows of the team: the first teammate, and invites that nobody took yet. */
@Injectable()
export class TeamHome implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(HomeSteps) private readonly steps: HomeSteps,
    @Inject(HomeLines) private readonly lines: HomeLines,
    @Inject(Welcomes) private readonly welcomes: Welcomes,
  ) {}

  onModuleInit(): void {
    this.steps.register({
      name: 'team.invite',
      isFor: ({ rights }) => rights.has('team.manage'),
      isDone: hasCompany,
    });
    this.lines.register({ name: 'team', read: linesOf });
    this.welcomes.register({ name: 'team', read: welcomeOf });
  }
}

/** Whoever came by an invite reads who asked them in. */
async function welcomeOf(tx: CompanyTx, actor: Actor): Promise<Home['welcome']> {
  const taken = await takenInvitation(tx, actor);
  if (taken === null) return null;
  const names = await memberNames(tx, actor.companyId, [taken.invitedBy]);
  return { invitedByName: names.get(taken.invitedBy) ?? null };
}

/** One's own invites: the other's turn while the link works, one's own again when it ran out. */
async function linesOf(tx: CompanyTx, actor: Actor, limit: number) {
  const counts = { late: 0, today: 0, others: 0, tomorrow: 0, noDay: 0 };
  if (!actor.rights.has('team.manage')) return { lines: [], counts };
  const now = new Date();
  const rows = await ownInvitations(tx, actor);
  const lines = rows.map((row): HomeLine => {
    const group = row.expiresAt <= now ? 'today' : 'others';
    counts[group] += 1;
    return {
      id: row.id,
      kind: 'team.invited',
      group,
      subject: { kind: 'invitation', id: row.id, label: row.name },
      personName: row.name,
      detail: null,
      day: dayAt(actor, row.renewedAt.getTime()),
      time: null,
    };
  });
  const first = (group: string) => lines.filter((line) => line.group === group).slice(0, limit);
  return { lines: [...first('today'), ...first('others')], counts };
}
