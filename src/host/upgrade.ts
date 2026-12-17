/**
 * Host-side plugin version metadata & manual GitHub Release update checker.
 * Never triggers background requests automatically; runs strictly on `/__pui/version/check`.
 */

import { SETTINGS_SCHEMA_VERSION, type SettingsMigrationResult } from '../shared/settings.ts';
import {
  buildCliUpgradeCommand,
  buildReleaseTarballUrl,
  DSH_ENGINE_RANGE,
  GITHUB_LATEST_RELEASE_API,
  GITHUB_RELEASES_URL,
  GITHUB_REPO_URL,
  isUpdateAvailable,
  parseSemver,
  PLUGIN_ID,
  PLUGIN_VERSION,
  sanitizeHttpsUrl,
  type UpdateCheckResult,
} from '../shared/version.ts';

export interface LocalVersionInfo {
  readonly ok: true;
  readonly pluginId: string;
  readonly version: string;
  readonly schemaVersion: number;
  readonly dshEngine: string;
  readonly repoUrl: string;
  readonly releasesUrl: string;
  readonly migration?: {
    readonly previousSchemaVersion: number;
    readonly previousPluginVersion: string | null;
    readonly migrated: boolean;
    readonly downgradedFromFutureSchema: boolean;
  };
}

export interface UpdateCheckerDeps {
  readonly currentVersion?: string;
  readonly releaseApiUrl?: string;
  readonly webLatestReleaseUrl?: string;
  readonly timeoutMs?: number;
  readonly fetchImpl?: typeof fetch;
  readonly getMigrationInfo?: () => SettingsMigrationResult;
}

export interface UpdateCheckerService {
  getLocalInfo(): LocalVersionInfo;
  checkForUpdates(): Promise<UpdateCheckResult>;
}

function resolveTarballAssetUrl(assets: unknown, latestVersion: string): string {
  const expectedName = `${PLUGIN_ID}-${latestVersion}.tgz`;
  if (Array.isArray(assets)) {
    for (const item of assets) {
      if (typeof item !== 'object' || item === null) continue;
      const rec = item as Record<string, unknown>;
      if (rec.name === expectedName && typeof rec.browser_download_url === 'string') {
        return sanitizeHttpsUrl(rec.browser_download_url, buildReleaseTarballUrl(latestVersion));
      }
    }
    for (const item of assets) {
      if (typeof item !== 'object' || item === null) continue;
      const rec = item as Record<string, unknown>;
      if (typeof rec.name === 'string' && rec.name.endsWith('.tgz') && typeof rec.browser_download_url === 'string') {
        return sanitizeHttpsUrl(rec.browser_download_url, buildReleaseTarballUrl(latestVersion));
      }
    }
  }
  return buildReleaseTarballUrl(latestVersion);
}

