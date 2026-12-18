/**
 * Single source of truth for `dsh-power-ui` package version, SemVer comparison,
 * compatibility metadata, and GitHub Release upgrade coordinates.
 *
 * Synced against root `package.json` by `scripts/release.mjs` and verified
 * by `scripts/audit-bundle.mjs` and `test/settings.test.mjs`.
 */

export const PLUGIN_ID = 'dsh-power-ui';
export const PLUGIN_VERSION = '0.2.0';
export const DSH_ENGINE_RANGE = '^0.3.0-rc.2';

export const GITHUB_REPO_SLUG = 'SuGod/dsh-power-ui';
export const GITHUB_REPO_URL = 'https://github.com/SuGod/dsh-power-ui';
export const GITHUB_RELEASES_URL = 'https://github.com/SuGod/dsh-power-ui/releases';
export const GITHUB_LATEST_RELEASE_API = 'https://api.github.com/repos/SuGod/dsh-power-ui/releases/latest';

export interface ParsedSemver {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly prerelease: readonly (number | string)[];
  readonly raw: string;
}

const SEMVER_RE =
  /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

/** Parses a strict SemVer 2.0.0 string (with optional leading `v`). */
export function parseSemver(input: unknown): ParsedSemver | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  const match = SEMVER_RE.exec(trimmed);
  if (!match) return null;

  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);
  const preRaw = match[4];
  const prerelease = preRaw
    ? preRaw.split('.').map((part) => (/^(0|[1-9]\d*)$/.test(part) ? Number(part) : part))
    : [];

  return {
    major,
    minor,
    patch,
    prerelease,
    raw: `${major}.${minor}.${patch}${preRaw ? `-${preRaw}` : ''}`,
  };
}

/** Validates whether a string is a valid SemVer 2.0.0 version (without requiring leading `v`). */
export function isValidSemver(input: unknown): boolean {
  return parseSemver(input) !== null;
}

/**
 * Compares two SemVer strings according to SemVer 2.0.0 precedence rules.
 * Returns `-1` if `a < b`, `0` if `a === b`, `1` if `a > b`.
 */
export function compareSemver(a: string, b: string): -1 | 0 | 1 {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) {
    throw new Error(`Invalid SemVer comparison: "${String(a)}" vs "${String(b)}"`);
  }

  if (pa.major !== pb.major) return pa.major < pb.major ? -1 : 1;
  if (pa.minor !== pb.minor) return pa.minor < pb.minor ? -1 : 1;
  if (pa.patch !== pb.patch) return pa.patch < pb.patch ? -1 : 1;

  const aPre = pa.prerelease;
  const bPre = pb.prerelease;
  if (aPre.length === 0 && bPre.length === 0) return 0;
  // Normal version has higher precedence than a pre-release version.
  if (aPre.length === 0) return 1;
  if (bPre.length === 0) return -1;

  const maxLen = Math.max(aPre.length, bPre.length);
  for (let i = 0; i < maxLen; i += 1) {
    const ai = aPre[i];
    const bi = bPre[i];
    if (ai === undefined) return -1;
    if (bi === undefined) return 1;
    if (ai === bi) continue;

    const aNum = typeof ai === 'number';
    const bNum = typeof bi === 'number';
    if (aNum && bNum) return ai < bi ? -1 : 1;
    if (aNum !== bNum) return aNum ? -1 : 1;
    return String(ai) < String(bi) ? -1 : 1;
  }

  return 0;
}

/** Returns true iff both versions parse as SemVer and `latest > current`. */
export function isUpdateAvailable(current: string, latest: string): boolean {
  const pa = parseSemver(current);
  const pb = parseSemver(latest);
  if (!pa || !pb) return false;
  return compareSemver(pb.raw, pa.raw) > 0;
}

/** Builds the canonical GitHub Release tarball URL for a given normalized version. */
export function buildReleaseTarballUrl(version: string): string {
  const parsed = parseSemver(version);
  const normalized = parsed ? parsed.raw : String(version).replace(/^v/i, '');
  return `${GITHUB_RELEASES_URL}/download/v${normalized}/${PLUGIN_ID}-${normalized}.tgz`;
}

/** Builds the canonical CLI upgrade command sequence for a given version / tarball URL. */
export function buildCliUpgradeCommand(specOrUrl: string, profile = 'web'): string {
  return `dsh plugin --profile ${profile} remove ${PLUGIN_ID} && dsh plugin --profile ${profile} add ${specOrUrl}`;
}

/** Validates an external release/download URL as `https:` to prevent unsafe URI schemes in UI links. */
export function sanitizeHttpsUrl(candidate: unknown, fallback = GITHUB_RELEASES_URL): string {
  if (typeof candidate !== 'string') return fallback;
  try {
    const parsed = new URL(candidate.trim());
    return parsed.protocol === 'https:' ? parsed.href : fallback;
  } catch {
    return fallback;
  }
}

export interface UpdateCheckResult {
  readonly ok: boolean;
  readonly currentVersion: string;
  readonly latestVersion?: string;
  readonly updateAvailable: boolean;
  readonly releaseUrl: string;
  readonly tarballUrl?: string;
  readonly cliUpgradeCommand?: string;
  readonly publishedAt?: string | null;
  readonly code:
    | 'UP_TO_DATE'
    | 'UPDATE_AVAILABLE'
    | 'UPDATE_CHECK_TIMEOUT'
    | 'RATE_LIMITED'
    | 'UPDATE_CHECK_FAILED';
  readonly error?: string;
  readonly checkedAt: string;
}
