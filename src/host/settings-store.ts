/**
 * Host-side atomic JSON persistence for `dsh-power-ui` settings.
 * Stores settings under `$DSH_HOME/power-ui/settings.json` (never modifying profile `cordis.patch.yml`).
 */

import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  DEFAULT_SETTINGS,
  mergeSettingsPatch,
  migratePersistedSettings,
  normalizeSettings,
  resetSettingsGroup,
  serializeSettingsDocument,
  type PowerUiSettings,
  type SettingsMigrationResult,
  type SettingsResetGroup,
} from '../shared/settings.ts';
import { PLUGIN_VERSION } from '../shared/version.ts';

export interface HostStoreContextLike {
  app?: {
    dataDir?: string;
  };
}

export interface SettingsStore {
  readonly filePath: string;
  get(): PowerUiSettings;
  getMigrationInfo(): SettingsMigrationResult;
  patch(patch: unknown): Promise<PowerUiSettings>;
  reset(group: SettingsResetGroup): Promise<PowerUiSettings>;
  flush(): Promise<void>;
}

/**
 * Resolves the settings file path inside `$DSH_HOME/power-ui/settings.json`
 * (or `~/.dsh/power-ui/settings.json`).
 */
export function resolveStorePath(_ctx?: HostStoreContextLike): string {
  const envHome = process.env.DSH_HOME?.trim();
  const baseDir = envHome && envHome.length > 0 ? envHome : path.join(os.homedir(), '.dsh');
  return path.join(baseDir, 'power-ui', 'settings.json');
}

function readInitialJsonObject(filePath: string): Record<string, unknown> | undefined {
  if (!existsSync(filePath)) return undefined;
  try {
    const raw = readFileSync(filePath, 'utf8');
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Fail-open on corrupt or unreadable settings.json: retain defaults cleanly.
  }
  return undefined;
}

async function renameWithRetry(fromPath: string, toPath: string): Promise<void> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await rename(fromPath, toPath);
      return;
    } catch (err) {
      lastError = err;
      const code = (err as NodeJS.ErrnoException).code;
      if (code !== 'EPERM' && code !== 'EBUSY' && code !== 'EACCES') throw err;
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 40 * (attempt + 1)));
    }
  }
  throw lastError;
}

async function writeJsonAtomic(filePath: string, payload: PowerUiSettings): Promise<void> {
  const dir = path.dirname(filePath);
  await mkdir(dir, { recursive: true });
  const tmpPath = path.join(dir, `.settings.tmp.${process.pid}.${randomUUID()}`);
  const documentPayload = serializeSettingsDocument(payload, PLUGIN_VERSION);
  const serialized = `${JSON.stringify(documentPayload, null, 2)}\n`;
  try {
    await writeFile(tmpPath, serialized, 'utf8');
    await renameWithRetry(tmpPath, filePath);
  } catch (err) {
    try {
      await rm(tmpPath, { force: true });
    } catch {
      // Ignore cleanup errors after failed write/rename.
    }
    throw err;
  }
}

/**
 * Creates a serialized, atomic settings store with priority:
 * `DEFAULT_SETTINGS` <- `initialConfig` <- migrated persisted `settings.json`.
 */
export function createSettingsStore(
  filePath: string,
  initialConfig?: Record<string, unknown>,
): SettingsStore {
  const baseline = initialConfig
    ? mergeSettingsPatch({ ...DEFAULT_SETTINGS }, initialConfig)
    : normalizeSettings({ ...DEFAULT_SETTINGS });
  const persisted = readInitialJsonObject(filePath);
  const initialMigration = persisted
    ? migratePersistedSettings(persisted, baseline)
    : {
        settings: baseline,
        schemaVersion: 1,
        previousSchemaVersion: 1,
        previousPluginVersion: PLUGIN_VERSION,
        migrated: false,
        downgradedFromFutureSchema: false,
      };
  let current: PowerUiSettings = initialMigration.settings;

  let writeQueue: Promise<void> = Promise.resolve();
  let migrationPersisted = !initialMigration.migrated;

  const enqueueWrite = (computeNext: () => PowerUiSettings): Promise<PowerUiSettings> => {
    const run = writeQueue.then(async () => {
      const next = computeNext();
      await writeJsonAtomic(filePath, next);
      current = next;
      return { ...current };
    });
    // Keep the queue alive even if a write fails so subsequent calls are not permanently rejected.
    writeQueue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  };

  // A successful legacy-schema migration is persisted once at startup, so later launches
  // do not repeat the same migration on every read.
  if (!migrationPersisted) {
    migrationPersisted = true;
    void enqueueWrite(() => current).catch(() => {
      // Keep the store usable even when the migrated snapshot cannot be written immediately.
    });
  }

  return {
    filePath,
    get(): PowerUiSettings {
      return { ...current };
    },
    getMigrationInfo(): SettingsMigrationResult {
      return { ...initialMigration, settings: { ...current } };
    },
    patch(patchData: unknown): Promise<PowerUiSettings> {
      return enqueueWrite(() => mergeSettingsPatch(current, patchData));
    },
    reset(group: SettingsResetGroup): Promise<PowerUiSettings> {
      return enqueueWrite(() => resetSettingsGroup(current, group));
    },
    flush(): Promise<void> {
      return writeQueue;
    },
  };
}
