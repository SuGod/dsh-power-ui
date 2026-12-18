/**
 * Host Git & Worktree Context service (`/git/context`, `/git/branches`, `/git/switch`, `/git/open-folder`).
 * Strictly uses `execFile` and `spawn` with `shell: false`, validates branch names,
 * deduplicates concurrent probes via `inflightMap`, and bounds LRU cache (`128` entries, `12s` TTL).
 */

import { execFile, spawn } from 'node:child_process';
import * as fsp from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import type { GitServiceLike } from './routes.ts';

export const DEFAULT_GIT_CACHE_TTL_MS = 12_000;
export const MAX_GIT_FILE_BYTES = 4096;
export const MAX_PARENT_DEPTH = 12;
const GIT_CMD_TIMEOUT_MS = 6000;
const GIT_CMD_MAX_BUFFER = 2 * 1024 * 1024;
const GIT_CACHE_LIMIT = 128;

// eslint-disable-next-line no-control-regex
const UNSAFE_BRANCH_RE = /[\u0000-\u001f\u007f\s~^:?*[\\]|\.\.|@\{|\/\//;

const OPERATION_MARKERS: ReadonlyArray<readonly [string, string]> = [
  ['rebase-merge', 'rebase'],
  ['rebase-apply', 'rebase'],
  ['MERGE_HEAD', 'merge'],
  ['CHERRY_PICK_HEAD', 'cherry-pick'],
  ['REVERT_HEAD', 'revert'],
  ['BISECT_LOG', 'bisect'],
];

export interface GitExecResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  code: number | string;
}

export type ExecGitFn = (
  cwd: string,
  args: readonly string[],
  options?: { timeoutMs?: number },
) => Promise<GitExecResult>;

export interface WorkspaceGitContext {
  available: boolean;
  missing: boolean;
  isWorktree: boolean;
  worktreeName: string;
  repoName: string;
  folderName: string;
  branch: string;
  detached: boolean;
  headSha: string;
  operation: string;
  dirty: boolean;
  ahead: number;
  behind: number;
  path: string;
  gitRootPath: string;
}

export interface GitBranchEntry {
  name: string;
  current: boolean;
  checkedOutPath: string;
}

export interface GitInspectResponse {
  ok: boolean;
  git: WorkspaceGitContext | null;
  gitSig: string;
}

export interface GitBranchesResponse {
  ok: boolean;
  code?: string;
  error?: string;
  repoName?: string;
  folderName?: string;
  gitRootPath?: string;
  currentBranch?: string;
  detached?: boolean;
  headSha?: string;
  operation?: string;
  git: WorkspaceGitContext | null;
  gitSig?: string;
  branches: GitBranchEntry[];
}

export interface GitSwitchResponse {
  ok: boolean;
  code?: string;
  error?: string;
  unchanged?: boolean;
  branch?: string;
  operation?: string;
  checkedOutPath?: string;
  git?: WorkspaceGitContext | null;
  gitSig?: string;
}

export interface OpenFolderResponse {
  ok: boolean;
  code?: string;
  error?: string;
  path?: string;
}

interface CacheEntry {
  atMs: number;
  value: WorkspaceGitContext | null;
}

const worktreeCache = new Map<string, CacheEntry>();
const inflightMap = new Map<string, Promise<WorkspaceGitContext | null>>();

function normalizeSlash(value = ''): string {
  return String(value || '').replace(/\\/g, '/');
}

function normalizePathKey(value = ''): string {
  const clean = normalizeSlash(value).replace(/\/+$/, '');
  return process.platform === 'win32' ? clean.toLowerCase() : clean;
}

function isWorktreeFolderPattern(targetPath = ''): boolean {
  return /\/worktrees\/[^/]+\/[^/]+\/?$/i.test(normalizeSlash(targetPath));
}

function inferFolderName(targetPath = ''): string {
  const clean = normalizeSlash(targetPath).replace(/\/+$/, '');
  return clean ? basename(clean) : '';
}

async function pathExists(filePath: string): Promise<boolean> {
  try {
    await fsp.lstat(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function readBoundedText(
  filePath: string,
  maxBytes = MAX_GIT_FILE_BYTES,
): Promise<string> {
  const cap =
    Number.isFinite(maxBytes) && maxBytes > 0
      ? Math.min(Math.floor(maxBytes), MAX_GIT_FILE_BYTES)
      : MAX_GIT_FILE_BYTES;
  let fh: fsp.FileHandle | undefined;
  try {
    fh = await fsp.open(filePath, 'r');
    const buf = Buffer.allocUnsafe(cap);
    const { bytesRead } = await fh.read(buf, 0, cap, 0);
    return bytesRead > 0 ? buf.toString('utf8', 0, bytesRead) : '';
  } catch {
    return '';
  } finally {
    if (fh) {
      try {
        await fh.close();
      } catch {
        // Ignore close errors.
      }
    }
  }
}

async function findNearestGitEntry(
  startPath: string,
): Promise<{ dotGit: string; gitRootPath: string; isFile: boolean } | null> {
  let current = resolve(startPath);
  for (let depth = 0; depth < MAX_PARENT_DEPTH; depth++) {
    const candidate = join(current, '.git');
    try {
      const st = await fsp.lstat(candidate);
      if (st.isDirectory() || st.isFile()) {
        return { dotGit: candidate, gitRootPath: current, isFile: st.isFile() };
      }
    } catch {
      // Walk up within bounded depth.
    }
    const parent = dirname(current);
    if (!parent || parent === current) break;
    current = parent;
  }
  return null;
}

async function detectOperation(gitDir: string): Promise<string> {
  for (const [marker, op] of OPERATION_MARKERS) {
    if (await pathExists(join(gitDir, marker))) return op;
  }
  return '';
}

export function parseHeadContent(rawHead = ''): {
  branch: string;
  detached: boolean;
  headSha: string;
} {
  const line = String(rawHead || '').split(/\r?\n/)[0]?.trim() ?? '';
  if (!line) return { branch: '', detached: false, headSha: '' };
  const refMatch = line.match(/^ref:\s*(.+)$/i);
  if (refMatch) {
    const ref = refMatch[1]!.trim();
    const branch = ref.startsWith('refs/heads/')
      ? ref.slice('refs/heads/'.length)
      : ref.replace(/^refs\//, '');
    return { branch, detached: false, headSha: '' };
  }
  if (/^[0-9a-f]{7,64}$/i.test(line)) {
    return { branch: '', detached: true, headSha: line.slice(0, 7) };
  }
  return { branch: line, detached: false, headSha: '' };
}

export function clearGitContextCache(): void {
  worktreeCache.clear();
  inflightMap.clear();
}

export function gitContextSignature(git: WorkspaceGitContext | null | undefined): string {
  if (!git || typeof git !== 'object') return '';
  return [
    git.available ? 1 : 0,
    git.missing ? 1 : 0,
    git.isWorktree ? 1 : 0,
    git.worktreeName || '',
    git.repoName || '',
    git.folderName || '',
    git.branch || '',
    git.detached ? 1 : 0,
    git.headSha || '',
    git.operation || '',
    git.dirty ? 1 : 0,
    git.ahead || 0,
    git.behind || 0,
    git.path || '',
  ].join(':');
}

export function isSafeBranchName(branchName: unknown): branchName is string {
  if (typeof branchName !== 'string') return false;
  if (!branchName || branchName.length > 255) return false;
  if (branchName.startsWith('-') || branchName.startsWith('/') || branchName.startsWith('.')) {
    return false;
  }
  if (branchName.endsWith('/') || branchName.endsWith('.') || branchName.endsWith('.lock')) {
    return false;
  }
  if (branchName === '@') return false;
  return !UNSAFE_BRANCH_RE.test(branchName);
}

export function defaultExecGit(
  cwd: string,
  args: readonly string[],
  { timeoutMs = GIT_CMD_TIMEOUT_MS }: { timeoutMs?: number } = {},
): Promise<GitExecResult> {
  return new Promise((resolvePromise) => {
    execFile(
      'git',
      [...args],
      {
        cwd,
        shell: false,
        windowsHide: true,
        timeout: timeoutMs,
        maxBuffer: GIT_CMD_MAX_BUFFER,
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' },
      },
      (error, stdout = '', stderr = '') => {
        if (!error) {
          resolvePromise({
            ok: true,
            stdout: String(stdout),
            stderr: String(stderr),
            code: 0,
          });
          return;
        }
        const errWithCode = error as Error & { code?: number | string };
        resolvePromise({
          ok: false,
          stdout: String(stdout),
          stderr: String(stderr || error.message || ''),
          code: errWithCode.code ?? 1,
        });
      },
    );
  });
}

export interface WorktreePorcelainEntry {
  path: string;
  branch: string;
  detached: boolean;
  bare: boolean;
}

export function parseWorktreePorcelain(stdout = ''): WorktreePorcelainEntry[] {
  const entries: WorktreePorcelainEntry[] = [];
  let current: WorktreePorcelainEntry | null = null;
  const pushCurrent = () => {
    if (current?.path) entries.push(current);
    current = null;
  };
  for (const rawLine of String(stdout || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      pushCurrent();
      continue;
    }
    if (line.startsWith('worktree ')) {
      pushCurrent();
      current = {
        path: normalizeSlash(line.slice('worktree '.length).trim()),
        branch: '',
        detached: false,
        bare: false,
      };
    } else if (current) {
      if (line.startsWith('branch refs/heads/')) {
        current.branch = line.slice('branch refs/heads/'.length).trim();
      } else if (line === 'detached') {
        current.detached = true;
      } else if (line === 'bare') {
        current.bare = true;
      }
    }
  }
  pushCurrent();
  return entries;
}

export interface GitStatusPorcelainV2Info {
  oid: string;
  branch: string;
  upstream: string;
  ahead: number;
  behind: number;
  dirty: boolean;
}

/**
 * Parses the single `git status --porcelain=v2 --branch` probe:
 * `# branch.oid` / `# branch.head` / `# branch.upstream` / `# branch.ab +ahead -behind`
 * plus any porcelain record line (changed, unmerged, untracked) as dirty.
 */
export function parseGitStatusPorcelainV2(stdout = ''): GitStatusPorcelainV2Info {
  let oid = '';
  let branch = '';
  let upstream = '';
  let ahead = 0;
  let behind = 0;
  let dirty = false;

  for (const rawLine of String(stdout || '').split(/\r?\n/)) {
    const line = rawLine.replace(/\r$/, '');
    if (!line) continue;
    if (line.startsWith('# branch.oid ')) {
      const value = line.slice('# branch.oid '.length).trim();
      oid = value === '(initial)' ? '' : value;
    } else if (line.startsWith('# branch.head ')) {
      branch = line.slice('# branch.head '.length).trim();
    } else if (line.startsWith('# branch.upstream ')) {
      upstream = line.slice('# branch.upstream '.length).trim();
    } else if (line.startsWith('# branch.ab ')) {
      const match = line.match(/^# branch\.ab \+(\d+) -(\d+)$/);
      if (match) {
        ahead = Math.max(0, Number.parseInt(match[1]!, 10) || 0);
        behind = Math.max(0, Number.parseInt(match[2]!, 10) || 0);
      }
    } else if (!line.startsWith('#')) {
      dirty = true;
    }
  }

  return { oid, branch, upstream, ahead, behind, dirty };
}

function summarizeGitError(stderr = ''): string {
  const lines = String(stderr || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const preferred = lines.find((l) => /^(?:error|fatal):/i.test(l)) ?? lines[0] ?? 'Git command failed';
  const cleaned = preferred.replace(/^(?:error|fatal):\s*/i, '').replace(/\s+/g, ' ').trim();
  return cleaned.length > 220 ? `${cleaned.slice(0, 217)}...` : cleaned;
}

export async function inspectWorkspaceGitContext(
  targetPath = '',
  {
    force = false,
    ttlMs = DEFAULT_GIT_CACHE_TTL_MS,
    now = Date.now(),
    execGit = defaultExecGit,
  }: {
    force?: boolean;
    ttlMs?: number;
    now?: number;
    execGit?: ExecGitFn;
  } = {},
): Promise<WorkspaceGitContext | null> {
  const startPath = String(targetPath || '').trim();
  if (!startPath) return null;

  const effectiveTtl = Number.isFinite(ttlMs) && ttlMs >= 0 ? ttlMs : DEFAULT_GIT_CACHE_TTL_MS;
  const ts = Number.isFinite(now) ? now : Date.now();
  const cacheKey = normalizePathKey(startPath);

  if (!force && effectiveTtl > 0) {
    const cached = worktreeCache.get(cacheKey);
    if (cached && ts - cached.atMs < effectiveTtl) {
      worktreeCache.delete(cacheKey);
      worktreeCache.set(cacheKey, cached);
      return cached.value ? { ...cached.value } : null;
    }
    const existingFlight = inflightMap.get(cacheKey);
    if (existingFlight) {
      const val = await existingFlight;
      return val ? { ...val } : null;
    }
  }

  const storeCache = (value: WorkspaceGitContext | null): WorkspaceGitContext | null => {
    if (effectiveTtl > 0) {
      worktreeCache.delete(cacheKey);
      if (worktreeCache.size >= GIT_CACHE_LIMIT) {
        const oldestKey = worktreeCache.keys().next().value;
        if (oldestKey !== undefined) worktreeCache.delete(oldestKey);
      }
      worktreeCache.set(cacheKey, { atMs: Date.now(), value });
    }
    return value ? { ...value } : null;
  };

  const probePromise = (async (): Promise<WorkspaceGitContext | null> => {
    if (!(await pathExists(startPath))) {
      const isWt = isWorktreeFolderPattern(startPath);
      const folderName = inferFolderName(startPath);
      return storeCache({
        available: false,
        missing: true,
        isWorktree: isWt,
        worktreeName: isWt ? folderName : '',
        repoName: folderName,
        folderName,
        branch: '',
        detached: false,
        headSha: '',
        operation: '',
        dirty: false,
        ahead: 0,
        behind: 0,
        path: startPath,
        gitRootPath: '',
      });
    }

    const found = await findNearestGitEntry(startPath);
    if (!found) {
      const folderName = inferFolderName(startPath);
      return storeCache({
        available: false,
        missing: false,
        isWorktree: false,
        worktreeName: '',
        repoName: folderName,
        folderName,
        branch: '',
        detached: false,
        headSha: '',
        operation: '',
        dirty: false,
        ahead: 0,
        behind: 0,
        path: startPath,
        gitRootPath: '',
      });
    }

    let gitDir = found.dotGit;
    let isWorktree = false;
    let repoName = basename(found.gitRootPath);

    if (found.isFile) {
      const rawDotGit = await readBoundedText(found.dotGit, 2048);
      const match = rawDotGit.match(/^gitdir:\s*(.+)$/im);
      if (!match) {
        const folderName = inferFolderName(startPath);
        return storeCache({
          available: false,
          missing: false,
          isWorktree: false,
          worktreeName: '',
          repoName,
          folderName,
          branch: '',
          detached: false,
          headSha: '',
          operation: '',
          dirty: false,
          ahead: 0,
          behind: 0,
          path: startPath,
          gitRootPath: found.gitRootPath,
        });
      }
      gitDir = resolve(dirname(found.dotGit), match[1]!.trim());
      const normalizedGitDir = normalizeSlash(gitDir);
      const isSubmodule = /\/\.git\/modules(?:\/|$)/i.test(normalizedGitDir);
      const isWorktreeDir = /\/\.git\/worktrees\/([^/]+)\/?$/i.test(normalizedGitDir);
      const hasCommondir = await pathExists(join(gitDir, 'commondir'));
      isWorktree = !isSubmodule && (isWorktreeDir || hasCommondir);
      if (isWorktree && hasCommondir) {
        const commonRel =
          (await readBoundedText(join(gitDir, 'commondir'), 1024)).split(/\r?\n/)[0]?.trim() ?? '';
        if (commonRel) {
          const commonDir = resolve(gitDir, commonRel);
          const commonParent = basename(commonDir) === '.git' ? dirname(commonDir) : commonDir;
          const inferredRepo = basename(commonParent);
          if (inferredRepo) repoName = inferredRepo;
        }
      }
    }

    const [rawHead, operation, statusRes] = await Promise.all([
      readBoundedText(join(gitDir, 'HEAD'), 1024),
      detectOperation(gitDir),
      execGit(found.gitRootPath, ['-c', 'core.quotepath=false', 'status', '--porcelain=v2', '--branch'], {
        timeoutMs: 2500,
      }),
    ]);

    const headState = parseHeadContent(rawHead);
    const statusInfo = parseGitStatusPorcelainV2(statusRes.ok ? statusRes.stdout : '');
    const folderName = inferFolderName(startPath || found.gitRootPath);
    const worktreeName = isWorktree
      ? inferFolderName(found.gitRootPath) || folderName || basename(gitDir)
      : '';
    const statusBranch = statusInfo.branch === '(detached)' ? '' : statusInfo.branch;
    const branch = headState.branch || statusBranch;
    const detached = headState.detached || statusInfo.branch === '(detached)';
    const headSha = headState.headSha || statusInfo.oid.slice(0, 7);
    const dirty = Boolean(statusRes.ok && statusInfo.dirty);
    const ahead = statusRes.ok ? statusInfo.ahead : 0;
    const behind = statusRes.ok ? statusInfo.behind : 0;

    return storeCache({
      available: Boolean(branch || headSha),
      missing: false,
      isWorktree,
      worktreeName,
      repoName,
      folderName,
      branch,
      detached,
      headSha,
      operation,
      dirty,
      ahead,
      behind,
      path: startPath,
      gitRootPath: found.gitRootPath,
    });
  })();

  if (!force) {
    inflightMap.set(cacheKey, probePromise);
  }
  try {
    const value = await probePromise;
    return value ? { ...value } : null;
  } finally {
    if (inflightMap.get(cacheKey) === probePromise) {
      inflightMap.delete(cacheKey);
    }
  }
}

export async function listWorkspaceBranches(
  targetPath = '',
  { execGit = defaultExecGit }: { execGit?: ExecGitFn } = {},
): Promise<GitBranchesResponse> {
  const git = await inspectWorkspaceGitContext(targetPath, { force: true, execGit });
  if (!git?.available || !git.gitRootPath) {
    return {
      ok: false,
      code: git?.missing ? 'WORKSPACE_MISSING' : 'NOT_A_GIT_REPO',
      git: git ?? null,
      branches: [],
    };
  }
  const cwd = git.gitRootPath;
  const [refsRes, wtRes] = await Promise.all([
    execGit(cwd, [
      '-c',
      'core.quotepath=false',
      'for-each-ref',
      '--sort=refname',
      '--format=%(refname:short)\t%(HEAD)',
      'refs/heads',
    ]),
    execGit(cwd, ['-c', 'core.quotepath=false', 'worktree', 'list', '--porcelain']),
  ]);

  if (!refsRes.ok) {
    const missingGit =
      refsRes.code === 'ENOENT' || /ENOENT|not recognized/i.test(refsRes.stderr);
    return {
      ok: false,
      code: missingGit ? 'GIT_UNAVAILABLE' : 'GIT_LIST_FAILED',
      error: summarizeGitError(refsRes.stderr),
      git,
      gitSig: gitContextSignature(git),
      branches: [],
    };
  }

  const currentKey = normalizePathKey(cwd);
  const occupiedByBranch = new Map<string, string>();
  if (wtRes.ok) {
    for (const wt of parseWorktreePorcelain(wtRes.stdout)) {
      if (!wt.branch || !wt.path) continue;
      if (normalizePathKey(wt.path) === currentKey) continue;
      if (!occupiedByBranch.has(wt.branch)) {
        occupiedByBranch.set(wt.branch, wt.path);
      }
    }
  }

  const available: GitBranchEntry[] = [];
  const occupied: GitBranchEntry[] = [];
  for (const rawLine of String(refsRes.stdout || '').split(/\r?\n/)) {
    if (!rawLine) continue;
    const tab = rawLine.lastIndexOf('\t');
    const name = (tab >= 0 ? rawLine.slice(0, tab) : rawLine).trim();
    const headMark = tab >= 0 ? rawLine.slice(tab + 1).trim() : '';
    if (!name) continue;
    const current = headMark === '*' || (!git.detached && name === git.branch);
    const checkedOutPath = current ? '' : occupiedByBranch.get(name) ?? '';
    const item: GitBranchEntry = { name, current, checkedOutPath };
    if (checkedOutPath) occupied.push(item);
    else available.push(item);
  }

  const byName = (a: GitBranchEntry, b: GitBranchEntry) => a.name.localeCompare(b.name);
  available.sort(byName);
  occupied.sort(byName);

  return {
    ok: true,
    repoName: git.repoName || git.folderName,
    folderName: git.folderName || git.repoName,
    gitRootPath: cwd,
    currentBranch: git.branch,
    detached: git.detached,
    headSha: git.headSha,
    operation: git.operation,
    git,
    gitSig: gitContextSignature(git),
    branches: [...available, ...occupied],
  };
}

export async function switchWorkspaceBranch(
  targetPath = '',
  branchName = '',
  { execGit = defaultExecGit }: { execGit?: ExecGitFn } = {},
): Promise<GitSwitchResponse> {
  const targetName = typeof branchName === 'string' ? branchName.trim() : '';
  if (!isSafeBranchName(targetName)) {
    return { ok: false, code: 'INVALID_BRANCH', error: 'Invalid branch name' };
  }

  const listed = await listWorkspaceBranches(targetPath, { execGit });
  if (!listed.ok) {
    return {
      ok: false,
      code: listed.code,
      error: listed.error ?? 'Repository unavailable',
    };
  }
  if (listed.operation) {
    return {
      ok: false,
      code: 'OPERATION_IN_PROGRESS',
      operation: listed.operation,
      error: `Cannot switch branch during ${listed.operation}`,
    };
  }

  const entry = listed.branches.find((b) => b.name === targetName);
  if (!entry) {
    return {
      ok: false,
      code: 'BRANCH_NOT_FOUND',
      error: `Branch not found: ${targetName}`,
    };
  }
  if (entry.current) {
    return {
      ok: true,
      unchanged: true,
      branch: targetName,
      git: listed.git,
      gitSig: listed.gitSig,
    };
  }
  if (entry.checkedOutPath) {
    return {
      ok: false,
      code: 'CHECKED_OUT_IN_WORKTREE',
      checkedOutPath: entry.checkedOutPath,
      error: `Checked out in ${entry.checkedOutPath}`,
    };
  }

  const cwd = listed.gitRootPath!;
  let res = await execGit(cwd, ['-c', 'core.quotepath=false', 'switch', '--', targetName]);
  if (!res.ok && /not a git command|unknown subcommand/i.test(res.stderr)) {
    res = await execGit(cwd, ['-c', 'core.quotepath=false', 'checkout', '--', targetName]);
  }
  if (!res.ok) {
    const conflict =
      /local changes|would be overwritten|untracked working tree files|Please commit your changes|needs merge/i.test(
        res.stderr,
      );
    return {
      ok: false,
      code: conflict ? 'CHECKOUT_CONFLICT' : 'CHECKOUT_FAILED',
      error: summarizeGitError(res.stderr),
    };
  }

  clearGitContextCache();
  const nextGit = await inspectWorkspaceGitContext(targetPath, { force: true, execGit });
  return {
    ok: true,
    unchanged: false,
    branch: nextGit?.branch || targetName,
    git: nextGit ?? listed.git,
    gitSig: gitContextSignature(nextGit ?? listed.git),
  };
}

export type SpawnOpenFn = (cmd: string, args: readonly string[]) => Promise<void>;

function defaultSpawnOpen(cmd: string, args: readonly string[]): Promise<void> {
  return new Promise((resolvePromise, rejectPromise) => {
    try {
      const child = spawn(cmd, [...args], {
        shell: false,
        detached: true,
        stdio: 'ignore',
        windowsHide: false,
      });
      let settled = false;
      child.once('error', (err) => {
        if (!settled) {
          settled = true;
          rejectPromise(err);
        }
      });
      child.once('spawn', () => {
        child.unref();
        if (!settled) {
          settled = true;
          resolvePromise();
        }
      });
    } catch (err) {
      rejectPromise(err);
    }
  });
}

export async function openWorkspaceFolder(
  targetPath = '',
  { spawnOpen = defaultSpawnOpen }: { spawnOpen?: SpawnOpenFn } = {},
): Promise<OpenFolderResponse> {
  const rawPath = typeof targetPath === 'string' ? targetPath : '';
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(rawPath)) {
    return { ok: false, code: 'INVALID_PATH', error: 'Path contains control characters' };
  }
  const cleaned = rawPath.trim();
  if (!cleaned) {
    return { ok: false, code: 'MISSING_PATH', error: 'Missing path' };
  }
  const resolvedPath = resolve(cleaned);
  try {
    const st = await fsp.stat(resolvedPath);
    if (!st.isDirectory()) {
      return { ok: false, code: 'NOT_A_DIRECTORY', error: 'Target path is not a directory' };
    }
  } catch {
    return { ok: false, code: 'PATH_NOT_FOUND', error: 'Target directory does not exist' };
  }

  const cmd =
    process.platform === 'win32'
      ? 'explorer.exe'
      : process.platform === 'darwin'
        ? 'open'
        : 'xdg-open';

  try {
    await spawnOpen(cmd, [resolvedPath]);
    return { ok: true, path: resolvedPath };
  } catch (err) {
    return {
      ok: false,
      code: 'OPEN_FOLDER_FAILED',
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function createGitContextService({
  execGit = defaultExecGit,
  spawnOpen = defaultSpawnOpen,
}: {
  execGit?: ExecGitFn;
  spawnOpen?: SpawnOpenFn;
} = {}): GitServiceLike {
  return {
    async inspectWorkspaceGit(targetPath: string, options?: { force?: boolean }): Promise<GitInspectResponse> {
      const git = await inspectWorkspaceGitContext(targetPath, {
        force: options?.force,
        execGit,
      });
      return {
        ok: true,
        git,
        gitSig: gitContextSignature(git),
      };
    },
    listWorkspaceBranches(targetPath: string): Promise<GitBranchesResponse> {
      return listWorkspaceBranches(targetPath, { execGit });
    },
    switchWorkspaceBranch(targetPath: string, branch: string): Promise<GitSwitchResponse> {
      return switchWorkspaceBranch(targetPath, branch, { execGit });
    },
    openFolder(targetPath: string): Promise<OpenFolderResponse> {
      return openWorkspaceFolder(targetPath, { spawnOpen });
    },
  };
}
