// src/host/index.ts
import { readFileSync as readFileSync2 } from "node:fs";
import { fileURLToPath } from "node:url";

// src/host/git-context.ts
import { execFile, spawn } from "node:child_process";
import * as fsp from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
var DEFAULT_GIT_CACHE_TTL_MS = 12e3;
var MAX_GIT_FILE_BYTES = 4096;
var MAX_PARENT_DEPTH = 12;
var GIT_CMD_TIMEOUT_MS = 6e3;
var GIT_CMD_MAX_BUFFER = 2 * 1024 * 1024;
var GIT_CACHE_LIMIT = 128;
var UNSAFE_BRANCH_RE = /[\u0000-\u001f\u007f\s~^:?*[\\]|\.\.|@\{|\/\//;
var OPERATION_MARKERS = [
  ["rebase-merge", "rebase"],
  ["rebase-apply", "rebase"],
  ["MERGE_HEAD", "merge"],
  ["CHERRY_PICK_HEAD", "cherry-pick"],
  ["REVERT_HEAD", "revert"],
  ["BISECT_LOG", "bisect"]
];
var worktreeCache = /* @__PURE__ */ new Map();
var inflightMap = /* @__PURE__ */ new Map();
function normalizeSlash(value = "") {
  return String(value || "").replace(/\\/g, "/");
}
function normalizePathKey(value = "") {
  const clean = normalizeSlash(value).replace(/\/+$/, "");
  return process.platform === "win32" ? clean.toLowerCase() : clean;
}
function isWorktreeFolderPattern(targetPath = "") {
  return /\/worktrees\/[^/]+\/[^/]+\/?$/i.test(normalizeSlash(targetPath));
}
function inferFolderName(targetPath = "") {
  const clean = normalizeSlash(targetPath).replace(/\/+$/, "");
  return clean ? basename(clean) : "";
}
async function pathExists(filePath) {
  try {
    await fsp.lstat(filePath);
    return true;
  } catch {
    return false;
  }
}
async function readBoundedText(filePath, maxBytes = MAX_GIT_FILE_BYTES) {
  const cap = Number.isFinite(maxBytes) && maxBytes > 0 ? Math.min(Math.floor(maxBytes), MAX_GIT_FILE_BYTES) : MAX_GIT_FILE_BYTES;
  let fh;
  try {
    fh = await fsp.open(filePath, "r");
    const buf = Buffer.allocUnsafe(cap);
    const { bytesRead } = await fh.read(buf, 0, cap, 0);
    return bytesRead > 0 ? buf.toString("utf8", 0, bytesRead) : "";
  } catch {
    return "";
  } finally {
    if (fh) {
      try {
        await fh.close();
      } catch {
      }
    }
  }
}
async function findNearestGitEntry(startPath) {
  let current = resolve(startPath);
  for (let depth = 0; depth < MAX_PARENT_DEPTH; depth++) {
    const candidate = join(current, ".git");
    try {
      const st = await fsp.lstat(candidate);
      if (st.isDirectory() || st.isFile()) {
        return { dotGit: candidate, gitRootPath: current, isFile: st.isFile() };
      }
    } catch {
    }
    const parent = dirname(current);
    if (!parent || parent === current) break;
    current = parent;
  }
  return null;
}
async function detectOperation(gitDir) {
  for (const [marker, op] of OPERATION_MARKERS) {
    if (await pathExists(join(gitDir, marker))) return op;
  }
  return "";
}
function parseHeadContent(rawHead = "") {
  const line = String(rawHead || "").split(/\r?\n/)[0]?.trim() ?? "";
  if (!line) return { branch: "", detached: false, headSha: "" };
  const refMatch = line.match(/^ref:\s*(.+)$/i);
  if (refMatch) {
    const ref = refMatch[1].trim();
    const branch = ref.startsWith("refs/heads/") ? ref.slice("refs/heads/".length) : ref.replace(/^refs\//, "");
    return { branch, detached: false, headSha: "" };
  }
  if (/^[0-9a-f]{7,64}$/i.test(line)) {
    return { branch: "", detached: true, headSha: line.slice(0, 7) };
  }
  return { branch: line, detached: false, headSha: "" };
}
function clearGitContextCache() {
  worktreeCache.clear();
  inflightMap.clear();
}
function gitContextSignature(git) {
  if (!git || typeof git !== "object") return "";
  return [
    git.available ? 1 : 0,
    git.missing ? 1 : 0,
    git.isWorktree ? 1 : 0,
    git.worktreeName || "",
    git.repoName || "",
    git.folderName || "",
    git.branch || "",
    git.detached ? 1 : 0,
    git.headSha || "",
    git.operation || "",
    git.dirty ? 1 : 0,
    git.ahead || 0,
    git.behind || 0,
    git.path || ""
  ].join(":");
}
function isSafeBranchName(branchName) {
  if (typeof branchName !== "string") return false;
  if (!branchName || branchName.length > 255) return false;
  if (branchName.startsWith("-") || branchName.startsWith("/") || branchName.startsWith(".")) {
    return false;
  }
  if (branchName.endsWith("/") || branchName.endsWith(".") || branchName.endsWith(".lock")) {
    return false;
  }
  if (branchName === "@") return false;
  return !UNSAFE_BRANCH_RE.test(branchName);
}
function defaultExecGit(cwd, args, { timeoutMs = GIT_CMD_TIMEOUT_MS } = {}) {
  return new Promise((resolvePromise) => {
    execFile(
      "git",
      [...args],
      {
        cwd,
        shell: false,
        windowsHide: true,
        timeout: timeoutMs,
        maxBuffer: GIT_CMD_MAX_BUFFER,
        env: { ...process.env, GIT_TERMINAL_PROMPT: "0", LC_ALL: "C" }
      },
      (error, stdout = "", stderr = "") => {
        if (!error) {
          resolvePromise({
            ok: true,
            stdout: String(stdout),
            stderr: String(stderr),
            code: 0
          });
          return;
        }
        const errWithCode = error;
        resolvePromise({
          ok: false,
          stdout: String(stdout),
          stderr: String(stderr || error.message || ""),
          code: errWithCode.code ?? 1
        });
      }
    );
  });
}
function parseWorktreePorcelain(stdout = "") {
  const entries = [];
  let current = null;
  const pushCurrent = () => {
    if (current?.path) entries.push(current);
    current = null;
  };
  for (const rawLine of String(stdout || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      pushCurrent();
      continue;
    }
    if (line.startsWith("worktree ")) {
      pushCurrent();
      current = {
        path: normalizeSlash(line.slice("worktree ".length).trim()),
        branch: "",
        detached: false,
        bare: false
      };
    } else if (current) {
      if (line.startsWith("branch refs/heads/")) {
        current.branch = line.slice("branch refs/heads/".length).trim();
      } else if (line === "detached") {
        current.detached = true;
      } else if (line === "bare") {
        current.bare = true;
      }
    }
  }
  pushCurrent();
  return entries;
}
function parseGitStatusPorcelainV2(stdout = "") {
  let oid = "";
  let branch = "";
  let upstream = "";
  let ahead = 0;
  let behind = 0;
  let dirty = false;
  for (const rawLine of String(stdout || "").split(/\r?\n/)) {
    const line = rawLine.replace(/\r$/, "");
    if (!line) continue;
    if (line.startsWith("# branch.oid ")) {
      const value = line.slice("# branch.oid ".length).trim();
      oid = value === "(initial)" ? "" : value;
    } else if (line.startsWith("# branch.head ")) {
      branch = line.slice("# branch.head ".length).trim();
    } else if (line.startsWith("# branch.upstream ")) {
      upstream = line.slice("# branch.upstream ".length).trim();
    } else if (line.startsWith("# branch.ab ")) {
      const match = line.match(/^# branch\.ab \+(\d+) -(\d+)$/);
      if (match) {
        ahead = Math.max(0, Number.parseInt(match[1], 10) || 0);
        behind = Math.max(0, Number.parseInt(match[2], 10) || 0);
      }
    } else if (!line.startsWith("#")) {
      dirty = true;
    }
  }
  return { oid, branch, upstream, ahead, behind, dirty };
}
function summarizeGitError(stderr = "") {
  const lines = String(stderr || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const preferred = lines.find((l) => /^(?:error|fatal):/i.test(l)) ?? lines[0] ?? "Git command failed";
  const cleaned = preferred.replace(/^(?:error|fatal):\s*/i, "").replace(/\s+/g, " ").trim();
  return cleaned.length > 220 ? `${cleaned.slice(0, 217)}...` : cleaned;
}
async function inspectWorkspaceGitContext(targetPath = "", {
  force = false,
  ttlMs = DEFAULT_GIT_CACHE_TTL_MS,
  now = Date.now(),
  execGit = defaultExecGit
} = {}) {
  const startPath = String(targetPath || "").trim();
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
  const storeCache = (value) => {
    if (effectiveTtl > 0) {
      worktreeCache.delete(cacheKey);
      if (worktreeCache.size >= GIT_CACHE_LIMIT) {
        const oldestKey = worktreeCache.keys().next().value;
        if (oldestKey !== void 0) worktreeCache.delete(oldestKey);
      }
      worktreeCache.set(cacheKey, { atMs: Date.now(), value });
    }
    return value ? { ...value } : null;
  };
  const probePromise = (async () => {
    if (!await pathExists(startPath)) {
      const isWt = isWorktreeFolderPattern(startPath);
      const folderName2 = inferFolderName(startPath);
      return storeCache({
        available: false,
        missing: true,
        isWorktree: isWt,
        worktreeName: isWt ? folderName2 : "",
        repoName: folderName2,
        folderName: folderName2,
        branch: "",
        detached: false,
        headSha: "",
        operation: "",
        dirty: false,
        ahead: 0,
        behind: 0,
        path: startPath,
        gitRootPath: ""
      });
    }
    const found = await findNearestGitEntry(startPath);
    if (!found) {
      const folderName2 = inferFolderName(startPath);
      return storeCache({
        available: false,
        missing: false,
        isWorktree: false,
        worktreeName: "",
        repoName: folderName2,
        folderName: folderName2,
        branch: "",
        detached: false,
        headSha: "",
        operation: "",
        dirty: false,
        ahead: 0,
        behind: 0,
        path: startPath,
        gitRootPath: ""
      });
    }
    let gitDir = found.dotGit;
    let isWorktree = false;
    let repoName = basename(found.gitRootPath);
    if (found.isFile) {
      const rawDotGit = await readBoundedText(found.dotGit, 2048);
      const match = rawDotGit.match(/^gitdir:\s*(.+)$/im);
      if (!match) {
        const folderName2 = inferFolderName(startPath);
        return storeCache({
          available: false,
          missing: false,
          isWorktree: false,
          worktreeName: "",
          repoName,
          folderName: folderName2,
          branch: "",
          detached: false,
          headSha: "",
          operation: "",
          dirty: false,
          ahead: 0,
          behind: 0,
          path: startPath,
          gitRootPath: found.gitRootPath
        });
      }
      gitDir = resolve(dirname(found.dotGit), match[1].trim());
      const normalizedGitDir = normalizeSlash(gitDir);
      const isSubmodule = /\/\.git\/modules(?:\/|$)/i.test(normalizedGitDir);
      const isWorktreeDir = /\/\.git\/worktrees\/([^/]+)\/?$/i.test(normalizedGitDir);
      const hasCommondir = await pathExists(join(gitDir, "commondir"));
      isWorktree = !isSubmodule && (isWorktreeDir || hasCommondir);
      if (isWorktree && hasCommondir) {
        const commonRel = (await readBoundedText(join(gitDir, "commondir"), 1024)).split(/\r?\n/)[0]?.trim() ?? "";
        if (commonRel) {
          const commonDir = resolve(gitDir, commonRel);
          const commonParent = basename(commonDir) === ".git" ? dirname(commonDir) : commonDir;
          const inferredRepo = basename(commonParent);
          if (inferredRepo) repoName = inferredRepo;
        }
      }
    }
    const [rawHead, operation, statusRes] = await Promise.all([
      readBoundedText(join(gitDir, "HEAD"), 1024),
      detectOperation(gitDir),
      execGit(found.gitRootPath, ["-c", "core.quotepath=false", "status", "--porcelain=v2", "--branch"], {
        timeoutMs: 2500
      })
    ]);
    const headState = parseHeadContent(rawHead);
    const statusInfo = parseGitStatusPorcelainV2(statusRes.ok ? statusRes.stdout : "");
    const folderName = inferFolderName(startPath || found.gitRootPath);
    const worktreeName = isWorktree ? inferFolderName(found.gitRootPath) || folderName || basename(gitDir) : "";
    const statusBranch = statusInfo.branch === "(detached)" ? "" : statusInfo.branch;
    const branch = headState.branch || statusBranch;
    const detached = headState.detached || statusInfo.branch === "(detached)";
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
      gitRootPath: found.gitRootPath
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
async function listWorkspaceBranches(targetPath = "", { execGit = defaultExecGit } = {}) {
  const git = await inspectWorkspaceGitContext(targetPath, { force: true, execGit });
  if (!git?.available || !git.gitRootPath) {
    return {
      ok: false,
      code: git?.missing ? "WORKSPACE_MISSING" : "NOT_A_GIT_REPO",
      git: git ?? null,
      branches: []
    };
  }
  const cwd = git.gitRootPath;
  const [refsRes, wtRes] = await Promise.all([
    execGit(cwd, [
      "-c",
      "core.quotepath=false",
      "for-each-ref",
      "--sort=refname",
      "--format=%(refname:short)	%(HEAD)",
      "refs/heads"
    ]),
    execGit(cwd, ["-c", "core.quotepath=false", "worktree", "list", "--porcelain"])
  ]);
  if (!refsRes.ok) {
    const missingGit = refsRes.code === "ENOENT" || /ENOENT|not recognized/i.test(refsRes.stderr);
    return {
      ok: false,
      code: missingGit ? "GIT_UNAVAILABLE" : "GIT_LIST_FAILED",
      error: summarizeGitError(refsRes.stderr),
      git,
      gitSig: gitContextSignature(git),
      branches: []
    };
  }
  const currentKey = normalizePathKey(cwd);
  const occupiedByBranch = /* @__PURE__ */ new Map();
  if (wtRes.ok) {
    for (const wt of parseWorktreePorcelain(wtRes.stdout)) {
      if (!wt.branch || !wt.path) continue;
      if (normalizePathKey(wt.path) === currentKey) continue;
      if (!occupiedByBranch.has(wt.branch)) {
        occupiedByBranch.set(wt.branch, wt.path);
      }
    }
  }
  const available = [];
  const occupied = [];
  for (const rawLine of String(refsRes.stdout || "").split(/\r?\n/)) {
    if (!rawLine) continue;
    const tab = rawLine.lastIndexOf("	");
    const name = (tab >= 0 ? rawLine.slice(0, tab) : rawLine).trim();
    const headMark = tab >= 0 ? rawLine.slice(tab + 1).trim() : "";
    if (!name) continue;
    const current = headMark === "*" || !git.detached && name === git.branch;
    const checkedOutPath = current ? "" : occupiedByBranch.get(name) ?? "";
    const item = { name, current, checkedOutPath };
    if (checkedOutPath) occupied.push(item);
    else available.push(item);
  }
  const byName = (a, b) => a.name.localeCompare(b.name);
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
    branches: [...available, ...occupied]
  };
}
async function switchWorkspaceBranch(targetPath = "", branchName = "", { execGit = defaultExecGit } = {}) {
  const targetName = typeof branchName === "string" ? branchName.trim() : "";
  if (!isSafeBranchName(targetName)) {
    return { ok: false, code: "INVALID_BRANCH", error: "Invalid branch name" };
  }
  const listed = await listWorkspaceBranches(targetPath, { execGit });
  if (!listed.ok) {
    return {
      ok: false,
      code: listed.code,
      error: listed.error ?? "Repository unavailable"
    };
  }
  if (listed.operation) {
    return {
      ok: false,
      code: "OPERATION_IN_PROGRESS",
      operation: listed.operation,
      error: `Cannot switch branch during ${listed.operation}`
    };
  }
  const entry = listed.branches.find((b) => b.name === targetName);
  if (!entry) {
    return {
      ok: false,
      code: "BRANCH_NOT_FOUND",
      error: `Branch not found: ${targetName}`
    };
  }
  if (entry.current) {
    return {
      ok: true,
      unchanged: true,
      branch: targetName,
      git: listed.git,
      gitSig: listed.gitSig
    };
  }
  if (entry.checkedOutPath) {
    return {
      ok: false,
      code: "CHECKED_OUT_IN_WORKTREE",
      checkedOutPath: entry.checkedOutPath,
      error: `Checked out in ${entry.checkedOutPath}`
    };
  }
  const cwd = listed.gitRootPath;
  let res = await execGit(cwd, ["-c", "core.quotepath=false", "switch", "--", targetName]);
  if (!res.ok && /not a git command|unknown subcommand/i.test(res.stderr)) {
    res = await execGit(cwd, ["-c", "core.quotepath=false", "checkout", "--", targetName]);
  }
  if (!res.ok) {
    const conflict = /local changes|would be overwritten|untracked working tree files|Please commit your changes|needs merge/i.test(
      res.stderr
    );
    return {
      ok: false,
      code: conflict ? "CHECKOUT_CONFLICT" : "CHECKOUT_FAILED",
      error: summarizeGitError(res.stderr)
    };
  }
  clearGitContextCache();
  const nextGit = await inspectWorkspaceGitContext(targetPath, { force: true, execGit });
  return {
    ok: true,
    unchanged: false,
    branch: nextGit?.branch || targetName,
    git: nextGit ?? listed.git,
    gitSig: gitContextSignature(nextGit ?? listed.git)
  };
}
function defaultSpawnOpen(cmd, args) {
  return new Promise((resolvePromise, rejectPromise) => {
    try {
      const child = spawn(cmd, [...args], {
        shell: false,
        detached: true,
        stdio: "ignore",
        windowsHide: false
      });
      let settled = false;
      child.once("error", (err) => {
        if (!settled) {
          settled = true;
          rejectPromise(err);
        }
      });
      child.once("spawn", () => {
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
async function openWorkspaceFolder(targetPath = "", { spawnOpen = defaultSpawnOpen } = {}) {
  const rawPath = typeof targetPath === "string" ? targetPath : "";
  if (/[\u0000-\u001f\u007f]/.test(rawPath)) {
    return { ok: false, code: "INVALID_PATH", error: "Path contains control characters" };
  }
  const cleaned = rawPath.trim();
  if (!cleaned) {
    return { ok: false, code: "MISSING_PATH", error: "Missing path" };
  }
  const resolvedPath = resolve(cleaned);
  try {
    const st = await fsp.stat(resolvedPath);
    if (!st.isDirectory()) {
      return { ok: false, code: "NOT_A_DIRECTORY", error: "Target path is not a directory" };
    }
  } catch {
    return { ok: false, code: "PATH_NOT_FOUND", error: "Target directory does not exist" };
  }
  const cmd = process.platform === "win32" ? "explorer.exe" : process.platform === "darwin" ? "open" : "xdg-open";
  try {
    await spawnOpen(cmd, [resolvedPath]);
    return { ok: true, path: resolvedPath };
  } catch (err) {
    return {
      ok: false,
      code: "OPEN_FOLDER_FAILED",
      error: err instanceof Error ? err.message : String(err)
    };
  }
}
function createGitContextService({
  execGit = defaultExecGit,
  spawnOpen = defaultSpawnOpen
} = {}) {
  return {
    async inspectWorkspaceGit(targetPath, options) {
      const git = await inspectWorkspaceGitContext(targetPath, {
        force: options?.force,
        execGit
      });
      return {
        ok: true,
        git,
        gitSig: gitContextSignature(git)
      };
    },
    listWorkspaceBranches(targetPath) {
      return listWorkspaceBranches(targetPath, { execGit });
    },
    switchWorkspaceBranch(targetPath, branch) {
      return switchWorkspaceBranch(targetPath, branch, { execGit });
    },
    openFolder(targetPath) {
      return openWorkspaceFolder(targetPath, { spawnOpen });
    }
  };
}

// src/shared/version.ts
var PLUGIN_ID = "dsh-power-ui";
var PLUGIN_VERSION = "0.1.0";
var DSH_ENGINE_RANGE = "^0.3.0-rc.2";
var GITHUB_REPO_URL = "https://github.com/SuGod/dsh-power-ui";
var GITHUB_RELEASES_URL = "https://github.com/SuGod/dsh-power-ui/releases";
var GITHUB_LATEST_RELEASE_API = "https://api.github.com/repos/SuGod/dsh-power-ui/releases/latest";
var SEMVER_RE = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
function parseSemver(input) {
  if (typeof input !== "string") return null;
  const trimmed = input.trim();
  const match = SEMVER_RE.exec(trimmed);
  if (!match) return null;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);
  const preRaw = match[4];
  const prerelease = preRaw ? preRaw.split(".").map((part) => /^(0|[1-9]\d*)$/.test(part) ? Number(part) : part) : [];
  return {
    major,
    minor,
    patch,
    prerelease,
    raw: `${major}.${minor}.${patch}${preRaw ? `-${preRaw}` : ""}`
  };
}
function isValidSemver(input) {
  return parseSemver(input) !== null;
}
function compareSemver(a, b) {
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
  if (aPre.length === 0) return 1;
  if (bPre.length === 0) return -1;
  const maxLen = Math.max(aPre.length, bPre.length);
  for (let i = 0; i < maxLen; i += 1) {
    const ai = aPre[i];
    const bi = bPre[i];
    if (ai === void 0) return -1;
    if (bi === void 0) return 1;
    if (ai === bi) continue;
    const aNum = typeof ai === "number";
    const bNum = typeof bi === "number";
    if (aNum && bNum) return ai < bi ? -1 : 1;
    if (aNum !== bNum) return aNum ? -1 : 1;
    return String(ai) < String(bi) ? -1 : 1;
  }
  return 0;
}
function isUpdateAvailable(current, latest) {
  const pa = parseSemver(current);
  const pb = parseSemver(latest);
  if (!pa || !pb) return false;
  return compareSemver(pb.raw, pa.raw) > 0;
}
function buildReleaseTarballUrl(version) {
  const parsed = parseSemver(version);
  const normalized = parsed ? parsed.raw : String(version).replace(/^v/i, "");
  return `${GITHUB_RELEASES_URL}/download/v${normalized}/${PLUGIN_ID}-${normalized}.tgz`;
}
function buildCliUpgradeCommand(specOrUrl, profile = "web") {
  return `dsh plugin --profile ${profile} remove ${PLUGIN_ID} && dsh plugin --profile ${profile} add ${specOrUrl}`;
}
function sanitizeHttpsUrl(candidate, fallback = GITHUB_RELEASES_URL) {
  if (typeof candidate !== "string") return fallback;
  try {
    const parsed = new URL(candidate.trim());
    return parsed.protocol === "https:" ? parsed.href : fallback;
  } catch {
    return fallback;
  }
}

// src/shared/settings.ts
var SETTINGS_SCHEMA_VERSION = 1;
var ANIMATION_FPS_OPTIONS = [15, 24, 30, 45, 60, 0];
var COMPOSER_BEAM_PALETTES = [
  "gemini",
  "aurora",
  "colorful",
  "neon",
  "accent"
];
var SIDEBAR_BEAM_STYLES = [
  "sweep",
  "pulse-inner",
  "pulse-outside"
];
var SIDEBAR_BEAM_PALETTES = [
  "sync",
  "gemini",
  "aurora",
  "colorful",
  "neon",
  "accent"
];
var SIDEBAR_PROJECT_LIMIT_OPTIONS = [
  0,
  1,
  2,
  3,
  4,
  5,
  10,
  -1
];
var EFFORT_MOTION_OPTIONS = [
  "fast",
  "smooth",
  "quick",
  "full"
];
var EFFORT_REACHED_TICKS_OPTIONS = [
  "highlight",
  "dim",
  "hidden"
];
var EFFORT_PARTICLE_SHAPES = [
  "dot",
  "diamond",
  "spark",
  "glyph"
];
var BEAM_SCALE_MIN = 25;
var BEAM_SCALE_MAX = 200;
var DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  animationFps: 0,
  composerWorkingBeam: false,
  composerWorkingBeamPalette: "gemini",
  composerWorkingBeamSpeed: 100,
  composerWorkingBeamThickness: 100,
  sidebarRunningBeam: false,
  sidebarRunningBeamStyle: "sweep",
  sidebarRunningBeamPalette: "sync",
  sidebarRunningBeamSpeed: 100,
  sidebarHideNativeSpinner: true,
  sidebarTitleContext: false,
  sidebarRunningGroup: false,
  sidebarRunningGroupKeepUnread: false,
  sidebarRunningGroupKeepRead: false,
  sidebarProjectLimit: 0,
  taskbarBadge: true,
  keepTurnOutline: true,
  keepOverviewOpen: true,
  pinOverview: false,
  composerGitBar: false,
  effortMotion: "full",
  effortCarryEffort: true,
  effortShowOff: false,
  effortWheelTrack: false,
  effortReachedTicks: "hidden",
  effortComposerBar: true,
  effortCustomPalette: false,
  effortStartColor: "#4d93f8",
  effortMidColor: "#9333ea",
  effortEndColor: "#4c1d95",
  effortParticleShape: "dot",
  effortParticleGlyph: "✦",
  effortEffectMeteor: false,
  effortEffectDepth: false,
  effortEffectTwinkle: false,
  effortEffectBurst: false
});
var BEAMS_EFFECTS_RESET_KEYS = [
  "animationFps",
  "composerWorkingBeam",
  "composerWorkingBeamPalette",
  "composerWorkingBeamSpeed",
  "composerWorkingBeamThickness",
  "sidebarRunningBeam",
  "sidebarRunningBeamStyle",
  "sidebarRunningBeamPalette",
  "sidebarRunningBeamSpeed",
  "sidebarHideNativeSpinner"
];
var BEAMS_SIDEBAR_RESET_KEYS = [
  "sidebarTitleContext",
  "sidebarRunningGroup",
  "sidebarRunningGroupKeepUnread",
  "sidebarRunningGroupKeepRead",
  "sidebarProjectLimit",
  "taskbarBadge",
  "keepTurnOutline",
  "keepOverviewOpen",
  "pinOverview",
  "composerGitBar"
];
var EFFORT_SLIDER_APPEARANCE_RESET_KEYS = [
  "effortCustomPalette",
  "effortReachedTicks",
  "effortComposerBar",
  "effortStartColor",
  "effortMidColor",
  "effortEndColor",
  "effortParticleShape",
  "effortParticleGlyph",
  "effortEffectMeteor",
  "effortEffectDepth",
  "effortEffectTwinkle",
  "effortEffectBurst"
];
var EFFORT_SLIDER_RESET_KEYS = [
  "effortMotion",
  "effortCarryEffort",
  "effortShowOff",
  "effortWheelTrack",
  ...EFFORT_SLIDER_APPEARANCE_RESET_KEYS
];
var ALL_SETTING_KEYS = Object.keys(DEFAULT_SETTINGS);
var HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;
function isPlainRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isOneOf(value, allowed) {
  return allowed.includes(value);
}
function normalizeBoolean(value, fallback) {
  return typeof value === "boolean" ? value : fallback;
}
function normalizeHexColor(value, fallback) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed.toLowerCase() : fallback;
}
function normalizeEffortGlyph(value, fallback = DEFAULT_SETTINGS.effortParticleGlyph) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  const capped = trimmed.slice(0, 32);
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    const first = new Intl.Segmenter().segment(capped)[Symbol.iterator]().next().value;
    if (first?.segment) return first.segment;
  }
  const firstCodePoint = Array.from(capped)[0];
  return firstCodePoint || fallback;
}
function clampBeamScale(value, fallback = 100) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(BEAM_SCALE_MIN, Math.min(BEAM_SCALE_MAX, Math.round(value)));
}
function normalizeComposerPalette(value) {
  if (value === "quota") return DEFAULT_SETTINGS.composerWorkingBeamPalette;
  return isOneOf(value, COMPOSER_BEAM_PALETTES) ? value : DEFAULT_SETTINGS.composerWorkingBeamPalette;
}
function normalizeSidebarPalette(value) {
  if (value === "quota") return DEFAULT_SETTINGS.sidebarRunningBeamPalette;
  return isOneOf(value, SIDEBAR_BEAM_PALETTES) ? value : DEFAULT_SETTINGS.sidebarRunningBeamPalette;
}
function normalizeSettings(input) {
  const raw = isPlainRecord(input) ? input : {};
  return {
    enabled: normalizeBoolean(raw.enabled, DEFAULT_SETTINGS.enabled),
    animationFps: isOneOf(raw.animationFps, ANIMATION_FPS_OPTIONS) ? raw.animationFps : DEFAULT_SETTINGS.animationFps,
    composerWorkingBeam: normalizeBoolean(raw.composerWorkingBeam, DEFAULT_SETTINGS.composerWorkingBeam),
    composerWorkingBeamPalette: normalizeComposerPalette(raw.composerWorkingBeamPalette),
    composerWorkingBeamSpeed: clampBeamScale(
      raw.composerWorkingBeamSpeed,
      DEFAULT_SETTINGS.composerWorkingBeamSpeed
    ),
    composerWorkingBeamThickness: clampBeamScale(
      raw.composerWorkingBeamThickness,
      DEFAULT_SETTINGS.composerWorkingBeamThickness
    ),
    sidebarRunningBeam: normalizeBoolean(raw.sidebarRunningBeam, DEFAULT_SETTINGS.sidebarRunningBeam),
    sidebarRunningBeamStyle: isOneOf(raw.sidebarRunningBeamStyle, SIDEBAR_BEAM_STYLES) ? raw.sidebarRunningBeamStyle : DEFAULT_SETTINGS.sidebarRunningBeamStyle,
    sidebarRunningBeamPalette: normalizeSidebarPalette(raw.sidebarRunningBeamPalette),
    sidebarRunningBeamSpeed: clampBeamScale(
      raw.sidebarRunningBeamSpeed,
      DEFAULT_SETTINGS.sidebarRunningBeamSpeed
    ),
    sidebarHideNativeSpinner: normalizeBoolean(
      raw.sidebarHideNativeSpinner,
      DEFAULT_SETTINGS.sidebarHideNativeSpinner
    ),
    sidebarTitleContext: normalizeBoolean(raw.sidebarTitleContext, DEFAULT_SETTINGS.sidebarTitleContext),
    sidebarRunningGroup: normalizeBoolean(raw.sidebarRunningGroup, DEFAULT_SETTINGS.sidebarRunningGroup),
    sidebarRunningGroupKeepUnread: normalizeBoolean(
      raw.sidebarRunningGroupKeepUnread,
      DEFAULT_SETTINGS.sidebarRunningGroupKeepUnread
    ),
    sidebarRunningGroupKeepRead: normalizeBoolean(
      raw.sidebarRunningGroupKeepRead,
      DEFAULT_SETTINGS.sidebarRunningGroupKeepRead
    ),
    sidebarProjectLimit: isOneOf(raw.sidebarProjectLimit, SIDEBAR_PROJECT_LIMIT_OPTIONS) ? raw.sidebarProjectLimit : DEFAULT_SETTINGS.sidebarProjectLimit,
    taskbarBadge: normalizeBoolean(raw.taskbarBadge, DEFAULT_SETTINGS.taskbarBadge),
    keepTurnOutline: normalizeBoolean(raw.keepTurnOutline, DEFAULT_SETTINGS.keepTurnOutline),
    keepOverviewOpen: normalizeBoolean(raw.keepOverviewOpen, DEFAULT_SETTINGS.keepOverviewOpen),
    pinOverview: normalizeBoolean(raw.pinOverview, DEFAULT_SETTINGS.pinOverview),
    composerGitBar: normalizeBoolean(raw.composerGitBar, DEFAULT_SETTINGS.composerGitBar),
    effortMotion: isOneOf(raw.effortMotion, EFFORT_MOTION_OPTIONS) ? raw.effortMotion : DEFAULT_SETTINGS.effortMotion,
    effortCarryEffort: normalizeBoolean(raw.effortCarryEffort, DEFAULT_SETTINGS.effortCarryEffort),
    effortShowOff: normalizeBoolean(raw.effortShowOff, DEFAULT_SETTINGS.effortShowOff),
    effortWheelTrack: normalizeBoolean(raw.effortWheelTrack, DEFAULT_SETTINGS.effortWheelTrack),
    effortReachedTicks: isOneOf(raw.effortReachedTicks, EFFORT_REACHED_TICKS_OPTIONS) ? raw.effortReachedTicks : DEFAULT_SETTINGS.effortReachedTicks,
    effortComposerBar: normalizeBoolean(raw.effortComposerBar, DEFAULT_SETTINGS.effortComposerBar),
    effortCustomPalette: normalizeBoolean(raw.effortCustomPalette, DEFAULT_SETTINGS.effortCustomPalette),
    effortStartColor: normalizeHexColor(raw.effortStartColor, DEFAULT_SETTINGS.effortStartColor),
    effortMidColor: normalizeHexColor(raw.effortMidColor, DEFAULT_SETTINGS.effortMidColor),
    effortEndColor: normalizeHexColor(raw.effortEndColor, DEFAULT_SETTINGS.effortEndColor),
    effortParticleShape: isOneOf(raw.effortParticleShape, EFFORT_PARTICLE_SHAPES) ? raw.effortParticleShape : DEFAULT_SETTINGS.effortParticleShape,
    effortParticleGlyph: normalizeEffortGlyph(raw.effortParticleGlyph, DEFAULT_SETTINGS.effortParticleGlyph),
    effortEffectMeteor: normalizeBoolean(raw.effortEffectMeteor, DEFAULT_SETTINGS.effortEffectMeteor),
    effortEffectDepth: normalizeBoolean(raw.effortEffectDepth, DEFAULT_SETTINGS.effortEffectDepth),
    effortEffectTwinkle: normalizeBoolean(raw.effortEffectTwinkle, DEFAULT_SETTINGS.effortEffectTwinkle),
    effortEffectBurst: normalizeBoolean(raw.effortEffectBurst, DEFAULT_SETTINGS.effortEffectBurst)
  };
}
function mergeSettingsPatch(current, patch) {
  if (!isPlainRecord(patch)) {
    return normalizeSettings(current);
  }
  const merged = { ...current };
  for (const key of ALL_SETTING_KEYS) {
    if (!Object.hasOwn(patch, key)) continue;
    const candidate = patch[key];
    const probed = normalizeSettings({ ...DEFAULT_SETTINGS, [key]: candidate });
    const defaultVal = DEFAULT_SETTINGS[key];
    const isExplicitValidDefault = candidate === defaultVal || key === "composerWorkingBeamPalette" && candidate === "quota" || key === "sidebarRunningBeamPalette" && candidate === "quota" || typeof candidate === "number" && Number.isFinite(candidate) && (key === "composerWorkingBeamSpeed" || key === "composerWorkingBeamThickness" || key === "sidebarRunningBeamSpeed") || (key === "effortStartColor" || key === "effortMidColor" || key === "effortEndColor") && typeof candidate === "string" && HEX_COLOR_RE.test(candidate.trim()) || key === "effortParticleGlyph" && typeof candidate === "string" && candidate.trim().length > 0;
    if (probed[key] !== defaultVal || isExplicitValidDefault) {
      merged[key] = probed[key];
    }
  }
  return normalizeSettings(merged);
}
function resetSettingsGroup(current, group) {
  if (group === "all") {
    return { ...DEFAULT_SETTINGS };
  }
  const keys = group === "effects" ? BEAMS_EFFECTS_RESET_KEYS : group === "sidebar" ? BEAMS_SIDEBAR_RESET_KEYS : group === "effortAppearance" ? EFFORT_SLIDER_APPEARANCE_RESET_KEYS : EFFORT_SLIDER_RESET_KEYS;
  const next = { ...normalizeSettings(current) };
  for (const key of keys) {
    next[key] = DEFAULT_SETTINGS[key];
  }
  return normalizeSettings(next);
}
var LEGACY_EFFORT_KEY_MAP = {
  motion: "effortMotion",
  carryEffort: "effortCarryEffort",
  showOff: "effortShowOff",
  wheelTrack: "effortWheelTrack",
  reachedTicks: "effortReachedTicks",
  composerBar: "effortComposerBar",
  customPalette: "effortCustomPalette",
  startColor: "effortStartColor",
  midColor: "effortMidColor",
  endColor: "effortEndColor",
  particleShape: "effortParticleShape",
  particleGlyph: "effortParticleGlyph",
  effectMeteor: "effortEffectMeteor",
  effectDepth: "effortEffectDepth",
  effectTwinkle: "effortEffectTwinkle",
  effectBurst: "effortEffectBurst"
};
function extractLegacyEffortPatch(raw) {
  if (!isPlainRecord(raw)) return null;
  const candidate = {};
  let hasAny = false;
  for (const [legacyKey, targetKey] of Object.entries(LEGACY_EFFORT_KEY_MAP)) {
    if (Object.hasOwn(raw, legacyKey)) {
      candidate[targetKey] = raw[legacyKey];
      hasAny = true;
    }
  }
  if (!hasAny) return null;
  const normalized = mergeSettingsPatch({ ...DEFAULT_SETTINGS }, candidate);
  const patch = {};
  for (const targetKey of Object.keys(candidate)) {
    patch[targetKey] = normalized[targetKey];
  }
  return patch;
}
var REMOVED_LEGACY_KEYS = [
  "language",
  "composerQuotaHalo",
  "composerQuotaHaloWindow",
  "composerQuotaHaloTone",
  "composerHideVoiceButton"
];
function migratePersistedSettings(rawInput, baseline = DEFAULT_SETTINGS) {
  if (!isPlainRecord(rawInput)) {
    return {
      settings: normalizeSettings(baseline),
      schemaVersion: SETTINGS_SCHEMA_VERSION,
      previousSchemaVersion: 0,
      previousPluginVersion: null,
      migrated: false,
      downgradedFromFutureSchema: false
    };
  }
  const nestedSettings = isPlainRecord(rawInput.settings) ? rawInput.settings : null;
  const sourceRecord = nestedSettings ? { ...nestedSettings } : { ...rawInput };
  const rawSchema = typeof rawInput.$schemaVersion === "number" && Number.isInteger(rawInput.$schemaVersion) && rawInput.$schemaVersion >= 0 ? rawInput.$schemaVersion : typeof rawInput.schemaVersion === "number" && Number.isInteger(rawInput.schemaVersion) && rawInput.schemaVersion >= 0 ? rawInput.schemaVersion : 0;
  const rawPluginVer = typeof rawInput.$pluginVersion === "string" && isValidSemver(rawInput.$pluginVersion) ? rawInput.$pluginVersion.trim() : typeof rawInput.pluginVersion === "string" && isValidSemver(rawInput.pluginVersion) ? rawInput.pluginVersion.trim() : null;
  let migrated = rawSchema < SETTINGS_SCHEMA_VERSION || nestedSettings !== null;
  if (rawSchema < 1) {
    const legacyEffort = extractLegacyEffortPatch(sourceRecord);
    if (legacyEffort) {
      for (const [k, v] of Object.entries(legacyEffort)) {
        if (!Object.hasOwn(sourceRecord, k)) {
          sourceRecord[k] = v;
        }
      }
      migrated = true;
    }
    for (const retiredKey of REMOVED_LEGACY_KEYS) {
      if (Object.hasOwn(sourceRecord, retiredKey)) {
        delete sourceRecord[retiredKey];
        migrated = true;
      }
    }
    if (sourceRecord.composerWorkingBeamPalette === "quota" || sourceRecord.sidebarRunningBeamPalette === "quota") {
      migrated = true;
    }
  }
  const normalized = mergeSettingsPatch(baseline, sourceRecord);
  return {
    settings: normalized,
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    previousSchemaVersion: rawSchema,
    previousPluginVersion: rawPluginVer,
    migrated,
    downgradedFromFutureSchema: rawSchema > SETTINGS_SCHEMA_VERSION
  };
}
function serializeSettingsDocument(settings, pluginVersion = PLUGIN_VERSION) {
  return {
    $schemaVersion: SETTINGS_SCHEMA_VERSION,
    $pluginVersion: pluginVersion,
    ...normalizeSettings(settings)
  };
}

// src/host/upgrade.ts
function resolveTarballAssetUrl(assets, latestVersion) {
  const expectedName = `${PLUGIN_ID}-${latestVersion}.tgz`;
  if (Array.isArray(assets)) {
    for (const item of assets) {
      if (typeof item !== "object" || item === null) continue;
      const rec = item;
      if (rec.name === expectedName && typeof rec.browser_download_url === "string") {
        return sanitizeHttpsUrl(rec.browser_download_url, buildReleaseTarballUrl(latestVersion));
      }
    }
    for (const item of assets) {
      if (typeof item !== "object" || item === null) continue;
      const rec = item;
      if (typeof rec.name === "string" && rec.name.endsWith(".tgz") && typeof rec.browser_download_url === "string") {
        return sanitizeHttpsUrl(rec.browser_download_url, buildReleaseTarballUrl(latestVersion));
      }
    }
  }
  return buildReleaseTarballUrl(latestVersion);
}
function createUpdateChecker(deps = {}) {
  const currentVersion = deps.currentVersion ?? PLUGIN_VERSION;
  const releaseApiUrl = deps.releaseApiUrl ?? GITHUB_LATEST_RELEASE_API;
  const webLatestReleaseUrl = deps.webLatestReleaseUrl ?? `${GITHUB_RELEASES_URL}/latest`;
  const timeoutMs = deps.timeoutMs ?? 5e3;
  const fetchFn = deps.fetchImpl ?? (typeof globalThis.fetch === "function" ? globalThis.fetch.bind(globalThis) : void 0);
  let inFlight = null;
  const tryWebRedirectFallback = async (checkedAt) => {
    if (!fetchFn) return null;
    try {
      const webRes = await fetchFn(webLatestReleaseUrl, {
        method: "GET",
        redirect: "follow",
        headers: {
          "user-agent": `${PLUGIN_ID}/${currentVersion}`
        },
        signal: AbortSignal.timeout(timeoutMs)
      });
      if (!webRes.ok) return null;
      const finalUrl = sanitizeHttpsUrl(webRes.url, "");
      const tagMatch = /\/releases\/tag\/([^/?#]+)/i.exec(finalUrl);
      const rawTag = tagMatch?.[1] ? decodeURIComponent(tagMatch[1]) : "";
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
        code: updateAvailable ? "UPDATE_AVAILABLE" : "UP_TO_DATE",
        checkedAt
      };
    } catch {
      return null;
    }
  };
  const runCheck = async () => {
    const checkedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (!fetchFn) {
      return {
        ok: false,
        currentVersion,
        updateAvailable: false,
        releaseUrl: GITHUB_RELEASES_URL,
        code: "UPDATE_CHECK_FAILED",
        error: "Host fetch runtime is unavailable",
        checkedAt
      };
    }
    try {
      const response = await fetchFn(releaseApiUrl, {
        method: "GET",
        headers: {
          accept: "application/vnd.github+json",
          "user-agent": `${PLUGIN_ID}/${currentVersion}`
        },
        signal: AbortSignal.timeout(timeoutMs)
      });
      if (response.status === 403 || response.status === 429) {
        const fallbackResult = await tryWebRedirectFallback(checkedAt);
        if (fallbackResult) return fallbackResult;
        return {
          ok: false,
          currentVersion,
          updateAvailable: false,
          releaseUrl: GITHUB_RELEASES_URL,
          code: "RATE_LIMITED",
          error: `GitHub API HTTP ${response.status}`,
          checkedAt
        };
      }
      if (!response.ok) {
        return {
          ok: false,
          currentVersion,
          updateAvailable: false,
          releaseUrl: GITHUB_RELEASES_URL,
          code: "UPDATE_CHECK_FAILED",
          error: `GitHub API HTTP ${response.status}`,
          checkedAt
        };
      }
      const payload = await response.json();
      const parsedLatest = parseSemver(payload?.tag_name ?? payload?.name);
      if (!parsedLatest) {
        return {
          ok: false,
          currentVersion,
          updateAvailable: false,
          releaseUrl: sanitizeHttpsUrl(payload?.html_url, GITHUB_RELEASES_URL),
          code: "UPDATE_CHECK_FAILED",
          error: "Latest GitHub release has no valid SemVer tag",
          checkedAt
        };
      }
      const latestVersion = parsedLatest.raw;
      const updateAvailable = isUpdateAvailable(currentVersion, latestVersion);
      const releaseUrl = sanitizeHttpsUrl(payload?.html_url, `${GITHUB_RELEASES_URL}/tag/v${latestVersion}`);
      const tarballUrl = resolveTarballAssetUrl(payload?.assets, latestVersion);
      const publishedAt = typeof payload?.published_at === "string" ? payload.published_at : null;
      return {
        ok: true,
        currentVersion,
        latestVersion,
        updateAvailable,
        releaseUrl,
        tarballUrl,
        cliUpgradeCommand: buildCliUpgradeCommand(tarballUrl),
        publishedAt,
        code: updateAvailable ? "UPDATE_AVAILABLE" : "UP_TO_DATE",
        checkedAt
      };
    } catch (err) {
      const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
      return {
        ok: false,
        currentVersion,
        updateAvailable: false,
        releaseUrl: GITHUB_RELEASES_URL,
        code: timedOut ? "UPDATE_CHECK_TIMEOUT" : "UPDATE_CHECK_FAILED",
        error: timedOut ? `Timed out after ${timeoutMs}ms` : err instanceof Error ? err.message : String(err),
        checkedAt
      };
    }
  };
  return {
    getLocalInfo() {
      const migrationInfo = deps.getMigrationInfo?.();
      return {
        ok: true,
        pluginId: PLUGIN_ID,
        version: currentVersion,
        schemaVersion: SETTINGS_SCHEMA_VERSION,
        dshEngine: DSH_ENGINE_RANGE,
        repoUrl: GITHUB_REPO_URL,
        releasesUrl: GITHUB_RELEASES_URL,
        ...migrationInfo ? {
          migration: {
            previousSchemaVersion: migrationInfo.previousSchemaVersion,
            previousPluginVersion: migrationInfo.previousPluginVersion,
            migrated: migrationInfo.migrated,
            downgradedFromFutureSchema: migrationInfo.downgradedFromFutureSchema
          }
        } : {}
      };
    },
    checkForUpdates() {
      if (inFlight) return inFlight;
      inFlight = runCheck().finally(() => {
        inFlight = null;
      });
      return inFlight;
    }
  };
}

// src/host/routes.ts
var ROUTE_PREFIX = "/__pui";
var MAX_BODY_BYTES = 256 * 1024;
var PayloadTooLargeError = class extends Error {
  constructor() {
    super("Request body exceeds 256 KiB limit");
  }
};
function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.end(JSON.stringify(payload));
}
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
async function readBoundedJsonBody(req) {
  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = typeof chunk === "string" ? Buffer.from(chunk, "utf8") : chunk;
    totalBytes += buf.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      req.resume?.();
      throw new PayloadTooLargeError();
    }
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks, totalBytes).toString("utf8").trim();
  if (!text) return {};
  return JSON.parse(text);
}
function isValidResetGroup(value) {
  return value === "effects" || value === "sidebar" || value === "effort" || value === "effortAppearance" || value === "all";
}
function resolveGitHttpStatus(result) {
  if (!isPlainObject(result) || result.ok !== false) return 200;
  switch (result.code) {
    case "MISSING_PATH":
    case "INVALID_PATH":
    case "INVALID_BRANCH":
      return 400;
    case "WORKSPACE_MISSING":
    case "NOT_A_GIT_REPO":
    case "BRANCH_NOT_FOUND":
    case "PATH_NOT_FOUND":
    case "NOT_A_DIRECTORY":
      return 404;
    case "OPERATION_IN_PROGRESS":
    case "CHECKED_OUT_IN_WORKTREE":
    case "CHECKOUT_CONFLICT":
      return 409;
    default:
      return 500;
  }
}
function createRoutesHandler({
  store,
  gitService,
  updateChecker,
  requireOwner = false
}) {
  const versionService = updateChecker ?? createUpdateChecker({ getMigrationInfo: () => store.getMigrationInfo() });
  return async (req, res, peer) => {
    try {
      if (requireOwner && peer?.principal?.kind !== "owner") {
        sendJson(res, 403, { ok: false, code: "FORBIDDEN", error: "Owner access required" });
        return;
      }
      if (!requireOwner && peer !== void 0 && peer.principal?.kind !== "owner") {
        sendJson(res, 403, { ok: false, code: "FORBIDDEN", error: "Owner access required" });
        return;
      }
      let target;
      try {
        target = new URL(req.url ?? "/", "http://127.0.0.1");
      } catch {
        sendJson(res, 400, { ok: false, code: "INVALID_URL", error: "Malformed request URL" });
        return;
      }
      const pathname = target.pathname;
      const method = (req.method ?? "GET").toUpperCase();
      if (pathname === `${ROUTE_PREFIX}/settings`) {
        if (method === "GET") {
          sendJson(res, 200, { ok: true, settings: store.get() });
          return;
        }
        if (method === "PATCH") {
          let body;
          try {
            body = await readBoundedJsonBody(req);
          } catch (err) {
            if (err instanceof PayloadTooLargeError) {
              sendJson(res, 413, { ok: false, code: "PAYLOAD_TOO_LARGE", error: err.message });
              return;
            }
            sendJson(res, 400, { ok: false, code: "INVALID_JSON", error: "Request body must be valid JSON" });
            return;
          }
          if (!isPlainObject(body) || !isPlainObject(body.patch)) {
            sendJson(res, 400, { ok: false, code: "INVALID_PATCH", error: 'Body must contain a "patch" object' });
            return;
          }
          const settings = await store.patch(body.patch);
          sendJson(res, 200, { ok: true, settings });
          return;
        }
        res.setHeader("allow", "GET, PATCH");
        sendJson(res, 405, { ok: false, code: "METHOD_NOT_ALLOWED", error: `Unsupported method: ${method}` });
        return;
      }
      if (pathname === `${ROUTE_PREFIX}/settings/reset`) {
        if (method !== "POST") {
          res.setHeader("allow", "POST");
          sendJson(res, 405, { ok: false, code: "METHOD_NOT_ALLOWED", error: `Unsupported method: ${method}` });
          return;
        }
        let body;
        try {
          body = await readBoundedJsonBody(req);
        } catch (err) {
          if (err instanceof PayloadTooLargeError) {
            sendJson(res, 413, { ok: false, code: "PAYLOAD_TOO_LARGE", error: err.message });
            return;
          }
          sendJson(res, 400, { ok: false, code: "INVALID_JSON", error: "Request body must be valid JSON" });
          return;
        }
        if (!isPlainObject(body) || !isValidResetGroup(body.group)) {
          sendJson(res, 400, {
            ok: false,
            code: "INVALID_RESET_GROUP",
            error: 'Body must specify group: "effects" | "sidebar" | "effort" | "effortAppearance" | "all"'
          });
          return;
        }
        const settings = await store.reset(body.group);
        sendJson(res, 200, { ok: true, settings });
        return;
      }
      if (pathname === `${ROUTE_PREFIX}/version`) {
        if (method !== "GET") {
          res.setHeader("allow", "GET");
          sendJson(res, 405, { ok: false, code: "METHOD_NOT_ALLOWED", error: `Unsupported method: ${method}` });
          return;
        }
        sendJson(res, 200, versionService.getLocalInfo());
        return;
      }
      if (pathname === `${ROUTE_PREFIX}/version/check`) {
        if (method !== "GET") {
          res.setHeader("allow", "GET");
          sendJson(res, 405, { ok: false, code: "METHOD_NOT_ALLOWED", error: `Unsupported method: ${method}` });
          return;
        }
        const result = await versionService.checkForUpdates();
        const status = result.ok ? 200 : result.code === "UPDATE_CHECK_TIMEOUT" ? 504 : result.code === "RATE_LIMITED" ? 429 : 502;
        sendJson(res, status, result);
        return;
      }
      if (pathname.startsWith(`${ROUTE_PREFIX}/git/`)) {
        if (!gitService) {
          sendJson(res, 501, {
            ok: false,
            code: "GIT_NOT_ENABLED",
            error: "Git context service is unavailable"
          });
          return;
        }
        if (pathname === `${ROUTE_PREFIX}/git/context` && method === "GET") {
          const targetPath = target.searchParams.get("path") ?? "";
          if (!targetPath) {
            sendJson(res, 400, { ok: false, code: "MISSING_PATH", error: "Missing path query parameter" });
            return;
          }
          const force = target.searchParams.get("force") === "1";
          const result = await gitService.inspectWorkspaceGit(targetPath, { force });
          sendJson(res, 200, result);
          return;
        }
        if (pathname === `${ROUTE_PREFIX}/git/branches` && method === "GET") {
          const targetPath = target.searchParams.get("path") ?? "";
          if (!targetPath) {
            sendJson(res, 400, { ok: false, code: "MISSING_PATH", error: "Missing path query parameter" });
            return;
          }
          const result = await gitService.listWorkspaceBranches(targetPath);
          sendJson(res, resolveGitHttpStatus(result), result);
          return;
        }
        if (pathname === `${ROUTE_PREFIX}/git/switch` && method === "POST") {
          let body;
          try {
            body = await readBoundedJsonBody(req);
          } catch (err) {
            if (err instanceof PayloadTooLargeError) {
              sendJson(res, 413, { ok: false, code: "PAYLOAD_TOO_LARGE", error: err.message });
              return;
            }
            sendJson(res, 400, { ok: false, code: "INVALID_JSON", error: "Request body must be valid JSON" });
            return;
          }
          if (!isPlainObject(body) || typeof body.path !== "string" || typeof body.branch !== "string") {
            sendJson(res, 400, { ok: false, code: "INVALID_BODY", error: "Body must contain path and branch strings" });
            return;
          }
          const result = await gitService.switchWorkspaceBranch(body.path, body.branch);
          sendJson(res, resolveGitHttpStatus(result), result);
          return;
        }
        if (pathname === `${ROUTE_PREFIX}/git/open-folder` && method === "POST") {
          let body;
          try {
            body = await readBoundedJsonBody(req);
          } catch (err) {
            if (err instanceof PayloadTooLargeError) {
              sendJson(res, 413, { ok: false, code: "PAYLOAD_TOO_LARGE", error: err.message });
              return;
            }
            sendJson(res, 400, { ok: false, code: "INVALID_JSON", error: "Request body must be valid JSON" });
            return;
          }
          if (!isPlainObject(body) || typeof body.path !== "string") {
            sendJson(res, 400, { ok: false, code: "INVALID_BODY", error: "Body must contain path string" });
            return;
          }
          const result = await gitService.openFolder(body.path);
          sendJson(res, resolveGitHttpStatus(result), result);
          return;
        }
      }
      sendJson(res, 404, { ok: false, code: "NOT_FOUND", error: `Unknown route: ${pathname}` });
    } catch (err) {
      try {
        if (!res.headersSent) {
          sendJson(res, 500, {
            ok: false,
            code: "INTERNAL_ERROR",
            error: err instanceof Error ? err.message : String(err)
          });
        } else {
          res.end();
        }
      } catch {
      }
    }
  };
}

// src/host/settings-store.ts
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
function resolveStorePath(_ctx) {
  const envHome = process.env.DSH_HOME?.trim();
  const baseDir = envHome && envHome.length > 0 ? envHome : path.join(os.homedir(), ".dsh");
  return path.join(baseDir, "power-ui", "settings.json");
}
function readInitialJsonObject(filePath) {
  if (!existsSync(filePath)) return void 0;
  try {
    const raw = readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
  }
  return void 0;
}
async function renameWithRetry(fromPath, toPath) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await rename(fromPath, toPath);
      return;
    } catch (err) {
      lastError = err;
      const code = err.code;
      if (code !== "EPERM" && code !== "EBUSY" && code !== "EACCES") throw err;
      if (attempt < 2) await new Promise((resolve2) => setTimeout(resolve2, 40 * (attempt + 1)));
    }
  }
  throw lastError;
}
async function writeJsonAtomic(filePath, payload) {
  const dir = path.dirname(filePath);
  await mkdir(dir, { recursive: true });
  const tmpPath = path.join(dir, `.settings.tmp.${process.pid}.${randomUUID()}`);
  const documentPayload = serializeSettingsDocument(payload, PLUGIN_VERSION);
  const serialized = `${JSON.stringify(documentPayload, null, 2)}
`;
  try {
    await writeFile(tmpPath, serialized, "utf8");
    await renameWithRetry(tmpPath, filePath);
  } catch (err) {
    try {
      await rm(tmpPath, { force: true });
    } catch {
    }
    throw err;
  }
}
function createSettingsStore(filePath, initialConfig) {
  const baseline = initialConfig ? mergeSettingsPatch({ ...DEFAULT_SETTINGS }, initialConfig) : normalizeSettings({ ...DEFAULT_SETTINGS });
  const persisted = readInitialJsonObject(filePath);
  const initialMigration = persisted ? migratePersistedSettings(persisted, baseline) : {
    settings: baseline,
    schemaVersion: 1,
    previousSchemaVersion: 1,
    previousPluginVersion: PLUGIN_VERSION,
    migrated: false,
    downgradedFromFutureSchema: false
  };
  let current = initialMigration.settings;
  let writeQueue = Promise.resolve();
  let migrationPersisted = !initialMigration.migrated;
  const enqueueWrite = (computeNext) => {
    const run = writeQueue.then(async () => {
      const next = computeNext();
      await writeJsonAtomic(filePath, next);
      current = next;
      return { ...current };
    });
    writeQueue = run.then(
      () => void 0,
      () => void 0
    );
    return run;
  };
  if (!migrationPersisted) {
    migrationPersisted = true;
    void enqueueWrite(() => current).catch(() => {
    });
  }
  return {
    filePath,
    get() {
      return { ...current };
    },
    getMigrationInfo() {
      return { ...initialMigration, settings: { ...current } };
    },
    patch(patchData) {
      return enqueueWrite(() => mergeSettingsPatch(current, patchData));
    },
    reset(group) {
      return enqueueWrite(() => resetSettingsGroup(current, group));
    },
    flush() {
      return writeQueue;
    }
  };
}

// src/host/index.ts
function resolveLogger(candidate) {
  try {
    if (typeof candidate === "function") {
      return candidate(PLUGIN_ID) ?? console;
    }
    if (candidate && typeof candidate === "object") {
      return candidate;
    }
  } catch {
  }
  return console;
}
function auditClientBundle(logger) {
  try {
    const clientUrl = new URL("./client.js", import.meta.url);
    const bundle = readFileSync2(fileURLToPath(clientUrl), "utf8");
    const problems = [];
    if (!bundle.includes("__ModuleLoader__.load")) problems.push("missing __ModuleLoader__.load");
    if (!bundle.includes(`id: "${PLUGIN_ID}"`) && !bundle.includes(`id: '${PLUGIN_ID}'`)) {
      problems.push(`missing bundle id "${PLUGIN_ID}"`);
    }
    if (!bundle.includes("return module.exports")) problems.push("missing module.exports return");
    if (!/exports\.apply\s*=|apply\s*:/.test(bundle)) problems.push("missing exports.apply");
    if (/@deepseek-ai\/dsh-/.test(bundle)) problems.push("forbidden @deepseek-ai/dsh-* runtime import");
    if (problems.length > 0) {
      logger.warn?.(`[${PLUGIN_ID}] dist/client.js audit warning: ${problems.join("; ")}`);
    }
  } catch (err) {
    logger.warn?.(`[${PLUGIN_ID}] unable to audit dist/client.js (fail-open):`, err);
  }
}
function apply(ctx, initialConfig) {
  const logger = resolveLogger(ctx?.logger);
  try {
    auditClientBundle(logger);
    const store = createSettingsStore(resolveStorePath(ctx), initialConfig);
    const gitService = createGitContextService();
    const updateChecker = createUpdateChecker({
      getMigrationInfo: () => store.getMigrationInfo()
    });
    ctx.on?.("webserver/index-inject", (table) => {
      try {
        if (!Array.isArray(table)) return;
        const row = {
          kind: "global",
          name: "__DSH_POWER_UI_BOOT__",
          value: {
            version: PLUGIN_VERSION,
            settings: store.get()
          }
        };
        table.push(row);
      } catch (err) {
        logger.warn?.(`[${PLUGIN_ID}] index-inject failed:`, err);
      }
    });
    ctx.inject?.(["webServer"], (sub) => {
      sub.effect?.(() => {
        if (!sub.webServer) return void 0;
        const handler = createRoutesHandler({ store, gitService, updateChecker, requireOwner: true });
        const unregister = sub.webServer.register({
          kind: "prefix",
          path: ROUTE_PREFIX,
          auth: "required",
          handler
        });
        return () => {
          try {
            unregister?.();
          } catch {
          }
        };
      });
    });
    ctx.inject?.(["settings"], (sub) => {
      sub.effect?.(() => {
        try {
          return sub.settings?.configure?.({ auto: false }, ctx.fiber);
        } catch {
          return void 0;
        }
      });
    });
  } catch (err) {
    try {
      logger.warn?.(`[${PLUGIN_ID}] host apply failed (fail-open):`, err);
    } catch {
    }
  }
}
var index_default = { apply };
export {
  apply,
  index_default as default
};
//# sourceMappingURL=host.js.map
