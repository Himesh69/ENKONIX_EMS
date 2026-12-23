import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateWorkingDays,
  isWorkingDay,
  calculateTotalSeconds,
  getDayStatus,
} from '../../src/utils/attendanceMath.ts';

describe('P0 Attendance Utilities', () => {
  it('excludes Saturdays and Sundays in isWorkingDay and calculateWorkingDays', () => {
    // 2026-12-23 is Wednesday, 2026-12-26 is Saturday, 2026-12-27 is Sunday
    assert.equal(isWorkingDay('2026-12-23'), true);
    assert.equal(isWorkingDay('2026-12-26'), false);
    assert.equal(isWorkingDay('2026-12-27'), false);
    assert.equal(calculateWorkingDays(2026, 12), 23);
  });

  it('handles midnight-crossing sessions without negative duration', () => {
    const secs = calculateTotalSeconds([
      { login: '10:00:00 PM', logout: '06:00:00 AM' },
    ]);
    assert.equal(secs, 8 * 3600);
  });

  it('classifies Present (>=9h), Half Day (>=4.5h), and Absent (<4.5h)', () => {
    assert.equal(getDayStatus(9 * 3600), 'Present');
    assert.equal(getDayStatus(5 * 3600), 'Half Day');
    assert.equal(getDayStatus(2 * 3600), 'Absent');
  });
});
