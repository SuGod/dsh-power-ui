import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import test from 'node:test';

import {
  clearGitContextCache,
  createGitContextService,
  inspectWorkspaceGitContext,
  isSafeBranchName,
  listWorkspaceBranches,
  openWorkspaceFolder,
  parseGitStatusPorcelainV2,
  parseHeadContent,
  parseWorktreePorcelain,
  switchWorkspaceBranch,
} from '../src/host/git-context.ts';
import { createRoutesHandler } from '../src/host/routes.ts';
import { createSettingsStore } from '../src/host/settings-store.ts';

function runRealGit(cwd, args) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Test User',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test User',
      GIT_COMMITTER_EMAIL: 'test@example.com',
      GIT_TERMINAL_PROMPT: '0',
      LC_ALL: 'C',
    },
  });
}

function createMockHttpPair({ method = 'GET', url = '/__pui/git/context', body } = {}) {
  const req = new PassThrough();
  req.method = method;
  req.url = url;
  req.headers = { 'content-type': 'application/json' };
  if (body !== undefined) {
    req.end(typeof body === 'string' ? body : JSON.stringify(body));
  } else {
    req.end();
  }

  let statusCode = 200;
  const headers = new Map();
  const chunks = [];
  let resolveDone;
  const done = new Promise((resolve) => {
    resolveDone = resolve;
  });

  const res = {
    get statusCode() {
      return statusCode;
    },
    set statusCode(val) {
      statusCode = val;
    },
    headersSent: false,
    setHeader(k, v) {
      headers.set(String(k).toLowerCase(), v);
    },
    end(data) {
      if (data) chunks.push(Buffer.isBuffer(data) ? data : Buffer.from(String(data)));
      this.headersSent = true;
      const text = Buffer.concat(chunks).toString('utf8');
      resolveDone({ status: statusCode, headers, json: JSON.parse(text) });
    },
  };

  return { req, res, done };
}

test('pure helpers: isSafeBranchName, parseHeadContent, and parseWorktreePorcelain', () => {
  assert.equal(isSafeBranchName('main'), true);
  assert.equal(isSafeBranchName('feat/phase-3_ui'), true);
  assert.equal(isSafeBranchName(''), false);
  assert.equal(isSafeBranchName('-flag'), false);
  assert.equal(isSafeBranchName('/leading'), false);
  assert.equal(isSafeBranchName('.hidden'), false);
  assert.equal(isSafeBranchName('a..b'), false);
  assert.equal(isSafeBranchName('a//b'), false);
  assert.equal(isSafeBranchName('a@{1}'), false);
  assert.equal(isSafeBranchName('foo.lock'), false);
  assert.equal(isSafeBranchName('@'), false);
  assert.equal(isSafeBranchName('bad branch'), false);

  assert.deepEqual(parseHeadContent('ref: refs/heads/feat/abc\n'), {
    branch: 'feat/abc',
    detached: false,
    headSha: '',
  });
  assert.deepEqual(parseHeadContent('0123456789abcdef0123456789abcdef01234567\n'), {
    branch: '',
    detached: true,
    headSha: '0123456',
  });

  const parsedWt = parseWorktreePorcelain(
    [
      'worktree C:/repos/app',
      'HEAD 1111111',
      'branch refs/heads/main',
      '',
      'worktree C:/repos/app-wt',
      'HEAD 2222222',
      'detached',
      '',
    ].join('\n'),
  );
  assert.equal(parsedWt.length, 2);
  assert.equal(parsedWt[0].branch, 'main');
  assert.equal(parsedWt[1].detached, true);
});

test('parseGitStatusPorcelainV2 reads branch headers, ahead/behind, and dirty records', () => {
  const info = parseGitStatusPorcelainV2(
    [
      '# branch.oid 0123456789abcdef0123456789abcdef01234567',
      '# branch.head feat/v2',
      '# branch.upstream origin/feat/v2',
      '# branch.ab +3 -1',
      '1 .M N... 100644 100644 100644 aaaaaaa bbbbbbb src/app.ts',
      '? notes.txt',
      '',
    ].join('\n'),
  );
  assert.equal(info.oid, '0123456789abcdef0123456789abcdef01234567');
  assert.equal(info.branch, 'feat/v2');
  assert.equal(info.upstream, 'origin/feat/v2');
  assert.equal(info.ahead, 3);
  assert.equal(info.behind, 1);
  assert.equal(info.dirty, true);

  const clean = parseGitStatusPorcelainV2(
    ['# branch.oid 0123456789abcdef0123456789abcdef01234567', '# branch.head main', '# branch.ab +0 -0', ''].join('\n'),
  );
  assert.equal(clean.dirty, false);
  assert.equal(clean.ahead, 0);
  assert.equal(clean.behind, 0);
});

