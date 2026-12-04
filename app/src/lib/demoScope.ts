/** Full document navigation back to / restores the main app's independent stores. */
export const isClassWalkthrough =
  typeof window !== 'undefined' && /^\/in-class-demo\/?$/.test(window.location.pathname);
export function scopedDemoKey(key: string): string {
  return isClassWalkthrough ? `class-walkthrough:${key}` : key;
}
