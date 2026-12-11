/**
 * Switches used by the Demo Controls panel (browser only) to make the fake
 * API misbehave, so the bugs can be shown live. Tests use server.use() instead.
 */
export const demoConfig = {
  /** Every request returns HTTP 500. */
  failAll: false,
  /** Deletes return HTTP 500. */
  failDeletes: false,
  /** Add realistic latency. Shorter search queries are slower (to show races). */
  realisticLatency: true,
};