test('inspectWorkspaceGitContext uses one porcelain=v2 --branch probe', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'dsh-pui-git-probe-'));
  const repoDir = path.join(root, 'probe-repo');
  try {
    mkdirSync(path.join(repoDir, '.git'), { recursive: true });
    writeFileSync(path.join(repoDir, '.git', 'HEAD'), 'ref: refs/heads/main\n', 'utf8');
    const calls = [];
    const git = await inspectWorkspaceGitContext(repoDir, {
      force: true,
      execGit: async (_cwd, args) => {
        calls.push([...args]);
        return {
          ok: true,
          stdout: [
            '# branch.oid 0123456789abcdef0123456789abcdef01234567',
            '# branch.head main',
            '# branch.upstream origin/main',
            '# branch.ab +4 -2',
            '1 .M N... 100644 100644 100644 aaaaaaa bbbbbbb README.md',
            '',
          ].join('\n'),
          stderr: '',
          code: 0,
        };
      },
    });
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].slice(-2), ['--porcelain=v2', '--branch']);
    assert.equal(git.dirty, true);
    assert.equal(git.ahead, 4);
    assert.equal(git.behind, 2);
    assert.equal(git.branch, 'main');
  } finally {
    clearGitContextCache();
    rmSync(root, { recursive: true, force: true });
  }
});

