#!/usr/bin/env node
/**
 * Release & version upgrade automation for `dsh-power-ui`.
 *
 * Usage:
 *   node scripts/release.mjs --pack-only
 *   node scripts/release.mjs <patch|minor|major|X.Y.Z> [--dry-run] [--skip-check]
 */

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareSemver, parseSemver } from '../src/shared/version.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

function runNpm(args, cwd = ROOT) {
  if (process.env.npm_execpath && existsSync(process.env.npm_execpath)) {
    return execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
      cwd,
      stdio: 'pipe',
      encoding: 'utf8',
    });
  }
  const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  return execFileSync(npmBin, args, {
    cwd,
    stdio: 'pipe',
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
}

function runNpmInherited(args, cwd = ROOT) {
  if (process.env.npm_execpath && existsSync(process.env.npm_execpath)) {
    execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd, stdio: 'inherit' });
    return;
  }
  const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  execFileSync(npmBin, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
}

function computeNextVersion(currentRaw, bumpOrTarget, forceDowngrade) {
  const current = parseSemver(currentRaw);
  if (!current) {
    throw new Error(`Current package.json version "${currentRaw}" is not valid SemVer.`);
  }

  let candidate;
  if (bumpOrTarget === 'patch') {
    candidate = `${current.major}.${current.minor}.${current.patch + 1}`;
  } else if (bumpOrTarget === 'minor') {
    candidate = `${current.major}.${current.minor + 1}.0`;
  } else if (bumpOrTarget === 'major') {
    candidate = `${current.major + 1}.0.0`;
  } else {
    const parsed = parseSemver(bumpOrTarget);
    if (!parsed) {
      throw new Error(`Invalid target version or bump keyword: "${bumpOrTarget}"`);
    }
    candidate = parsed.raw;
  }

  if (!forceDowngrade && compareSemver(candidate, current.raw) <= 0) {
    throw new Error(
      `Target version "${candidate}" is not greater than current "${current.raw}". Pass --force to override.`,
    );
  }
  return candidate;
}

function syncVersionFiles(nextVersion, { dryRun }) {
  const today = new Date().toISOString().slice(0, 10);
  const pkgPath = resolve(ROOT, 'package.json');
  const lockPath = resolve(ROOT, 'package-lock.json');
  const versionTsPath = resolve(ROOT, 'src/shared/version.ts');
  const readmePath = resolve(ROOT, 'README.md');
  const changelogPath = resolve(ROOT, 'CHANGELOG.md');

  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  const prevVersion = pkg.version;
  pkg.version = nextVersion;

  const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
  lock.version = nextVersion;
  if (lock.packages?.['']) {
    lock.packages[''].version = nextVersion;
  }

  const versionTsOld = readFileSync(versionTsPath, 'utf8');
  const versionTsNew = versionTsOld.replace(
    /export const PLUGIN_VERSION = '[^']+';/,
    `export const PLUGIN_VERSION = '${nextVersion}';`,
  );
  if (versionTsNew === versionTsOld && prevVersion !== nextVersion) {
    throw new Error('Could not update PLUGIN_VERSION in src/shared/version.ts');
  }

  const readmeOld = readFileSync(readmePath, 'utf8');
  const readmeNew = readmeOld
    .replace(/^# dsh-power-ui[（(]`v[^`]+`[）)]/m, `# dsh-power-ui（\`v${nextVersion}\`）`)
    .replace(/github:SuGod\/dsh-power-ui#v[0-9A-Za-z.-]+/g, `github:SuGod/dsh-power-ui#v${nextVersion}`)
    .replace(/dsh-power-ui-[0-9A-Za-z.-]+\.tgz/g, `dsh-power-ui-${nextVersion}.tgz`)
    .replace(/\/releases\/download\/v[0-9A-Za-z.-]+\//g, `/releases/download/v${nextVersion}/`);

  const changelogOld = existsSync(changelogPath)
    ? readFileSync(changelogPath, 'utf8')
    : '# Changelog\n\nAll notable changes to `dsh-power-ui` are documented in this file.\n';
  const headingRe = new RegExp(`^## \\[(?:v)?${nextVersion.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]`, 'm');
  let changelogNew = changelogOld;
  if (!headingRe.test(changelogOld)) {
    const template = `## [v${nextVersion}] - ${today}\n\n### Added / Changed / Fixed\n\n- Summarize changes for v${nextVersion}.\n`;
    const firstSectionIdx = changelogOld.indexOf('\n## ');
    if (firstSectionIdx >= 0) {
      changelogNew =
        changelogOld.slice(0, firstSectionIdx + 1) + template + '\n' + changelogOld.slice(firstSectionIdx + 1);
    } else {
      changelogNew = `${changelogOld.trimEnd()}\n\n${template}`;
    }
  }

  console.log(`[release] Version sync ${prevVersion} -> ${nextVersion}${dryRun ? ' (dry-run)' : ''}`);
  if (dryRun) return;

  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
  writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`, 'utf8');
  writeFileSync(versionTsPath, versionTsNew, 'utf8');
  writeFileSync(readmePath, readmeNew, 'utf8');
  writeFileSync(changelogPath, changelogNew, 'utf8');
}

function packReleaseArtifacts(version) {
  const releaseDir = resolve(ROOT, 'release');
  mkdirSync(releaseDir, { recursive: true });
  const tgzName = `dsh-power-ui-${version}.tgz`;
  const targetTgz = resolve(releaseDir, tgzName);
  const rootPackedTgz = resolve(ROOT, tgzName);

  rmSync(targetTgz, { force: true });
  rmSync(rootPackedTgz, { force: true });

  const output = runNpm(['pack'], ROOT);
  if (!existsSync(rootPackedTgz)) {
    throw new Error(`Expected tarball ${tgzName} not produced by npm pack.\nOutput:\n${output}`);
  }
  renameSync(rootPackedTgz, targetTgz);

  const bytes = readFileSync(targetTgz);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const checksumPath = resolve(releaseDir, 'SHA256SUMS.txt');
  writeFileSync(checksumPath, `${sha256}  ${tgzName}\n`, 'utf8');

  console.log(`[release] Packed ${targetTgz} (${(bytes.byteLength / 1024).toFixed(1)} KiB)`);
  console.log(`[release] SHA-256: ${sha256}`);
  console.log(`[release] Next git/release commands:`);
  console.log(`  git add -A && git commit -m "chore(release): v${version}"`);
  console.log(`  git tag -a v${version} -m "Release v${version}"`);
  console.log(`  git push origin master --follow-tags`);
}

function main() {
  const args = process.argv.slice(2);
  const packOnly = args.includes('--pack-only');
  const dryRun = args.includes('--dry-run');
  const skipCheck = args.includes('--skip-check');
  const forceDowngrade = args.includes('--force');
  const positional = args.filter((a) => !a.startsWith('--'));

  const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'));
  let targetVersion = pkg.version;

  if (!packOnly) {
    const bumpArg = positional[0];
    if (!bumpArg) {
      console.error('Usage: node scripts/release.mjs [--pack-only | <patch|minor|major|X.Y.Z>] [--dry-run] [--skip-check] [--force]');
      process.exit(1);
    }
    targetVersion = computeNextVersion(pkg.version, bumpArg, forceDowngrade);
    syncVersionFiles(targetVersion, { dryRun });
  }

  if (dryRun) {
    console.log('[release] Dry run completed without modifying files or running pack.');
    return;
  }

  if (!skipCheck) {
    console.log('[release] Running full verification gate (`npm run check`)...');
    runNpmInherited(['run', 'check'], ROOT);
  }

  packReleaseArtifacts(targetVersion);
}

main();