/** Creates an on-demand GitHub Releases SemVer update checker with single-flight dedupe. */
export function createUpdateChecker(deps: UpdateCheckerDeps = {}): UpdateCheckerService {
  const currentVersion = deps.currentVersion ?? PLUGIN_VERSION;
  const releaseApiUrl = deps.releaseApiUrl ?? GITHUB_LATEST_RELEASE_API;
  const webLatestReleaseUrl = deps.webLatestReleaseUrl ?? `${GITHUB_RELEASES_URL}/latest`;
  const timeoutMs = deps.timeoutMs ?? 5000;
  const fetchFn: typeof fetch | undefined =
    deps.fetchImpl ?? (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : undefined);

  let inFlight: Promise<UpdateCheckResult> | null = null;

  const tryWebRedirectFallback = async (checkedAt: string): Promise<UpdateCheckResult | null> => {
    if (!fetchFn) return null;
    try {
      const webRes = await fetchFn(webLatestReleaseUrl, {
        method: 'GET',
        redirect: 'follow',
        headers: {
          'user-agent': `${PLUGIN_ID}/${currentVersion}`,
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!webRes.ok) return null;
      const finalUrl = sanitizeHttpsUrl(webRes.url, '');
      const tagMatch = /\/releases\/tag\/([^/?#]+)/i.exec(finalUrl);
      const rawTag = tagMatch?.[1] ? decodeURIComponent(tagMatch[1]) : '';
      const parsedLatest = parseSemver(rawTag);
      if (!parsedLatest) return null;
      const latestVersion = parsedLatest.raw;
      const updateAvailable = isUpdateAvailable(currentVersion, latestVersion);
      const tarballUrl = buildReleaseTarballUrl(latestVersion);
      return {
        ok: true,
        currentVersion,
        latestVersion,
        updateAvailable,
        releaseUrl: finalUrl,
        tarballUrl,
        cliUpgradeCommand: buildCliUpgradeCommand(tarballUrl),
        publishedAt: null,
        code: updateAvailable ? 'UPDATE_AVAILABLE' : 'UP_TO_DATE',
        checkedAt,
      };
    } catch {
      return null;
    }
  };

  const runCheck = async (): Promise<UpdateCheckResult> => {
    const checkedAt = new Date().toISOString();
    if (!fetchFn) {
      return {
        ok: false,
        currentVersion,
        updateAvailable: false,
        releaseUrl: GITHUB_RELEASES_URL,
        code: 'UPDATE_CHECK_FAILED',
        error: 'Host fetch runtime is unavailable',
        checkedAt,
      };
    }

    try {
      const response = await fetchFn(releaseApiUrl, {
        method: 'GET',
        headers: {
          accept: 'application/vnd.github+json',
          'user-agent': `${PLUGIN_ID}/${currentVersion}`,
        },
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (response.status === 403 || response.status === 429) {
        const fallbackResult = await tryWebRedirectFallback(checkedAt);
        if (fallbackResult) return fallbackResult;
        return {
          ok: false,
          currentVersion,
          updateAvailable: false,
          releaseUrl: GITHUB_RELEASES_URL,
          code: 'RATE_LIMITED',
          error: `GitHub API HTTP ${response.status}`,
          checkedAt,
        };
      }

      if (!response.ok) {
        return {
          ok: false,
          currentVersion,
          updateAvailable: false,
          releaseUrl: GITHUB_RELEASES_URL,
          code: 'UPDATE_CHECK_FAILED',
          error: `GitHub API HTTP ${response.status}`,
          checkedAt,
        };
      }

      const payload = (await response.json()) as Record<string, unknown> | null;
      const parsedLatest = parseSemver(payload?.tag_name ?? payload?.name);
      if (!parsedLatest) {
        return {
          ok: false,
          currentVersion,
          updateAvailable: false,
          releaseUrl: sanitizeHttpsUrl(payload?.html_url, GITHUB_RELEASES_URL),
          code: 'UPDATE_CHECK_FAILED',
          error: 'Latest GitHub release has no valid SemVer tag',
          checkedAt,
        };
      }

      const latestVersion = parsedLatest.raw;
      const updateAvailable = isUpdateAvailable(currentVersion, latestVersion);
      const releaseUrl = sanitizeHttpsUrl(payload?.html_url, `${GITHUB_RELEASES_URL}/tag/v${latestVersion}`);
      const tarballUrl = resolveTarballAssetUrl(payload?.assets, latestVersion);
      const publishedAt = typeof payload?.published_at === 'string' ? payload.published_at : null;

      return {
        ok: true,
        currentVersion,
        latestVersion,
        updateAvailable,
        releaseUrl,
        tarballUrl,
        cliUpgradeCommand: buildCliUpgradeCommand(tarballUrl),
        publishedAt,
        code: updateAvailable ? 'UPDATE_AVAILABLE' : 'UP_TO_DATE',
        checkedAt,
      };
    } catch (err) {
      const timedOut =
        err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      return {
        ok: false,
        currentVersion,
        updateAvailable: false,
        releaseUrl: GITHUB_RELEASES_URL,
        code: timedOut ? 'UPDATE_CHECK_TIMEOUT' : 'UPDATE_CHECK_FAILED',
        error: timedOut ? `Timed out after ${timeoutMs}ms` : err instanceof Error ? err.message : String(err),
        checkedAt,
      };
    }
  };

  return {
    getLocalInfo(): LocalVersionInfo {
      const migrationInfo = deps.getMigrationInfo?.();
      return {
        ok: true,
        pluginId: PLUGIN_ID,
        version: currentVersion,
        schemaVersion: SETTINGS_SCHEMA_VERSION,
        dshEngine: DSH_ENGINE_RANGE,
        repoUrl: GITHUB_REPO_URL,
        releasesUrl: GITHUB_RELEASES_URL,
        ...(migrationInfo
          ? {
              migration: {
                previousSchemaVersion: migrationInfo.previousSchemaVersion,
                previousPluginVersion: migrationInfo.previousPluginVersion,
                migrated: migrationInfo.migrated,
                downgradedFromFutureSchema: migrationInfo.downgradedFromFutureSchema,
              },
            }
          : {}),
      };
    },
    checkForUpdates(): Promise<UpdateCheckResult> {
      if (inFlight) return inFlight;
      inFlight = runCheck().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
  };
}
