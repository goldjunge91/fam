/**
 * Indirektion fuer den aktiven Account des geoeffneten lokalen Stores.
 *
 * Der Sync-Pfad (pull/sync-runner) braucht die Account-ID fuer Cursor-Scopes
 * und Query-Invalidierung, darf aber `@/lib/db/local-client` nicht statisch
 * importieren: der Client zieht native/ESM-Abhaengigkeiten in den
 * Modulgraphen, die der Integrationstest-Transform nicht laed. Die Registry
 * entkoppelt das — der local-client registriert sich beim Laden selbst.
 */
let resolveActiveAccountId: () => string | null = () => null;

export function registerActiveAccountResolver(resolver: () => string | null): void {
  resolveActiveAccountId = resolver;
}

/** Account des geoeffneten lokalen Stores; `null`, solange keiner aktiv ist. */
export function activeAccountId(): string | null {
  return resolveActiveAccountId();
}
