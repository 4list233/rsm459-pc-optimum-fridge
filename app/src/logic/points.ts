import { CHECK_IN_POINTS, STREAK_BONUS_DAYS, STREAK_BONUS_POINTS } from './constants';
import { isSameTorontoCalendarDay, torontoCalendarDayDiff } from './dateMath';

export interface CheckInState {
  pointsTotal: number;
  streakCount: number;
  lastCheckInAt: Date | null;
}

export interface CheckInResult {
  pointsAwarded: number;
  newPointsTotal: number;
  newStreakCount: number;
  streakBonusAwarded: boolean;
}

/**
 * F5 / PRD §3 assumptions: 500 pts per "Cooked it" (illustrative, not Loblaw-approved).
 * The streak counts consecutive *cooked days*, not consecutive check-ins, so it uses
 * Toronto-local calendar days (review finding #4) from the demo clock:
 *   - A second (or further) check-in on the same Toronto calendar day as the last one
 *     keeps the streak exactly as it was — it does not reset to 1 and does not increment —
 *     but still awards the base points, since the user really did cook again.
 *   - A check-in on the very next Toronto calendar day increments the streak.
 *   - Any bigger gap (or the very first check-in ever) resets the streak to 1.
 * The streak bonus is a one-time award the moment the streak reaches STREAK_BONUS_DAYS —
 * it does not re-fire on every day after that threshold, nor on a same-day re-check-in.
 */
export function recordCheckIn(current: CheckInState, now: Date): CheckInResult {
  if (current.lastCheckInAt !== null && isSameTorontoCalendarDay(current.lastCheckInAt, now)) {
    const pointsAwarded = CHECK_IN_POINTS;
    return {
      pointsAwarded,
      newPointsTotal: current.pointsTotal + pointsAwarded,
      newStreakCount: current.streakCount,
      streakBonusAwarded: false,
    };
  }

  const isConsecutive = current.lastCheckInAt !== null && torontoCalendarDayDiff(current.lastCheckInAt, now) === 1;
  const newStreakCount = isConsecutive ? current.streakCount + 1 : 1;
  const streakBonusAwarded = newStreakCount === STREAK_BONUS_DAYS;
  const pointsAwarded = CHECK_IN_POINTS + (streakBonusAwarded ? STREAK_BONUS_POINTS : 0);
  return {
    pointsAwarded,
    newPointsTotal: current.pointsTotal + pointsAwarded,
    newStreakCount,
    streakBonusAwarded,
  };
}
