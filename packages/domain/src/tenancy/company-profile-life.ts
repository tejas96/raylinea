import type { CompanyProfilePart } from './company-profile';

/**
 * Where the company profile is met: `setup`, the skippable third step of a new
 * company's corridor; `settings`, the same profile behind `More`, revisited inside the shell.
 * The life decides the words, the chrome and what a save writes: only the setup
 * life records an onboarding step.
 */
export const COMPANY_PROFILE_LIVES = ['setup', 'settings'] as const;
export type CompanyProfileLife = (typeof COMPANY_PROFILE_LIVES)[number];

/**
 * The part a life opens on arrival when nothing is owed: setup the logo and the name, the part
 * already half answered; settings the two declarations, the reason to come back after setup
 * (`m-default`, `m-settings`; the brief's ruling 58).
 */
export const FIRST_OPEN_PART = {
  setup: 'identity',
  settings: 'declarations',
} as const satisfies Record<CompanyProfileLife, CompanyProfilePart>;

/**
 * Whether a save that came back says so: only in settings, where nothing
 * moves on, and only when it wrote — a logo the api refused stops the save before any write, and
 * its refusal is the answer. In setup the next step is the answer.
 */
export function announcesSave(life: CompanyProfileLife, logoRefused: boolean): boolean {
  return life === 'settings' && !logoRefused;
}
