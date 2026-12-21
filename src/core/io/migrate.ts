import { ImportFailure } from './errors';

export const CURRENT_SCHEMA_VERSION = 1;

/**
 * One pure function per version step. v1 is the first version, so the table is empty and
 * wired: a future version adds `2: (input) => ...` with a fixture per version, and the
 * loader applies them in order without mutating the file it was given.
 */
export const migrations: Record<
  number,
  (input: Record<string, unknown>) => Record<string, unknown>
> = {};

export function migrate(input: Record<string, unknown>): Record<string, unknown> {
  const rawVersion = input.schemaVersion;
  if (typeof rawVersion !== 'number' || !Number.isInteger(rawVersion) || rawVersion < 1) {
    throw new ImportFailure([{ code: 'invalid-field', field: 'schemaVersion' }]);
  }
  if (rawVersion > CURRENT_SCHEMA_VERSION) {
    throw new ImportFailure([
      { code: 'newer-version', field: 'schemaVersion', detail: String(rawVersion) },
    ]);
  }
  let current = input;
  let version = rawVersion;
  while (version < CURRENT_SCHEMA_VERSION) {
    const step = migrations[version + 1];
    if (!step) {
      throw new ImportFailure([
        { code: 'migration-missing', field: 'schemaVersion', detail: String(version + 1) },
      ]);
    }
    current = step(current);
    version += 1;
  }
  return current;
}
