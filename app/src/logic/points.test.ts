import { describe, expect, it } from 'vitest';
import { recordCheckIn } from './points';
import { CHECK_IN_POINTS, STREAK_BONUS_POINTS } from './constants';

describe('points and streaks (F5)', () => {
  it('awards base points with streak 1 on the first-ever check-in', () => {
    const result = recordCheckIn({ pointsTotal: 0, streakCount: 0, lastCheckInAt: null }, new Date('2026-11-28T19:00:00Z'));
    expect(result.pointsAwarded).toBe(CHECK_IN_POINTS);
    expect(result.newStreakCount).toBe(1);
    expect(result.streakBonusAwarded).toBe(false);
  });

  it('increments the streak on a consecutive calendar day', () => {
    const result = recordCheckIn(
      { pointsTotal: 500, streakCount: 1, lastCheckInAt: new Date('2026-11-27T19:00:00Z') },
      new Date('2026-11-28T19:00:00Z')
    );
    expect(result.newStreakCount).toBe(2);
  });

  it('resets the streak after a missed day', () => {
    const result = recordCheckIn(
      { pointsTotal: 1000, streakCount: 2, lastCheckInAt: new Date('2026-11-25T19:00:00Z') },
      new Date('2026-11-28T19:00:00Z')
    );
    expect(result.newStreakCount).toBe(1);
  });

  it('awards the streak bonus exactly when the streak reaches 3', () => {
    const result = recordCheckIn(
      { pointsTotal: 1000, streakCount: 2, lastCheckInAt: new Date('2026-11-27T19:00:00Z') },
      new Date('2026-11-28T19:00:00Z')
    );
    expect(result.newStreakCount).toBe(3);
    expect(result.streakBonusAwarded).toBe(true);
    expect(result.pointsAwarded).toBe(CHECK_IN_POINTS + STREAK_BONUS_POINTS);
  });

  it('does not re-award the bonus on the 4th consecutive day', () => {
    const result = recordCheckIn(
      { pointsTotal: 2250, streakCount: 3, lastCheckInAt: new Date('2026-11-27T19:00:00Z') },
      new Date('2026-11-28T19:00:00Z')
    );
    expect(result.newStreakCount).toBe(4);
    expect(result.streakBonusAwarded).toBe(false);
    expect(result.pointsAwarded).toBe(CHECK_IN_POINTS);
  });

  describe('same-Toronto-day check-ins (review finding #4): lunch -> dinner same day -> next day', () => {
    it('lunch keeps the first-ever check-in at streak 1', () => {
      const lunch = recordCheckIn({ pointsTotal: 0, streakCount: 0, lastCheckInAt: null }, new Date('2026-11-28T17:00:00Z'));
      expect(lunch.newStreakCount).toBe(1);
      expect(lunch.pointsAwarded).toBe(CHECK_IN_POINTS);
    });

    it('a dinner check-in later the same Toronto day keeps the streak unchanged (not reset to 1, not incremented) and still awards points', () => {
      // 2026-11-28T17:00:00Z = noon EST Toronto (Nov 28). 2026-11-29T00:30:00Z = 7:30 PM
      // EST Toronto, still Nov 28 — the same Toronto calendar day as the lunch check-in.
      const dinner = recordCheckIn(
        { pointsTotal: 500, streakCount: 1, lastCheckInAt: new Date('2026-11-28T17:00:00Z') },
        new Date('2026-11-29T00:30:00.000Z')
      );
      expect(dinner.newStreakCount).toBe(1);
      expect(dinner.pointsAwarded).toBe(CHECK_IN_POINTS);
      expect(dinner.newPointsTotal).toBe(500 + CHECK_IN_POINTS);
      expect(dinner.streakBonusAwarded).toBe(false);
    });

    it('a check-in the next Toronto day after that increments the streak to 2', () => {
      const nextDay = recordCheckIn(
        { pointsTotal: 1000, streakCount: 1, lastCheckInAt: new Date('2026-11-29T00:30:00.000Z') }, // Nov 28 Toronto
        new Date('2026-11-29T19:00:00.000Z') // Nov 29 Toronto (2 PM EST)
      );
      expect(nextDay.newStreakCount).toBe(2);
      expect(nextDay.streakBonusAwarded).toBe(false);
    });
  });
});
