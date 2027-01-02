import type { RolePreset } from './roles';

/** The groups the rights page shows, in its order. */
export const RIGHT_GROUPS = ['sell', 'money', 'work', 'tasks', 'people', 'company'] as const;
export type RightGroup = (typeof RIGHT_GROUPS)[number];

/** Who starts with a right besides the owner. `admin` is written nowhere: it starts with all but `ownerOnly`. */
type Starter = Exclude<RolePreset, 'owner' | 'admin'>;

interface RightLine {
  readonly group: RightGroup;
  readonly start: readonly Starter[];
  /** Rights without which this one does nothing. */
  readonly needs?: readonly string[];
  readonly ownerOnly?: true;
}

const STAFF_BUT_FIELD = ['designer', 'projectManager', 'accounts'] as const;
const SEES_MONEY = ['money.see'] as const;
const SEES_PEOPLE = ['employee.see'] as const;
const SEES_PAY = ['employee.see', 'salary.see'] as const;

/**
 * Every right, by its permanent name: roles, routes and the log store it. Its words are `right.<name>`.
 * A new module adds its lines here, in the order the page shows them.
 */
export const RIGHTS = {
  // A partner from outside sees only the customers that they bring, and a technician only their own work.
  'lead.seeAll': { group: 'sell', start: STAFF_BUT_FIELD },
  'lead.assign': { group: 'sell', start: STAFF_BUT_FIELD },
  'lead.import': { group: 'sell', start: ['sales'] },
  // The list of all customers and the prices we buy at leave with a person who goes, so a seller asks for them.
  'lead.export': { group: 'sell', start: ['designer', 'projectManager'] },
  'lead.delete': { group: 'sell', start: [] },
  'proposal.delete': { group: 'sell', start: ['sales', 'designer', 'projectManager'] },
  'quote.seeCost': { group: 'sell', start: STAFF_BUT_FIELD, needs: SEES_MONEY },
  'design.unlock': { group: 'sell', start: ['projectManager'] },
  'discount.approve': { group: 'sell', start: [], needs: SEES_MONEY },
  'lead.editBoards': { group: 'sell', start: [] },

  'money.see': { group: 'money', start: ['sales', ...STAFF_BUT_FIELD, 'channelPartner'] },
  'money.seeOnHome': {
    group: 'money',
    start: ['projectManager', 'accounts', 'channelPartner'],
    needs: SEES_MONEY,
  },
  'price.seeBuying': { group: 'money', start: STAFF_BUT_FIELD, needs: SEES_MONEY },
  'payment.record': {
    group: 'money',
    start: ['sales', 'projectManager', 'accounts'],
    needs: SEES_MONEY,
  },
  'payment.delete': { group: 'money', start: ['accounts'], needs: SEES_MONEY },
  'project.editMoney': {
    group: 'money',
    start: ['projectManager', 'accounts'],
    needs: SEES_MONEY,
  },
  'expense.project': { group: 'money', start: ['projectManager', 'accounts'] },
  'expense.office': { group: 'money', start: ['accounts'] },
  'invoice.draft': {
    group: 'money',
    start: ['sales', 'projectManager', 'accounts'],
    needs: SEES_MONEY,
  },
  'invoice.issue': { group: 'money', start: ['accounts'], needs: ['money.see', 'invoice.draft'] },
  'partner.pay': { group: 'money', start: ['accounts'], needs: SEES_MONEY },
  'books.see': { group: 'money', start: ['accounts'], needs: SEES_MONEY },
  'books.keep': { group: 'money', start: ['accounts'], needs: ['money.see', 'books.see'] },

  'project.create': { group: 'work', start: ['sales', ...STAFF_BUT_FIELD] },
  'project.moveBack': { group: 'work', start: ['projectManager'] },
  'project.editBoards': { group: 'work', start: ['projectManager'] },
  'checklist.edit': { group: 'work', start: [] },
  'stock.change': { group: 'work', start: ['projectManager', 'accounts'] },
  'monitoring.manage': { group: 'work', start: ['projectManager'] },

  'task.use': { group: 'tasks', start: ['sales', ...STAFF_BUT_FIELD, 'fieldTechnician'] },
  'task.give': { group: 'tasks', start: ['sales', ...STAFF_BUT_FIELD], needs: ['task.use'] },
  'task.seeTeam': { group: 'tasks', start: [], needs: ['task.use'] },
  'task.manage': { group: 'tasks', start: [], needs: ['task.use', 'task.seeTeam'] },
  'automation.see': { group: 'tasks', start: [] },
  'automation.switch': { group: 'tasks', start: [], needs: ['automation.see'] },
  'automation.edit': { group: 'tasks', start: [], needs: ['automation.see'] },

  'employee.see': { group: 'people', start: ['accounts'] },
  'employee.edit': { group: 'people', start: [], needs: SEES_PEOPLE },
  'attendance.manage': { group: 'people', start: [], needs: SEES_PEOPLE },
  'hr.approve': { group: 'people', start: [], needs: SEES_PEOPLE },
  'hr.manage': { group: 'people', start: [], needs: SEES_PEOPLE },
  'asset.manage': { group: 'people', start: [] },
  'hiring.manage': { group: 'people', start: [] },
  'review.manage': { group: 'people', start: [] },
  'helpdesk.manage': { group: 'people', start: [] },
  'hr.report': { group: 'people', start: ['accounts'], needs: SEES_PEOPLE },
  'hr.settings': { group: 'people', start: [] },
  'salary.see': { group: 'people', start: ['accounts'], needs: SEES_PEOPLE },
  'payroll.run': { group: 'people', start: ['accounts'], needs: SEES_PAY },
  'payroll.approve': { group: 'people', start: ['accounts'], needs: SEES_PAY },
  'person.actAs': { group: 'people', start: [], ownerOnly: true },

  'team.manage': { group: 'company', start: [] },
  'role.manage': { group: 'company', start: [] },
  'company.edit': { group: 'company', start: [] },
  'company.numbers': { group: 'company', start: ['accounts'] },
  'log.see': { group: 'company', start: [] },
} as const satisfies Readonly<Record<string, RightLine>>;

export type Right = keyof typeof RIGHTS;

/** The same lines, each read as plain facts. */
const LINES: Readonly<Record<Right, RightLine>> = RIGHTS;

export const ALL_RIGHTS = Object.keys(RIGHTS) as readonly Right[];

/** A stored role or an older release can hold a name this release does not know. */
export function isRight(name: string): name is Right {
  return Object.hasOwn(RIGHTS, name);
}

export function rightGroupOf(right: Right): RightGroup {
  return LINES[right].group;
}

export function needsOf(right: Right): readonly Right[] {
  return (LINES[right].needs ?? []).filter(isRight);
}

/** What a ready role may do on the first day, and after a reset. */
export function startRightsOf(preset: RolePreset): readonly Right[] {
  if (preset === 'owner') return ALL_RIGHTS;
  if (preset === 'admin') return ALL_RIGHTS.filter((right) => LINES[right].ownerOnly !== true);
  return ALL_RIGHTS.filter((right) => LINES[right].start.includes(preset));
}
