/**
 * The write side of the Settings screen (F11's "when do you cook" toggle). Kept out of the
 * screen itself, same convention as src/lib/kitchenActions.ts — DB-writing code lives in
 * src/lib, screens only call it.
 */
import { db } from './db';
import { USER_ID } from '../data/seed/buildSeed';
import type { CookTimePreference } from '../data/types';

/** F11: persists the user's cook-time preference; src/logic/recommendation.ts's isMealSlotEnabled reads it live via useUser(). */
export async function setCookTimePreference(preference: CookTimePreference): Promise<void> {
  await db.users.update(USER_ID, { cook_time_preference: preference });
}

/** "Ask to update My Fridge after checkout": OFF adds food automatically (src/screens/Checkout.tsx). */
export async function setAskFridgeUpdate(ask: boolean): Promise<void> {
  await db.users.update(USER_ID, { ask_fridge_update: ask });
}
