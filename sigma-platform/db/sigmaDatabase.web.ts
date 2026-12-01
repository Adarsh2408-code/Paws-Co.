import type { Database } from "@nozbe/watermelondb";

/**
 * Web bundle must not import `@nozbe/watermelondb/adapters/sqlite` (it pulls Node `better-sqlite3`).
 * Chat is persisted via `ChatStorage` + localStorage on web; this module is only imported for typing / symmetry.
 */
export function getSigmaDatabase(): Database {
  throw new Error("WatermelonDB is not used on web; use ChatStorage (localStorage) instead.");
}

export function resetSigmaDatabaseForTests(): void {
  // no-op
}
