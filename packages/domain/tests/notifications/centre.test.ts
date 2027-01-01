import { describe, expect, it } from 'vitest';
import {
  centreHorizonStart,
  NOTIFICATION_CENTRE_HORIZON_DAYS,
} from '../../src/notifications/centre';

const MS_PER_DAY = 24 * 60 * 60 * 1_000;
/* Epoch milliseconds both ways: the package constructs no Date, and neither does its test. */
const at = (stamp: string) => Date.parse(stamp);

describe('centreHorizonStart — how far back the centre reads', () => {
  it('starts exactly the horizon before now', () => {
    const now = at('2026-09-24T12:00:00Z');
    expect(now - centreHorizonStart(now)).toBe(NOTIFICATION_CENTRE_HORIZON_DAYS * MS_PER_DAY);
  });
});
