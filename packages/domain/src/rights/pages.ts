import type { RolePreset } from './roles';

const SELLERS = ['admin', 'sales', 'designer', 'projectManager'] as const;
const OFFICE_MONEY = ['admin', 'projectManager', 'accounts'] as const;
const EVERYONE = [...SELLERS, 'fieldTechnician', 'accounts', 'channelPartner'] as const;

/**
 * The pages a role can hide, each with the ready roles that see it on the first day. The owner sees
 * all. Home, the own profile and the company's settings are not here: nobody can lose them, and a
 * right guards the settings. Its words are `page.<name>`.
 */
export const PAGES = {
  inbox: ['admin', 'sales', 'projectManager'],
  leads: [...SELLERS, 'channelPartner'],
  quickQuote: [...SELLERS, 'channelPartner'],
  designs: [...SELLERS, 'channelPartner'],
  proposals: [...SELLERS, 'channelPartner'],
  studies: SELLERS,
  projects: EVERYONE,
  schedule: [...SELLERS, 'fieldTechnician'],
  surveys: [...SELLERS, 'fieldTechnician'],
  subsidy: ['admin', 'sales', 'projectManager', 'accounts'],
  stock: OFFICE_MONEY,
  purchases: OFFICE_MONEY,
  payments: OFFICE_MONEY,
  invoices: OFFICE_MONEY,
  partners: OFFICE_MONEY,
  service: ['admin', 'sales', 'projectManager', 'fieldTechnician'],
  monitoring: ['admin', 'projectManager', 'fieldTechnician'],
  customerActivity: ['admin', 'sales', 'projectManager'],
  tasks: EVERYONE,
  automations: EVERYONE,
  officeExpenses: EVERYONE,
  books: EVERYONE,
  people: EVERYONE,
} as const satisfies Readonly<Record<string, readonly Exclude<RolePreset, 'owner'>[]>>;

export type Page = keyof typeof PAGES;

const SEEN: Readonly<Record<Page, readonly RolePreset[]>> = PAGES;

export const ALL_PAGES = Object.keys(PAGES) as readonly Page[];

export function isPage(name: string): name is Page {
  return Object.hasOwn(PAGES, name);
}

export function startHiddenPagesOf(preset: RolePreset): readonly Page[] {
  return preset === 'owner' ? [] : ALL_PAGES.filter((page) => !SEEN[page].includes(preset));
}
