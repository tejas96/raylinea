import { settingsRowPath } from '../settings';

/** Billing's address under the settings list (`SETTINGS_SEGMENT.billing`). */
export const BILLING_PATH = settingsRowPath('billing');

/** The plans' address, under billing's. */
export const BILLING_PLANS_PATH = `${BILLING_PATH}/plans`;
