/** Shared simulation clock. Updated once per frame, read by every body. */
export const sim = {
  days: 0,
  seconds: 0,
}

/** Simulation speed: Earth completes one orbit in ~2.4 minutes at timeScale 1. */
export const DAYS_PER_SECOND = 2.5