test('real temporary git repository & worktree inspection, single-flight dedupe, branch listing, switching, and routes', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'dsh-pui-git-'));
  const repoDir = path.join(root, 'demo-repo');
  const wtDir = path.join(root, 'demo-wt');
  const storePath = path.join(root, 'settings.json');
  clearGitContextCache();

  try {
    mkdirSync(repoDir, { recursive: true });
    runRealGit(repoDir, ['init', '-b', 'main']);
    writeFileSync(path.join(repoDir, 'README.md'), '# hello\n', 'utf8');
    runRealGit(repoDir, ['add', 'README.md']);
    runRealGit(repoDir, ['commit', '-m', 'init']);

    // Create additional branch & worktree
    runRealGit(repoDir, ['branch', 'feat/branch-b']);
    runRealGit(repoDir, ['worktree', 'add', '-b', 'wt/branch-c', wtDir]);

    // Single-flight deduplication + subfolder resolution
    const nestedDir = path.join(repoDir, 'packages', 'sub');
    mkdirSync(nestedDir, { recursive: true });
    const [p1, p2] = await Promise.all([
      inspectWorkspaceGitContext(nestedDir),
      inspectWorkspaceGitContext(nestedDir),
    ]);
    assert.equal(p1.available, true);
    assert.equal(p1.isWorktree, false);
    assert.equal(p1.branch, 'main');
    assert.equal(p1.repoName, 'demo-repo');
    assert.deepEqual(p1, p2);

    // Worktree detection
    const wtGit = await inspectWorkspaceGitContext(wtDir, { force: true });
    assert.equal(wtGit.available, true);
    assert.equal(wtGit.isWorktree, true);
    assert.equal(wtGit.branch, 'wt/branch-c');
    assert.equal(wtGit.worktreeName, 'demo-wt');
    assert.equal(wtGit.repoName, 'demo-repo');

    // Operation marker detection
    const mergeHeadPath = path.join(repoDir, '.git', 'MERGE_HEAD');
    writeFileSync(mergeHeadPath, '0123456789abcdef0123456789abcdef01234567\n', 'utf8');
    const opGit = await inspectWorkspaceGitContext(repoDir, { force: true });
    assert.equal(opGit.operation, 'merge');
    // Switch must refuse during active merge
    const refusedMerge = await switchWorkspaceBranch(repoDir, 'feat/branch-b');
    assert.equal(refusedMerge.ok, false);
    assert.equal(refusedMerge.code, 'OPERATION_IN_PROGRESS');
    rmSync(mergeHeadPath, { force: true });

    // Branch listing identifies current and worktree-occupied branch
    const listed = await listWorkspaceBranches(repoDir);
    assert.equal(listed.ok, true);
    assert.equal(listed.currentBranch, 'main');
    const wtEntry = listed.branches.find((b) => b.name === 'wt/branch-c');
    assert.ok(wtEntry);
    assert.ok(wtEntry.checkedOutPath);

    // Cannot switch to branch checked out in sibling worktree
    const refusedOccupied = await switchWorkspaceBranch(repoDir, 'wt/branch-c');
    assert.equal(refusedOccupied.ok, false);
    assert.equal(refusedOccupied.code, 'CHECKED_OUT_IN_WORKTREE');

    // Reject unsafe branch names
    const refusedUnsafe = await switchWorkspaceBranch(repoDir, '--orphan');
    assert.equal(refusedUnsafe.ok, false);
    assert.equal(refusedUnsafe.code, 'INVALID_BRANCH');

    // Switch cleanly to feat/branch-b
    const switched = await switchWorkspaceBranch(repoDir, 'feat/branch-b');
    assert.equal(switched.ok, true);
    assert.equal(switched.unchanged, false);
    assert.equal(switched.branch, 'feat/branch-b');

    // Dirty flag + routes end-to-end
    writeFileSync(path.join(repoDir, 'README.md'), '# modified\n', 'utf8');
    const store = createSettingsStore(storePath);
    const gitService = createGitContextService({
      spawnOpen: async () => {},
    });
    const handler = createRoutesHandler({ store, gitService, requireOwner: true });

    const ownerPeer = { principal: { kind: 'owner' } };
    const ctxCall = createMockHttpPair({
      method: 'GET',
      url: `/__pui/git/context?path=${encodeURIComponent(repoDir)}&force=1`,
    });
    await handler(ctxCall.req, ctxCall.res, ownerPeer);
    const ctxRes = await ctxCall.done;
    assert.equal(ctxRes.status, 200);
    assert.equal(ctxRes.json.ok, true);
    assert.equal(ctxRes.json.git.branch, 'feat/branch-b');
    assert.equal(ctxRes.json.git.dirty, true);

    const openCall = createMockHttpPair({
      method: 'POST',
      url: '/__pui/git/open-folder',
      body: { path: repoDir },
    });
    await handler(openCall.req, openCall.res, ownerPeer);
    const openRes = await openCall.done;
    assert.equal(openRes.status, 200);
    assert.equal(openRes.json.ok, true);

    // Non-owner blocked on git routes
    const deniedCall = createMockHttpPair({
      method: 'GET',
      url: `/__pui/git/branches?path=${encodeURIComponent(repoDir)}`,
    });
    await handler(deniedCall.req, deniedCall.res, { principal: { kind: 'anonymous' } });
    const deniedRes = await deniedCall.done;
    assert.equal(deniedRes.status, 403);

    // 404 on missing workspace / non-repo branches & 409 on worktree-occupied branch switch
    const missingBranches = createMockHttpPair({
      method: 'GET',
      url: `/__pui/git/branches?path=${encodeURIComponent(path.join(root, 'nope'))}`,
    });
    await handler(missingBranches.req, missingBranches.res, ownerPeer);
    assert.equal((await missingBranches.done).status, 404);

    const occupiedSwitch = createMockHttpPair({
      method: 'POST',
      url: '/__pui/git/switch',
      body: { path: repoDir, branch: 'wt/branch-c' },
    });
    await handler(occupiedSwitch.req, occupiedSwitch.res, ownerPeer);
    const occupiedSwitchRes = await occupiedSwitch.done;
    assert.equal(occupiedSwitchRes.status, 409);
    assert.equal(occupiedSwitchRes.json.code, 'CHECKED_OUT_IN_WORKTREE');
  } finally {
    clearGitContextCache();
    rmSync(root, { recursive: true, force: true });
  }
});

test('openWorkspaceFolder validates directories and uses shell-free launcher', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'dsh-pui-open-'));
  try {
    const filePath = path.join(root, 'file.txt');
    writeFileSync(filePath, 'hi', 'utf8');

    const missing = await openWorkspaceFolder(path.join(root, 'missing'));
    assert.equal(missing.ok, false);
    assert.equal(missing.code, 'PATH_NOT_FOUND');

    const notDir = await openWorkspaceFolder(filePath);
    assert.equal(notDir.ok, false);
    assert.equal(notDir.code, 'NOT_A_DIRECTORY');

    const ctrlChar = await openWorkspaceFolder(`${root}\u0007`);
    assert.equal(ctrlChar.ok, false);
    assert.equal(ctrlChar.code, 'INVALID_PATH');

    const launched = [];
    const okRes = await openWorkspaceFolder(root, {
      spawnOpen: async (cmd, args) => {
        launched.push({ cmd, args });
      },
    });
    assert.equal(okRes.ok, true);
    assert.equal(launched.length, 1);
    assert.equal(launched[0].args[0], path.resolve(root));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
