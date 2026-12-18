window.__ModuleLoader__.load({
  id: "dsh-power-ui",
  factory: function (require) {
    var module = { exports: {} };
    var exports = module.exports;
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.ts
var index_exports = {};
__export(index_exports, {
  apply: () => apply2,
  inject: () => inject2
});
module.exports = __toCommonJS(index_exports);
var import_react10 = __toESM(require("react"), 1);

// src/client/bridge-selectors.ts
function projectSummary(summary) {
  const projectionValues = summary.projectionValues;
  const catalog = projectionValues?.subagentCatalog;
  return {
    id: summary.id,
    title: summary.title,
    displayTitle: summary.displayTitle,
    cwd: summary.cwd,
    origin: summary.origin,
    parentId: summary.parentId,
    running: summary.running,
    blank: summary.blank,
    retainedBy: summary.retainedBy ? { mainView: summary.retainedBy.mainView } : void 0,
    updatedAt: summary.updatedAt,
    createdAt: summary.createdAt,
    projectionValues: projectionValues?.createdAt !== void 0 || catalog !== void 0 ? {
      createdAt: projectionValues?.createdAt,
      subagentCatalog: catalog === void 0 ? void 0 : catalog.map((entry) => ({ running: entry?.running }))
    } : void 0
  };
}
function selectBridgeSessionList(snapshot) {
  const byId = {};
  for (const key of Object.keys(snapshot.byId ?? {})) {
    const summary = snapshot.byId[key];
    if (summary) byId[key] = projectSummary(summary);
  }
  return {
    phase: snapshot.phase,
    ids: snapshot.ids ? [...snapshot.ids] : [],
    byId
  };
}
function sameNumberOrString(a, b) {
  return a === b;
}
function sameSummary(a, b) {
  const ac = a.projectionValues?.subagentCatalog;
  const bc = b.projectionValues?.subagentCatalog;
  if (ac === void 0 !== (bc === void 0)) return false;
  if (ac !== void 0 && bc !== void 0) {
    if (ac.length !== bc.length) return false;
    for (let i = 0; i < ac.length; i += 1) {
      if (Boolean(ac[i]?.running) !== Boolean(bc[i]?.running)) return false;
    }
  }
  return a.id === b.id && a.title === b.title && a.displayTitle === b.displayTitle && a.cwd === b.cwd && a.origin === b.origin && a.parentId === b.parentId && a.running === b.running && a.blank === b.blank && a.retainedBy?.mainView === b.retainedBy?.mainView && a.updatedAt === b.updatedAt && sameNumberOrString(a.createdAt, b.createdAt) && sameNumberOrString(a.projectionValues?.createdAt, b.projectionValues?.createdAt);
}
function equalBridgeSessionList(a, b) {
  if (a === b) return true;
  if (a.phase !== b.phase || a.ids.length !== b.ids.length) return false;
  for (let i = 0; i < a.ids.length; i += 1) {
    if (a.ids[i] !== b.ids[i]) return false;
  }
  const aKeys = Object.keys(a.byId);
  const bKeys = Object.keys(b.byId);
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    const aSummary = a.byId[key];
    const bSummary = b.byId[key];
    if (!aSummary || !bSummary || !sameSummary(aSummary, bSummary)) return false;
  }
  return true;
}
function projectWorkspace(workspace) {
  return {
    workspaceId: workspace.workspaceId,
    path: workspace.path,
    title: workspace.title,
    sessionIds: workspace.sessionIds ? [...workspace.sessionIds] : void 0
  };
}
function selectBridgeWorkspaceList(snapshot) {
  return {
    items: (snapshot.items ?? []).map(projectWorkspace),
    archivedSessionIds: snapshot.archivedSessionIds ? [...snapshot.archivedSessionIds] : void 0,
    pinnedSessionIds: snapshot.pinnedSessionIds ? [...snapshot.pinnedSessionIds] : void 0
  };
}
function sameOptionalStringArray(a, b) {
  const left = a ?? [];
  const right = b ?? [];
  if (left.length !== right.length) return false;
  for (let i = 0; i < left.length; i += 1) if (left[i] !== right[i]) return false;
  return true;
}
function equalBridgeWorkspaceList(a, b) {
  if (a === b) return true;
  if (!sameOptionalStringArray(a.archivedSessionIds, b.archivedSessionIds)) return false;
  if (!sameOptionalStringArray(a.pinnedSessionIds, b.pinnedSessionIds)) return false;
  if (a.items.length !== b.items.length) return false;
  for (let i = 0; i < a.items.length; i += 1) {
    const left = a.items[i];
    const right = b.items[i];
    if (!left || !right) return false;
    if (left.workspaceId !== right.workspaceId || left.path !== right.path || left.title !== right.title || !sameOptionalStringArray(left.sessionIds, right.sessionIds)) {
      return false;
    }
  }
  return true;
}
function projectStatus(status) {
  return {
    running: status.running,
    pendingInteraction: status.pendingInteraction,
    completionUnread: status.completionUnread,
    completionFailed: status.completionFailed
  };
}
function selectBridgeSessionStatuses(statuses) {
  const next = /* @__PURE__ */ new Map();
  for (const [id, status] of statuses) {
    if (status) next.set(id, projectStatus(status));
  }
  return next;
}
function equalBridgeSessionStatuses(a, b) {
  if (a === b) return true;
  if (a.size !== b.size) return false;
  for (const [id, left] of a) {
    const right = b.get(id);
    if (!right || left.running !== right.running || left.pendingInteraction !== right.pendingInteraction || left.completionUnread !== right.completionUnread || left.completionFailed !== right.completionFailed) {
      return false;
    }
  }
  return true;
}

// src/client/bridge.ts
function toTimestampMs(value, fallback) {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return fallback;
}
function basenameOfPath(targetPath) {
  if (!targetPath) return "";
  const cleaned = targetPath.replace(/[\\/]+$/, "");
  const idx = Math.max(cleaned.lastIndexOf("/"), cleaned.lastIndexOf("\\"));
  return idx >= 0 ? cleaned.slice(idx + 1) : cleaned;
}
function countSubagentsForSession(sessionId, summary, runningSubagentCounts) {
  let count = 0;
  const catalog = summary.projectionValues?.subagentCatalog;
  if (Array.isArray(catalog)) {
    for (const item of catalog) {
      if (item && item.running) count += 1;
    }
    if (count > 0) return count;
  }
  return runningSubagentCounts.get(sessionId) ?? 0;
}
function resolveMainRowSessionId(byId, probeReport) {
  let current = Object.values(byId).find((row) => (row.retainedBy?.mainView ?? 0) > 0);
  const visited = /* @__PURE__ */ new Set();
  while (current && (current.origin === "subagent" || current.origin === "side") && current.parentId && !visited.has(current.id)) {
    visited.add(current.id);
    const parent = byId[current.parentId];
    if (!parent) break;
    current = parent;
  }
  return current?.id ?? probeReport?.sessionId;
}
function safeGet(ctx, name) {
  if (!ctx) return void 0;
  try {
    if (typeof ctx.get === "function") {
      const val = ctx.get(name);
      if (val !== void 0) return val;
    }
  } catch {
  }
  try {
    return ctx[name];
  } catch {
    return void 0;
  }
}
function createDshBridge(ctx) {
  const listeners = /* @__PURE__ */ new Set();
  const cleanups = [];
  let disposed = false;
  let sessionsState;
  let workspacesState;
  let statusesMap;
  let composerProbe = null;
  let sessionsService = safeGet(ctx, "sessions");
  let workspacesService = safeGet(ctx, "workspaces");
  let statusService = safeGet(ctx, "uiSession.sessionStatus") ?? safeGet(ctx, "uiSession")?.sessionStatus;
  let uiWorkspace = safeGet(ctx, "uiWorkspace");
  const emptySnapshot = Object.freeze({
    ready: false,
    mainSessionId: void 0,
    sessionsById: /* @__PURE__ */ new Map(),
    workspaceOrder: [],
    workspaceSessionCounts: /* @__PURE__ */ new Map(),
    signature: ""
  });
  let snapshot = emptySnapshot;
  function buildSnapshot() {
    const byId = sessionsState?.byId ?? {};
    const workspaceItems = workspacesState?.items ?? [];
    const archivedSet = new Set(workspacesState?.archivedSessionIds ?? []);
    const pinnedSet = new Set(workspacesState?.pinnedSessionIds ?? []);
    const sessionToWorkspace = /* @__PURE__ */ new Map();
    const workspaceOrder = [];
    const workspaceSessionCounts = /* @__PURE__ */ new Map();
    for (const ws of workspaceItems) {
      workspaceOrder.push(ws.workspaceId);
      workspaceSessionCounts.set(ws.workspaceId, ws.sessionIds?.length ?? 0);
      const wsTitle = ws.title && ws.title.trim() || basenameOfPath(ws.path) || ws.workspaceId;
      for (const sid of ws.sessionIds ?? []) {
        sessionToWorkspace.set(sid, {
          workspaceId: ws.workspaceId,
          title: wsTitle,
          path: ws.path
        });
      }
    }
    const mainSessionId = resolveMainRowSessionId(byId, composerProbe);
    const sessionsById = /* @__PURE__ */ new Map();
    const sigParts = [`main=${mainSessionId ?? ""}`];
    const runningSubagentCounts = /* @__PURE__ */ new Map();
    for (const child of Object.values(byId)) {
      if (child && child.origin === "subagent" && child.parentId && child.running) {
        runningSubagentCounts.set(child.parentId, (runningSubagentCounts.get(child.parentId) ?? 0) + 1);
      }
    }
    const allIds = /* @__PURE__ */ new Set([
      ...sessionsState?.ids ?? [],
      ...Object.keys(byId),
      ...statusesMap ? [...statusesMap.keys()] : []
    ]);
    for (const id of allIds) {
      const summary = byId[id];
      if (summary?.origin === "subagent" || summary?.origin === "side") continue;
      const statusEntry = statusesMap?.get(id);
      const pendingInteraction = statusEntry?.pendingInteraction ?? (composerProbe?.sessionId === id ? composerProbe.pendingInteraction : void 0);
      const waiting = pendingInteraction !== void 0;
      const running = Boolean(
        statusEntry?.running ?? summary?.running ?? (composerProbe?.sessionId === id ? composerProbe.running : false)
      );
      const completionUnread = Boolean(statusEntry?.completionUnread);
      const completionFailed = Boolean(statusEntry?.completionFailed);
      const activeSubagentCount = summary ? countSubagentsForSession(id, summary, runningSubagentCounts) : 0;
      const wsInfo = sessionToWorkspace.get(id);
      const workspacePath = wsInfo?.path ?? summary?.cwd ?? (composerProbe?.sessionId === id ? composerProbe.workspacePath : void 0);
      const workspaceName = wsInfo?.title ?? (workspacePath ? basenameOfPath(workspacePath) : void 0);
      const updatedAtMs = toTimestampMs(summary?.updatedAt, 0);
      const createdAtMs = toTimestampMs(
        summary?.createdAt ?? summary?.projectionValues?.createdAt,
        updatedAtMs
      );
      const blank = Boolean(summary?.blank ?? (composerProbe?.sessionId === id ? composerProbe.isBlank : false));
      const title = (summary?.title ?? summary?.displayTitle ?? "").trim();
      const archived = archivedSet.has(id);
      const pinned = pinnedSet.has(id);
      const isMainView = id === mainSessionId || (summary?.retainedBy?.mainView ?? 0) > 0;
      const record = {
        id,
        title,
        blank,
        archived,
        pinned,
        createdAtMs,
        updatedAtMs,
        cwd: summary?.cwd,
        origin: summary?.origin,
        parentId: summary?.parentId,
        workspaceId: wsInfo?.workspaceId,
        workspaceName,
        workspacePath,
        isMainView,
        status: {
          running,
          waiting,
          pendingInteraction,
          completionUnread,
          completionFailed,
          activeSubagentCount
        }
      };
      sessionsById.set(id, record);
      if (running || waiting || completionUnread || activeSubagentCount > 0 || isMainView || title) {
        sigParts.push(
          `${id}:${running ? 1 : 0}${waiting ? 1 : 0}${completionUnread ? 1 : 0}${completionFailed ? 1 : 0}:${activeSubagentCount}:${createdAtMs}:${updatedAtMs}:${title}:${workspaceName ?? ""}:${archived ? 1 : 0}:${blank ? 1 : 0}`
        );
      }
    }
    const ready = Boolean(sessionsState?.phase === "ready" || sessionsById.size > 0);
    const signature = `${ready ? "1" : "0"}|${workspaceOrder.join(",")}|${sigParts.join("|")}`;
    return Object.freeze({
      ready,
      mainSessionId,
      sessionsById,
      workspaceOrder,
      workspaceSessionCounts,
      signature
    });
  }
  function applySessionsSnapshot(raw) {
    if (sessionsState && equalBridgeSessionList(sessionsState, raw)) return;
    sessionsState = selectBridgeSessionList(raw);
    publishIfChanged();
  }
  function applyWorkspacesSnapshot(raw) {
    if (workspacesState && equalBridgeWorkspaceList(workspacesState, raw)) return;
    workspacesState = selectBridgeWorkspaceList(raw);
    publishIfChanged();
  }
  function applySessionStatuses(raw) {
    if (statusesMap && equalBridgeSessionStatuses(statusesMap, raw)) return;
    statusesMap = selectBridgeSessionStatuses(raw);
    publishIfChanged();
  }
  function publishIfChanged() {
    if (disposed) return;
    const next = buildSnapshot();
    if (next.signature === snapshot.signature) return;
    snapshot = next;
    for (const listener of [...listeners]) {
      try {
        listener();
      } catch {
      }
    }
  }
  const attachSessions = (svc) => {
    if (!svc?.list || disposed) return;
    try {
      const raw = svc.list.getSnapshot();
      if (raw) applySessionsSnapshot(raw);
      const unsub = svc.list.subscribe(() => {
        const next = svc.list?.getSnapshot();
        if (next) applySessionsSnapshot(next);
      });
      return unsub;
    } catch {
      return void 0;
    }
  };
  const attachWorkspaces = (svc) => {
    if (!svc?.list || disposed) return;
    try {
      const raw = svc.list.getSnapshot();
      if (raw) applyWorkspacesSnapshot(raw);
      const unsub = svc.list.subscribe(() => {
        const next = svc.list?.getSnapshot();
        if (next) applyWorkspacesSnapshot(next);
      });
      return unsub;
    } catch {
      return void 0;
    }
  };
  const attachStatus = (svc) => {
    if (!svc || disposed) return;
    try {
      const raw = svc.getSnapshot();
      if (raw) applySessionStatuses(raw);
      const unsub = svc.subscribe(() => {
        const next = svc.getSnapshot();
        if (next) applySessionStatuses(next);
      });
      return unsub;
    } catch {
      return void 0;
    }
  };
  const immediateSessionUnsub = attachSessions(sessionsService);
  if (immediateSessionUnsub) cleanups.push(immediateSessionUnsub);
  const immediateWsUnsub = attachWorkspaces(workspacesService);
  if (immediateWsUnsub) cleanups.push(immediateWsUnsub);
  const immediateStatusUnsub = attachStatus(statusService);
  if (immediateStatusUnsub) cleanups.push(immediateStatusUnsub);
  if (ctx?.inject) {
    try {
      if (!sessionsService) {
        cleanups.push(
          ctx.inject(["sessions"], (sub) => {
            sessionsService = safeGet(sub, "sessions");
            return attachSessions(sessionsService);
          })
        );
      }
      if (!workspacesService) {
        cleanups.push(
          ctx.inject(["workspaces"], (sub) => {
            workspacesService = safeGet(sub, "workspaces");
            return attachWorkspaces(workspacesService);
          })
        );
      }
      if (!statusService) {
        cleanups.push(
          ctx.inject(["uiSession.sessionStatus"], (sub) => {
            statusService = safeGet(sub, "uiSession.sessionStatus") ?? safeGet(sub, "uiSession")?.sessionStatus;
            return attachStatus(statusService);
          })
        );
      }
      if (!uiWorkspace) {
        cleanups.push(
          ctx.inject(["uiWorkspace"], (sub) => {
            uiWorkspace = safeGet(sub, "uiWorkspace");
          })
        );
      }
    } catch {
    }
  }
  snapshot = buildSnapshot();
  return {
    getSnapshot() {
      return snapshot;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setSessionsSnapshot(next) {
      applySessionsSnapshot(next);
    },
    setWorkspacesSnapshot(next) {
      applyWorkspacesSnapshot(next);
    },
    setSessionStatuses(next) {
      applySessionStatuses(next);
    },
    reportComposerSession(report) {
      const same = composerProbe?.sessionId === report?.sessionId && composerProbe?.running === report?.running && composerProbe?.pendingInteraction === report?.pendingInteraction && composerProbe?.workspacePath === report?.workspacePath && composerProbe?.isBlank === report?.isBlank;
      if (same) return;
      composerProbe = report;
      publishIfChanged();
    },
    openSession(sessionId) {
      if (!sessionId) return false;
      try {
        if (uiWorkspace?.openSession) {
          uiWorkspace.openSession(sessionId);
          return true;
        }
      } catch {
      }
      if (typeof document !== "undefined") {
        const escaped = typeof CSS !== "undefined" && typeof CSS.escape === "function" ? CSS.escape(`session:${sessionId}`) : `session:${sessionId.replace(/"/g, '\\"')}`;
        const row = document.querySelector(`[data-row-key="${escaped}"]`);
        if (row) {
          row.click();
          return true;
        }
      }
      return false;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      listeners.clear();
      for (const cleanup of cleanups) {
        try {
          cleanup();
        } catch {
        }
      }
      cleanups.length = 0;
    }
  };
}

// src/client/effort-slider.ts
var import_react = __toESM(require("react"), 1);
var import_react_dom = __toESM(require("react-dom"), 1);

// src/shared/i18n.ts
var EN = {
  "nav.label": "Power UI",
  "page.title": "Power UI",
  "common.resetDefaults": "Reset defaults",
  "common.syncError": "Failed to save setting to host; local preview remains active.",
  "common.retry": "Retry",
  "common.dismiss": "Dismiss",
  "base.group": "General",
  "base.enabled.title": "Enable Power UI",
  "base.enabled.desc": "Pause all border beams, sidebar monitor, layout enhancements, and reasoning effort slider without losing your settings.",
  "version.group": "Version & updates",
  "version.current.title": "Installed version v{version}",
  "version.current.desc": "DSH compatibility {engine} · Settings schema v{schema}. Updates are checked only when requested.",
  "version.check.button": "Check for updates",
  "version.check.checking": "Checking…",
  "version.check.upToDate": "Up to date (v{version}).",
  "version.check.available": "Update available: v{latest} (current v{version}).",
  "version.check.openRelease": "View GitHub release",
  "version.check.copyCli": "Copy CLI upgrade command",
  "version.check.copyTarball": "Copy .tgz URL",
  "version.check.publishedAt": "Published {date}",
  "version.check.copied": "Copied",
  "version.check.upgradeHint": "In DSH Plugins UI, uninstall then add the v{latest} tarball URL, or run CLI:",
  "version.check.error": "Unable to check GitHub Releases right now ({detail}).",
  "version.check.releasesLink": "Open Releases page",
  "effects.group": "Beams & halos",
  "effects.animationFps.title": "Animation frame rate",
  "effects.animationFps.desc": "Frame rate cap for beams, pulses, and animated status indicators.",
  "effects.animationFps.matchDisplay": "Match display",
  "effects.animationFps.fps": "{fps} FPS",
  "effects.composerWorkingBeam.title": "Working composer border beam",
  "effects.composerWorkingBeam.desc": "Rotates a glowing beam around the composer while the agent works and fades out smoothly when idle.",
  "effects.composerPalette.title": "Beam palette",
  "effects.composerPalette.desc": "Choose the color palette for the working composer border beam.",
  "effects.composerSpeed.title": "Beam speed",
  "effects.composerSpeed.desc": "Adjust the rotation speed of the working composer border beam.",
  "effects.composerThickness.title": "Beam thickness",
  "effects.composerThickness.desc": "Adjust the stroke and glow thickness of the working composer border beam.",
  "effects.composerStage.title": "Working composer preview",
  "effects.composerStage.desc": "Inline sample of the working-composer border beam at the current palette, speed and thickness.",
  "effects.preview.title": "Live preview",
  "effects.composerPreview.idleDesc": "Force-show the beam on every chat composer while idle so you can compare palettes immediately.",
  "effects.composerPreview.activeDesc": "Preview active: every chat composer is showing the beam. Close settings or click Stop preview to restore.",
  "effects.preview.start": "Start preview",
  "effects.preview.stop": "Stop preview",
  "effects.sidebarRunningBeam.title": "Sidebar running border beam",
  "effects.sidebarRunningBeam.desc": "Show a gradient beam around active conversations in the sidebar and stop animating when idle.",
  "effects.sidebarStyle.title": "Beam style",
  "effects.sidebarStyle.desc": "Choose from bottom sweep, inner pulse, or outer pulse glow.",
  "effects.sidebarStyle.sweep": "Bottom sweep",
  "effects.sidebarStyle.pulseInner": "Inner pulse",
  "effects.sidebarStyle.pulseOutside": "Outer pulse",
  "effects.sidebarPalette.title": "Sidebar beam palette",
  "effects.sidebarPalette.desc": "Follows the composer beam palette by default, or pick a standalone palette; switches to amber automatically when waiting for confirmation.",
  "effects.sidebarSpeed.title": "Sidebar beam speed",
  "effects.sidebarSpeed.desc": "Adjust the sweep and pulse speed of the sidebar running border beam.",
  "effects.sidebarStage.sample": "Preview: Active conversation",
  "effects.sidebarStage.badge": "Running",
  "effects.sidebarStage.waitingSample": "Preview: Waiting for confirmation",
  "effects.sidebarStage.waitingBadge": "Waiting",
  "effects.sidebarPreview.idleDesc": "Temporarily preview the sidebar border beam and Running group item while idle to compare palettes.",
  "effects.sidebarPreview.activeDesc": "Preview active: showing the border beam and sample item in the sidebar. Click Stop preview to restore.",
  "effects.sidebarHideNativeSpinner.title": "Hide native running indicator",
  "effects.sidebarHideNativeSpinner.desc": "Hide the native rotating indicator on running sidebar rows while keeping warning and error dots visible.",
  "palette.sync": "Follow composer",
  "palette.gemini": "Gemini",
  "palette.aurora": "Aurora",
  "palette.colorful": "Colorful",
  "palette.neon": "Neon",
  "palette.accent": "Accent",
  "sidebar.group": "Sidebar & layout",
  "sidebar.titleContext.title": "Show creation date in sidebar titles",
  "sidebar.titleContext.desc": "Show a subtle MM-DD creation date before sidebar titles, keeping saved titles unchanged.",
  "sidebar.runningGroup.title": "Sidebar running monitor group",
  "sidebar.runningGroup.desc": "Pin running chats, subagents, and approval alerts at the top of the sidebar; hides automatically when idle.",
  "sidebar.runningGroupKeepUnread.title": "Keep unread chats in top group",
  "sidebar.runningGroupKeepUnread.desc": "Keep finished unread or manually marked-unread chats in the top group until viewed.",
  "sidebar.runningGroupKeepRead.title": "Keep read chats in top group",
  "sidebar.runningGroupKeepRead.desc": "Keep viewed chats in the monitor group until dismissed individually or cleared.",
  "sidebar.projectLimit.title": "Conversations per project",
  "sidebar.projectLimit.desc": "Control how many conversations appear per project by default in the sidebar.",
  "sidebar.projectLimit.default": "Default (5)",
  "sidebar.projectLimit.count": "{count}",
  "sidebar.projectLimit.all": "Show all",
  "sidebar.taskbarBadge.title": "Taskbar unread badge",
  "sidebar.taskbarBadge.desc": "Show an unread count prefix in the window title when background chats finish; clears when focused.",
  "sidebar.keepTurnOutline.title": "Always show conversation outline",
  "sidebar.keepTurnOutline.desc": "Keep the turn navigation rail visible even in narrower chat layouts.",
  "sidebar.keepOverviewOpen.title": "Keep Overview open when switching chats",
  "sidebar.keepOverviewOpen.desc": "Preserve the right Overview panel open state across conversation switches in narrow windows.",
  "sidebar.pinOverview.title": "Pin Overview in narrow windows",
  "sidebar.pinOverview.desc": "Keep the right Overview panel docked when the window narrows; also toggleable via the header pin icon.",
  "sidebar.composerGitBar.title": "Composer worktree & branch pill",
  "sidebar.composerGitBar.desc": "Show a worktree and Git branch pill above the composer to inspect folders and switch branches.",
  "effort.group": "Reasoning effort slider",
  "effort.resetDefaults": "Reset slider defaults",
  "effort.resetAppearance": "Reset appearance",
  "effort.note": "Changes apply immediately and are saved to the host configuration.",
  "effort.section.behavior": "Behavior",
  "effort.section.appearance": "Appearance",
  "effort.section.effects": "Particle effects (stackable)",
  "effort.preview.title": "Demo preview",
  "effort.preview.caption": "Drag the demo slider to preview the current feel, colors, and particle effects. This only changes the preview.",
  "effort.preview.label": "Reasoning effort",
  "effort.preview.aria": "Reasoning effort demo preview",
  "effort.preview.levels.off": "Off",
  "effort.preview.levels.low": "Low",
  "effort.preview.levels.medium": "Medium",
  "effort.preview.levels.high": "High",
  "effort.motion.title": "Drag feel",
  "effort.motion.desc": "Choose the drag feel: stepped detents or continuous motion.",
  "effort.motion.fast": "Fast · Stepped",
  "effort.motion.smooth": "Smooth · Stepped",
  "effort.motion.quick": "Concise · Continuous",
  "effort.motion.full": "Full · Continuous",
  "effort.carryEffort.title": "Keep effort across models",
  "effort.carryEffort.desc": "Keep the chosen effort level when switching models, where supported.",
  "effort.showOff.title": "Show Off level",
  "effort.showOff.desc": "Only works for DeepSeek accounts and API models that support Off. Choosing Off disables thinking and may affect answer quality.",
  "effort.wheelTrack.title": "Scroll wheel stepping",
  "effort.wheelTrack.desc": "Use the mouse wheel or a trackpad swipe over the slider to step through effort levels (Auto mode excluded).",
  "effort.reachedTicks.title": "Reached ticks",
  "effort.reachedTicks.desc": "How ticks for reached effort levels are shown.",
  "effort.reachedTicks.highlight": "Bright",
  "effort.reachedTicks.dim": "Dim",
  "effort.reachedTicks.hidden": "Hidden",
  "effort.composerBar.title": "Model button ring",
  "effort.composerBar.desc": "Draw a colored ring around the model button that matches the slider palette.",
  "effort.startColor.title": "Start color",
  "effort.startColor.desc": "The color at the left start of the slider gradient.",
  "effort.midColor.title": "Middle color",
  "effort.midColor.desc": "The transition color in the middle of the slider gradient.",
  "effort.endColor.title": "End color",
  "effort.endColor.desc": "The color at the highest effort end.",
  "effort.particleShape.title": "Particle shape",
  "effort.particleShape.desc": "The shape of the stardust particles on the slider.",
  "effort.particleShape.dot": "Dot",
  "effort.particleShape.diamond": "Diamond",
  "effort.particleShape.spark": "Star",
  "effort.particleShape.glyph": "Custom glyph",
  "effort.particleGlyph.title": "Particle glyph",
  "effort.particleGlyph.desc": "The character used when the particle shape is set to Custom glyph.",
  "effort.effectMeteor.title": "Occasional meteor",
  "effort.effectMeteor.desc": "An occasional meteor sweeps through the starfield.",
  "effort.effectDepth.title": "Distant starfield",
  "effort.effectDepth.desc": "Add a distant layer of slower, smaller stars behind the stardust.",
  "effort.effectTwinkle.title": "Star twinkle",
  "effort.effectTwinkle.desc": "Make some stars twinkle with a soft glint.",
  "effort.effectBurst.title": "Max-level burst",
  "effort.effectBurst.desc": "A brief stardust burst appears at the knob when reaching the highest effort.",
  "effort.slot.label": "Reasoning effort",
  "effort.aria.auto": "Auto reasoning effort; slider only adjusts visual decoration",
  "effort.aria.manual": "Reasoning effort",
  "effort.title.auto": "{name} · Dragging only changes decoration; click above to select a level",
  "effort.title.manual": "Reasoning effort: {name}",
  "effort.err.timeout": "Effort switch timed out; host did not respond (reverted)",
  "effort.err.notReady": "Model directory is not ready; effort not saved",
  "effort.err.unavailable": "Model directory unavailable; effort not saved",
  "monitor.title.running": "Running",
  "monitor.title.unread": "Unread",
  "monitor.title.read": "Recent",
  "monitor.title.mixed": "Unread / Running",
  "monitor.aria": "Running conversations monitor",
  "monitor.resizeAria": "Resize monitor group height",
  "monitor.resizeTip": "Drag to resize height; double-click to reset",
  "monitor.resizeValue": "Current height {height}px",
  "monitor.preview": "Preview",
  "monitor.waiting": "Waiting",
  "monitor.subtasks": "{count} subagents",
  "monitor.clearRead": "Clear read",
  "monitor.dismiss": "Dismiss",
  "monitor.status.running": "Running",
  "monitor.status.waiting": "Waiting for confirmation",
  "monitor.status.unread": "Unread",
  "monitor.status.read": "Recently read",
  "monitor.time.justNow": "just now",
  "monitor.time.minutesAgo": "{count} min ago",
  "monitor.time.hoursAgo": "{count} h ago",
  "monitor.time.daysAgo": "{count} d ago",
  "limit.showMore": "Show {count} more",
  "limit.collapse": "Collapse",
  "overview.pin": "Pin Overview panel",
  "overview.unpin": "Unpin Overview panel",
  "git.worktree": "Worktree",
  "git.openFolder": "Open folder",
  "git.openFolderFailed": "Failed to open folder",
  "git.switchBranch": "Switch branch",
  "git.branchesLoading": "Loading branches…",
  "git.searchBranches": "Search branches",
  "git.noBranches": "No matching branches",
  "git.occupiedIn": "Checked out in {path}",
  "git.operationActive": "Cannot switch branches during {op}",
  "git.switching": "Switching…",
  "git.conflict": "Uncommitted changes conflict with target branch",
  "git.switchFailed": "Failed to switch branch",
  "git.missing": "Deleted",
  "git.dirty": "Uncommitted changes",
  "git.ahead": "{count} ahead",
  "git.behind": "{count} behind",
  "git.branchCount": "{count} / {total} branches",
  "git.refreshBranches": "Refresh branches",
  "git.dirtySummary": "Uncommitted changes · click refresh"
};
var ZH_CN = {
  "nav.label": "Power UI",
  "page.title": "Power UI",
  "common.resetDefaults": "恢复默认",
  "common.syncError": "无法保存设置到宿主，当前变更仅在本地临时生效。",
  "common.retry": "重试",
  "common.dismiss": "关闭",
  "base.group": "基础控制",
  "base.enabled.title": "启用 Power UI",
  "base.enabled.desc": "关闭后立即清除所有流光、监控分组、布局增强与推理等级滑条，同时保留当前配置。",
  "version.group": "版本与升级",
  "version.current.title": "当前安装版本 v{version}",
  "version.current.desc": "兼容 DSH {engine} · 配置结构 v{schema}。仅在手动点击时向 GitHub 检查新版本。",
  "version.check.button": "检查更新",
  "version.check.checking": "检查中…",
  "version.check.upToDate": "已是最新版本（v{version}）。",
  "version.check.available": "发现新版本 v{latest}（当前 v{version}）。",
  "version.check.openRelease": "查看 GitHub 发布页",
  "version.check.copyCli": "复制 CLI 升级命令",
  "version.check.copyTarball": "复制 .tgz 链接",
  "version.check.publishedAt": "发布于 {date}",
  "version.check.copied": "已复制",
  "version.check.upgradeHint": "在 DSH「插件」页卸载后粘贴 v{latest} 产物链接重装，或运行 CLI：",
  "version.check.error": "暂时无法连接 GitHub 发布页（{detail}）。",
  "version.check.releasesLink": "打开发布页",
  "effects.group": "流光与动效",
  "effects.animationFps.title": "动画帧率",
  "effects.animationFps.desc": "控制流光、脉冲与动态状态指示器的刷新帧率上限。",
  "effects.animationFps.matchDisplay": "跟随屏幕",
  "effects.animationFps.fps": "{fps} FPS",
  "effects.composerWorkingBeam.title": "工作时输入框流光",
  "effects.composerWorkingBeam.desc": "Agent 工作时沿输入框边框旋转流光，空闲时自动平滑淡出。",
  "effects.composerPalette.title": "流光配色",
  "effects.composerPalette.desc": "选择 Agent 工作时输入框流光光环的色板。",
  "effects.composerSpeed.title": "流光速度",
  "effects.composerSpeed.desc": "调节工作时输入框流光的旋转速度。",
  "effects.composerThickness.title": "流光粗细",
  "effects.composerThickness.desc": "调节工作时输入框流光的边框与光晕粗细。",
  "effects.composerStage.title": "工作时输入框流光预览",
  "effects.composerStage.desc": "内联预览当前配色、速度与粗细下的输入框流光。",
  "effects.preview.title": "实时预览",
  "effects.composerPreview.idleDesc": "空闲时强制在所有对话输入框点亮流光，方便随时对比色板与粗细效果。",
  "effects.composerPreview.activeDesc": "预览中：当前所有对话输入框均已点亮流光，关闭设置或点击「停止预览」恢复。",
  "effects.preview.start": "试用预览",
  "effects.preview.stop": "停止预览",
  "effects.sidebarRunningBeam.title": "侧栏运行中会话流光",
  "effects.sidebarRunningBeam.desc": "围绕侧栏运行中会话显示渐变流光边框，空闲后自动淡出停帧。",
  "effects.sidebarStyle.title": "流光样式",
  "effects.sidebarStyle.desc": "选择底部扫光、内发光脉冲或外光晕脉冲动效。",
  "effects.sidebarStyle.sweep": "底部扫光",
  "effects.sidebarStyle.pulseInner": "内发光脉冲",
  "effects.sidebarStyle.pulseOutside": "外光晕脉冲",
  "effects.sidebarPalette.title": "侧栏流光配色",
  "effects.sidebarPalette.desc": "默认跟随输入框流光配色，也可独立选择色板；等待确认时自动切换为琥珀色提示。",
  "effects.sidebarSpeed.title": "侧栏流光速度",
  "effects.sidebarSpeed.desc": "调节侧栏运行中会话流光的流动与呼吸速度。",
  "effects.sidebarStage.sample": "预览：进行中的会话",
  "effects.sidebarStage.badge": "进行中",
  "effects.sidebarStage.waitingSample": "预览：待确认的会话",
  "effects.sidebarStage.waitingBadge": "待确认",
  "effects.sidebarPreview.idleDesc": "空闲时也可在真实侧栏预览流光边框与监控分组效果，方便挑色板。",
  "effects.sidebarPreview.activeDesc": "预览中：左侧栏已展示示例运行项与流光边框，点击「停止预览」恢复。",
  "effects.sidebarHideNativeSpinner.title": "隐藏原生运行指示器",
  "effects.sidebarHideNativeSpinner.desc": "开启侧栏流光时隐藏运行中会话行首原生加载环，同时保留警告与错误状态点。",
  "palette.sync": "跟随输入框",
  "palette.gemini": "Gemini",
  "palette.aurora": "极光",
  "palette.colorful": "炫彩",
  "palette.neon": "霓虹",
  "palette.accent": "主题色",
  "sidebar.group": "侧栏与布局",
  "sidebar.titleContext.title": "侧栏标题显示创建日期",
  "sidebar.titleContext.desc": "在侧栏会话标题前显示轻量 MM-DD 创建日期，不改写原始标题。",
  "sidebar.runningGroup.title": "侧栏进行中会话监控分组",
  "sidebar.runningGroup.desc": "在侧栏顶部置顶展示运行中会话、子任务与等待确认提醒，空闲自动隐藏。",
  "sidebar.runningGroupKeepUnread.title": "在顶部分组保留未读会话",
  "sidebar.runningGroupKeepUnread.desc": "后台完成尚未查看的会话会留在顶部分组，查看已读后自动移出。",
  "sidebar.runningGroupKeepRead.title": "在顶部分组保留已查看会话",
  "sidebar.runningGroupKeepRead.desc": "已查看的会话会暂留在监控分组，可逐条移除或一次清空。",
  "sidebar.projectLimit.title": "项目默认显示会话数",
  "sidebar.projectLimit.desc": "控制侧栏每个项目默认展示的会话数量，超出部分收起或自动展开。",
  "sidebar.projectLimit.default": "默认 (5)",
  "sidebar.projectLimit.count": "{count} 条",
  "sidebar.projectLimit.all": "全部展开",
  "sidebar.taskbarBadge.title": "任务栏未读提醒",
  "sidebar.taskbarBadge.desc": "后台对话完成时在窗口与任务栏标题前显示 (N) 未读数字，切回查看后自动消除。",
  "sidebar.keepTurnOutline.title": "始终显示会话目录",
  "sidebar.keepTurnOutline.desc": "在窄容器宽度下依然保持多轮对话的轮次跳转目录可见。",
  "sidebar.keepOverviewOpen.title": "切换会话时保持概览",
  "sidebar.keepOverviewOpen.desc": "在窄窗口切换不同会话时保留右侧概览面板的展开状态。",
  "sidebar.pinOverview.title": "窄窗口固定概览面板",
  "sidebar.pinOverview.desc": "开启后窗口缩窄时保持右侧概览侧停不自动隐藏，也可点标题栏图钉快捷切换。",
  "sidebar.composerGitBar.title": "输入框工作树与分支提示",
  "sidebar.composerGitBar.desc": "在对话输入框上方显示工作树与 Git 分支胶囊，点击可打开目录或切换分支。",
  "effort.group": "推理等级滑条",
  "effort.resetDefaults": "恢复滑条默认值",
  "effort.resetAppearance": "恢复默认外观",
  "effort.note": "修改后立即生效并自动保存到宿主配置文件。",
  "effort.section.behavior": "功能",
  "effort.section.appearance": "外观",
  "effort.section.effects": "粒子效果（可叠加）",
  "effort.preview.title": "演示预览",
  "effort.preview.caption": "拖动下方滑条，预览当前手感、配色与粒子效果；仅用于演示，不会改动模型设置。",
  "effort.preview.label": "推理等级",
  "effort.preview.aria": "推理等级演示预览",
  "effort.preview.levels.off": "Off",
  "effort.preview.levels.low": "低",
  "effort.preview.levels.medium": "中",
  "effort.preview.levels.high": "高",
  "effort.motion.title": "手感",
  "effort.motion.desc": "选择拖动滑条时的吸附与连续手感。",
  "effort.motion.fast": "快速 · 档位",
  "effort.motion.smooth": "平滑 · 档位",
  "effort.motion.quick": "简洁 · 连续",
  "effort.motion.full": "完整 · 连续",
  "effort.carryEffort.title": "切换模型时沿用档位",
  "effort.carryEffort.desc": "切换模型时，在受支持的模型上沿用当前档位。",
  "effort.showOff.title": "显示 Off 档位",
  "effort.showOff.desc": "仅在支持 Off 的 DeepSeek 账号和 API 模型上生效。选择 Off 会关闭思考，可能影响回答质量。",
  "effort.wheelTrack.title": "滚轮换档",
  "effort.wheelTrack.desc": "在滑条上滚动滚轮或触控板轻扫可逐档调整（Auto 模式除外）。",
  "effort.reachedTicks.title": "刻度点",
  "effort.reachedTicks.desc": "已到达档位的刻度点显示方式。",
  "effort.reachedTicks.highlight": "亮白显示",
  "effort.reachedTicks.dim": "与未到达同色",
  "effort.reachedTicks.hidden": "隐藏",
  "effort.composerBar.title": "在模型按钮外描一圈彩边",
  "effort.composerBar.desc": "在模型按钮外描一圈与滑条配色一致的彩边。",
  "effort.startColor.title": "起始色",
  "effort.startColor.desc": "滑条渐变左端的起始颜色。",
  "effort.midColor.title": "中段色",
  "effort.midColor.desc": "滑条渐变中段的过渡颜色。",
  "effort.endColor.title": "最高档颜色",
  "effort.endColor.desc": "最高档位一端的颜色。",
  "effort.particleShape.title": "粒子形状",
  "effort.particleShape.desc": "滑条上星尘粒子的形状。",
  "effort.particleShape.dot": "圆点",
  "effort.particleShape.diamond": "菱形",
  "effort.particleShape.spark": "四角星",
  "effort.particleShape.glyph": "自定义符号",
  "effort.particleGlyph.title": "粒子符号",
  "effort.particleGlyph.desc": "粒子形状选为“自定义符号”时使用的字符。",
  "effort.effectMeteor.title": "偶发流星",
  "effort.effectMeteor.desc": "开启后，星空中偶尔会有一颗流星划过。",
  "effort.effectDepth.title": "远景小星",
  "effort.effectDepth.desc": "在近处星尘后面再加一层更远、更慢的小星。",
  "effort.effectTwinkle.title": "星光微闪",
  "effort.effectTwinkle.desc": "让部分星点周期性闪烁并放出星芒。",
  "effort.effectBurst.title": "最高档星尘",
  "effort.effectBurst.desc": "滑到最高档时，在旋钮处短暂迸发一圈星尘。",
  "effort.slot.label": "推理等级",
  "effort.aria.auto": "自动推理等级，滑条仅控制装饰效果",
  "effort.aria.manual": "推理等级",
  "effort.title.auto": "{name} · 拖动仅改变装饰效果，点击上方可选择档位",
  "effort.title.manual": "推理等级：{name}",
  "effort.err.timeout": "档位切换超时，宿主未回报结果（已回滚显示）",
  "effort.err.notReady": "模型目录尚未就绪，无法写入档位",
  "effort.err.unavailable": "模型目录不可用，档位未写入",
  "monitor.title.running": "进行中",
  "monitor.title.unread": "未读",
  "monitor.title.read": "已读",
  "monitor.title.mixed": "未读 / 进行中",
  "monitor.aria": "进行中会话监控",
  "monitor.resizeAria": "调整监控分组高度",
  "monitor.resizeTip": "拖拽调整高度，双击恢复默认",
  "monitor.resizeValue": "当前高度 {height}px",
  "monitor.preview": "预览",
  "monitor.waiting": "待确认",
  "monitor.subtasks": "{count} 子任务",
  "monitor.clearRead": "清空已读",
  "monitor.dismiss": "移除",
  "monitor.status.running": "进行中",
  "monitor.status.waiting": "等待确认",
  "monitor.status.unread": "未读",
  "monitor.status.read": "最近已读",
  "monitor.time.justNow": "刚刚",
  "monitor.time.minutesAgo": "{count} 分钟前",
  "monitor.time.hoursAgo": "{count} 小时前",
  "monitor.time.daysAgo": "{count} 天前",
  "limit.showMore": "显示另外 {count} 条",
  "limit.collapse": "收起",
  "overview.pin": "固定右侧概览",
  "overview.unpin": "取消固定右侧概览",
  "git.worktree": "工作树",
  "git.openFolder": "打开目录",
  "git.openFolderFailed": "打开目录失败",
  "git.switchBranch": "切换分支",
  "git.branchesLoading": "正在读取分支…",
  "git.searchBranches": "搜索分支",
  "git.noBranches": "没有匹配的分支",
  "git.occupiedIn": "已被占用：{path}",
  "git.operationActive": "正在执行 {op} 操作，暂不可切换分支",
  "git.switching": "切换中…",
  "git.conflict": "本地未提交更改与目标分支冲突，无法切换分支",
  "git.switchFailed": "切换分支失败",
  "git.missing": "已删除",
  "git.dirty": "有未提交更改",
  "git.ahead": "领先 {count}",
  "git.behind": "落后 {count}",
  "git.branchCount": "显示 {count} / {total} 个分支",
  "git.refreshBranches": "刷新分支",
  "git.dirtySummary": "有未提交更改 · 点击刷新"
};
var DICTS = {
  en: EN,
  "zh-CN": ZH_CN
};
function resolveLanguage(dshOrDocLocale) {
  const candidate = String(dshOrDocLocale ?? "").trim().toLowerCase();
  return candidate.startsWith("zh") ? "zh-CN" : "en";
}
function createTranslator(lang) {
  const dict = DICTS[lang] ?? EN;
  return (key, params) => {
    const template = dict[key] ?? EN[key] ?? key;
    if (!params) return template;
    return template.replace(
      /\{(\w+)\}/g,
      (match, name) => Object.hasOwn(params, name) ? String(params[name]) : match
    );
  };
}

// src/shared/version.ts
var PLUGIN_ID = "dsh-power-ui";
var PLUGIN_VERSION = "0.2.0";
var DSH_ENGINE_RANGE = "^0.3.0-rc.2";
var GITHUB_RELEASES_URL = "https://github.com/SuGod/dsh-power-ui/releases";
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
function parseSettingsJson(raw) {
  try {
    return migratePersistedSettings(JSON.parse(raw)).settings;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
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

// src/client/dom-observer-hub.ts
var hubs = /* @__PURE__ */ new WeakMap();
var OBSERVED_ATTRIBUTE_FILTER = [
  "data-row-key",
  "data-state",
  "aria-expanded",
  "data-session-panel",
  "class",
  "data-ds-dark-theme"
];
function getMutationObserverCtor(doc) {
  return doc.defaultView?.MutationObserver ?? (typeof MutationObserver === "function" ? MutationObserver : void 0);
}
function subscribeDomObserver(doc, listener) {
  if (!doc?.body) return () => {
  };
  const Ctor = getMutationObserverCtor(doc);
  if (!Ctor) return () => {
  };
  let hub = hubs.get(doc);
  if (!hub) {
    const created = {
      observer: new Ctor((records) => {
        for (const current of [...created.listeners]) {
          if (!created.listeners.has(current)) continue;
          try {
            current(records);
          } catch {
          }
        }
      }),
      listeners: /* @__PURE__ */ new Set()
    };
    created.observer.observe(doc.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [...OBSERVED_ATTRIBUTE_FILTER]
    });
    hubs.set(doc, created);
    hub = created;
  }
  hub.listeners.add(listener);
  let subscribed = true;
  return () => {
    if (!subscribed) return;
    subscribed = false;
    hub?.listeners.delete(listener);
    if (hub && hub.listeners.size === 0) {
      hub.observer.disconnect();
      hubs.delete(doc);
    }
  };
}

// src/client/effort-slider.ts
var SLOT_NAME = "conversation.input.right";
var ENTRY_ID = "codex-effort-slider";
var ENTRY_ORDER = 40;
var ROW_PADDING_BLOCK = "10px";
var EFFORT_ROW_LABELS = ["推理等级", "Effort", "強度", "推論の強さ", "Esfuerzo", "Effort de raisonnement", "Aufwand", "Усилие", "Интенсивность рассуждений", "Esforço"];
var COMMIT_THROTTLE_MS = 120;
var COMMIT_DEADLINE_MS = 1e4;
var RETRY_DELAYS = [60, 240, 540, 960, 1500, 3e3, 3e3];
var STYLE_NAME = "effort-slider";
var effortExports = {};
var TRACK_HEIGHT = 28;
var KNOB_SIZE = TRACK_HEIGHT;
var KNOB_RADIUS = KNOB_SIZE / 2;
var BASE_SPEEDUP = 4;
var STARFIELD_DURATION_MEAN = 1.5;
var STARFIELD_DURATION_SPREAD = 0.08;
var STARFIELD_MIN = 0.5;
var GOLDEN_RATIO = 0.6180339887498949;
var MAX_SPEED_FACTOR = 2;
var PARTICLE_UPDATE_MS = 1e3 / 30;
var MIN_HEIGHT_SLOTS = 3;
var ENERGY_START = 1 / 3;
var ENERGY_END = 2 / 3;
var COLOR_BLUE = [77, 147, 248];
var COLOR_VIOLET = [147, 51, 234];
var COLOR_DEEP = [76, 29, 149];
var COLOR_TEXT_VIOLET = [139, 92, 246];
var FILL_RADIUS = "border-radius:" + KNOB_RADIUS + "px 0 0 " + KNOB_RADIUS + "px";
var CSS2 = [
  /* 注入进官方那一行的容器：折行到第二行并铺满整行 */
  ".dsh-pui-ces-slider-root{--dsh-pui-ces-accent:var(--dsw-alias-state-business-primary,var(--dsw-static-blue-450,#4d93f8));box-sizing:border-box;flex-basis:100%;width:100%;min-width:0}",
  ".dsh-pui-ces-track{position:relative;box-sizing:border-box;height:" + TRACK_HEIGHT + "px;margin-top:2px;border-radius:999px;background:var(--dsw-alias-border-l1,rgba(15,17,21,.08));cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}",
  ".dsh-pui-ces-track:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsh-pui-ces-accent));outline-offset:2px}",
  ".dsh-pui-ces-visuals{position:absolute;inset:0;height:100%;clip-path:inset(0 calc(100% - var(--dsh-pui-ces-fill-edge)) 0 0);pointer-events:none}",
  ".dsh-pui-ces-fill{position:absolute;inset:0;" + FILL_RADIUS + ";background-size:var(--dsh-pui-ces-fill-edge) 100%;background-repeat:no-repeat}",
  ".dsh-pui-ces-tick{position:absolute;top:50%;width:3px;height:3px;margin:-1.5px 0 0 -1.5px;border-radius:50%;background:rgba(128,128,128,.30);background:color-mix(in srgb,var(--dsw-alias-label-primary,#0f1115) 26%,transparent);pointer-events:none}",
  ".dsh-pui-ces-tick[data-on='1']{background:rgba(255,255,255,.5)}",
  /* 旋钮直径 = 轨道高度（"与滑条同宽"）：圆完整地填满管口，不会出现被裁出的平边。 */
  ".dsh-pui-ces-knob-motion{position:absolute;height:100%;inset:0 " + KNOB_RADIUS + "px;pointer-events:none}",
  ".dsh-pui-ces-knob{position:absolute;top:50%;left:0;width:" + KNOB_SIZE + "px;height:" + KNOB_SIZE + "px;margin:" + -KNOB_RADIUS + "px 0 0 " + -KNOB_RADIUS + "px;border-radius:50%;background:#fff;box-shadow:0 1px 5px rgba(0,0,0,.34),0 0 0 .5px rgba(0,0,0,.06);pointer-events:none}",
  ".dsh-pui-ces-error{margin-top:6px;font-size:11px;line-height:16px;color:var(--dsw-alias-state-error-primary,#e5484d)}",
  /* ── 最高档能量层（纯视觉：紫色星云 + 星尘粒子 + 扫光）─────────────────
     强度由 `--dsh-pui-ces-energy`(0..1) 一个变量驱动：外层只做 opacity/box-shadow，
     所以"渐入"是浏览器合成的颜色插值，不需要 JS 逐帧改样式。
     关掉时把粒子动画 `animation-play-state: paused`，不让 22 个隐形元素白烧 GPU。 */
  ".dsh-pui-ces-slider-root[data-energy='1'] .dsh-pui-ces-track{box-shadow:0 0 calc(var(--dsh-pui-ces-energy,0) * 16px) rgba(var(--dsh-pui-ces-glow,168,85,247),.5)}",
  ".dsh-pui-ces-slider-root[data-energy='0'] .dsh-pui-ces-star,.dsh-pui-ces-slider-root[data-energy='0'] .dsh-pui-ces-energy__sweep{animation-play-state:paused}",
  /* 能量、填充和星星共用裁切边界。粒子的动画行程保持固定，拖动过程中不重新计算星点位置。 */
  ".dsh-pui-ces-energy{position:absolute;inset:0;" + FILL_RADIUS + ";overflow:hidden;opacity:var(--dsh-pui-ces-energy,0);transition:opacity .2s ease;background-image:linear-gradient(90deg,#3b1178 0%,#6d28d9 30%,#9333ea 62%,#c084fc 100%);background-size:var(--dsh-pui-ces-fill-edge) 100%;background-repeat:no-repeat}",
  ".dsh-pui-ces-stars{position:absolute;inset:0;" + FILL_RADIUS + ";overflow:hidden;transition:opacity .2s ease}",
  /* 星空（**所有出现粒子的档位都用这一套**）：外层是**整轨宽度**的轨道
           （它自己在做 -100% 的连续横穿），内层圆点的亮度/大小由 --dsh-pui-ces-b 决定（越亮越大）。
           残影只在两端淡出，而那两端在可视区外，所以看起来粒子"从不消失"。
  
           ⚠️ 时长与相位**直接内联**写在元素上（见组件的 animationDuration / animationDelay），
           不走 CSS 变量：实测把 `animation-delay:var(--dsh-pui-ces-delay)` 写在样式表里时，
           真宿主里负相位不生效 —— 结果是"一打开所有星星挤在起点，十几秒后才靠速度差散开"。
           `--dsh-pui-ces-b`（亮度/大小）只是不参与动画计时的普通变量，留着没问题。 */
  ".dsh-pui-ces-star{position:absolute;left:0;right:0;height:3px;margin-top:-1.5px;pointer-events:none;animation-name:dsh-pui-ces-star-sweep;animation-timing-function:linear;animation-iteration-count:infinite}",
  ".dsh-pui-ces-star__dot{position:absolute;left:100%;top:0;width:3px;height:3px;margin-left:-1.5px;border-radius:50%;background:#fff;box-shadow:0 0 4px rgba(255,255,255,.85);opacity:var(--dsh-pui-ces-b,1);transform:scale(var(--dsh-pui-ces-b,1))}",
  ".dsh-pui-ces-star__dot{transition:opacity .14s linear}",
  ".dsh-pui-ces-effects{position:absolute;inset:0;pointer-events:none}.dsh-pui-ces-far-star{position:absolute;left:0;right:0;height:2px;animation:dsh-pui-ces-star-sweep linear infinite}.dsh-pui-ces-far-star::after{content:'';position:absolute;left:100%;width:2px;height:2px;border-radius:50%;background:#ded9ff;box-shadow:0 0 2px #dad2ff}",
  ".dsh-pui-ces-far-field{position:absolute;inset:0;opacity:calc(.12 + .4 * var(--dsh-pui-ces-energy,0))}.dsh-pui-ces-meteor{position:absolute;left:0;right:0;height:3px;opacity:0}.dsh-pui-ces-meteor::after{content:'';position:absolute;left:100%;width:clamp(14px,10%,32px);height:3px;border-radius:100% 55% 55% 100%;background:linear-gradient(90deg,#fff9ec 5%,#f5caffaa 28%,transparent)}",
  ".dsh-pui-ces-burst-plane{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none}.dsh-pui-ces-burst{position:absolute;left:var(--dsh-pui-ces-live-knob);margin-left:-" + KNOB_RADIUS + "px;top:50%}",
  ".dsh-pui-ces-burst i{position:absolute;width:6px;height:6px;margin:-3px;background:radial-gradient(circle,#fffef4 20%,#ffdf99 55%,#ffb961 100%);clip-path:polygon(50% 0,61% 37%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 37%);opacity:0}.dsh-pui-ces-burst i:nth-child(3){width:8px;height:8px;margin:-4px}",
  ".dsh-pui-ces-meteor::before{content:'';position:absolute;left:100%;width:4px;height:4px;margin:-.5px 0 0 -1px;border-radius:50%;background:#fff8e9;box-shadow:0 0 4px #ffefda}",
  ".dsh-pui-ces-slider-root[data-twinkle='1'] .dsh-pui-ces-glint>.dsh-pui-ces-star__dot{animation:dsh-pui-ces-glint var(--dsh-pui-ces-glint-period,2.5s) ease-in-out var(--dsh-pui-ces-glint-delay,0s) infinite}@keyframes dsh-pui-ces-glint{0%,68%,100%{scale:1;filter:brightness(.9)}84%{scale:1.45;filter:brightness(1.35) drop-shadow(0 0 2px #fff)}}",
  ".dsh-pui-ces-slider-root[data-energy='0'] .dsh-pui-ces-far-star,.dsh-pui-ces-slider-root[data-energy='0'] .dsh-pui-ces-glint>.dsh-pui-ces-star__dot{animation-play-state:paused}.dsh-pui-ces-slider-root[data-energy='0'] .dsh-pui-ces-effects{visibility:hidden}",
  ".dsh-pui-ces-slider-root[data-twinkle='1'] .dsh-pui-ces-glint>.dsh-pui-ces-star__dot::after{content:'';position:absolute;left:50%;top:50%;width:7px;height:7px;transform:translate(-50%,-50%);background:#fff8ff;clip-path:polygon(50% 0,57% 42%,100% 50%,57% 58%,50% 100%,43% 58%,0 50%,43% 42%);animation:dsh-pui-ces-glint-rays var(--dsh-pui-ces-glint-period) ease-in-out var(--dsh-pui-ces-glint-delay) infinite}@keyframes dsh-pui-ces-glint-rays{0%,68%,100%{opacity:0}84%{opacity:.7}}.dsh-pui-ces-slider-root[data-energy='0'] .dsh-pui-ces-glint>.dsh-pui-ces-star__dot::after{animation-play-state:paused}",
  "@keyframes dsh-pui-ces-star-sweep{0%{transform:translate3d(0,0,0);opacity:0}6%{opacity:1}94%{opacity:1}100%{transform:translate3d(-100%,0,0);opacity:0}}",
  ".dsh-pui-ces-energy__sweep{position:absolute;inset:0;background:linear-gradient(100deg,transparent 18%,rgba(255,255,255,.30) 50%,transparent 82%);transform:translateX(100%);animation:dsh-pui-ces-sweep 2.4s linear infinite}",
  // 模型按钮原生 overflow:hidden。用零高度的多行占位按字体取最宽档，不读布局、不写文字节点。
  "button > [data-dsh-pui-ces-seat-levels]{flex-shrink:0;max-width:10em;text-align:right}",
  "[data-dsh-pui-ces-seat-levels]::before{content:attr(data-dsh-pui-ces-seat-levels);content:attr(data-dsh-pui-ces-seat-levels) / '';display:block;height:0;overflow:hidden;white-space:pre;visibility:hidden;pointer-events:none}",
  "[data-dsh-pui-ces-preview]{position:relative;-webkit-text-fill-color:transparent}",
  "[data-dsh-pui-ces-preview]::after{content:attr(data-dsh-pui-ces-preview);content:attr(data-dsh-pui-ces-preview) / '';position:absolute;inset-block-start:0;inset-inline-end:0;white-space:nowrap;pointer-events:none;-webkit-text-fill-color:currentColor}",
  "@keyframes dsh-pui-ces-sweep{0%{transform:translateX(100%)}100%{transform:translateX(-100%)}}",
  "body[data-ds-dark-theme] .dsh-pui-ces-star__dot{background:#f5f3ff;box-shadow:0 0 5px rgba(216,180,254,.95)}",
  ".dsh-pui-ces-slider-root[data-shape='diamond'] .dsh-pui-ces-star__dot{border-radius:0;transform:scale(var(--dsh-pui-ces-b,1)) rotate(45deg)}",
  ".dsh-pui-ces-slider-root[data-shape='spark'] .dsh-pui-ces-star__dot{width:6px;height:6px;margin:-1.5px 0 0 -3px;border-radius:0;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)}",
  ".dsh-pui-ces-slider-root[data-shape='glyph'] .dsh-pui-ces-star__dot{width:auto;height:auto;margin:0;top:50%;background:none;box-shadow:none;color:white;font:8px/1 system-ui;white-space:pre;transform:translate(-50%,-50%) scale(var(--dsh-pui-ces-b,1))}",
  ".dsh-pui-ces-slider-root[data-shape='glyph'] .dsh-pui-ces-star__dot::before{content:attr(data-symbol)}",
  /* 系统要求「减少动态效果」时**放缓**而不是冻住：收起扫光。
     注意：星星的时长**不再**按这个放缓 ✗ —— 1.1.6 起时长固定 2s、速度由 `playbackRate` 缩放，
     所以「简洁动画」只改变回弹手感，**不改变粒子速度** ✓。 */
  "@media (prefers-reduced-motion: reduce){.dsh-pui-ces-energy{transition:none}.dsh-pui-ces-energy__sweep{display:none}}",
  /* 「已到达档位的刻度点」：dim = 与未到达同色；hidden = 隐藏 */
  ".dsh-pui-ces-slider-root[data-reached-ticks='dim'] .dsh-pui-ces-tick[data-on='1']{background:rgba(128,128,128,.30);background:color-mix(in srgb,var(--dsw-alias-label-primary,#0f1115) 26%,transparent)}",
  ".dsh-pui-ces-slider-root[data-reached-ticks='hidden'] .dsh-pui-ces-tick[data-on='1']{display:none}"
].join("\n");
function installStyles() {
  try {
    if (typeof document === "undefined" || !document.head) return null;
    var legacy = document.querySelectorAll('style[data-plugin-css="' + PLUGIN_ID + '"]');
    for (var l = 0; l < legacy.length; l++) legacy[l].remove();
    var sheets = document.querySelectorAll('style[data-dsh-pui-style="' + STYLE_NAME + '"]');
    var style = sheets[0] || document.createElement("style");
    if (!sheets.length) style.setAttribute("data-dsh-pui-style", STYLE_NAME);
    if (style.textContent !== CSS2) style.textContent = CSS2;
    if (style.getAttribute("data-dsh-pui-ces-version") !== PLUGIN_VERSION) style.setAttribute("data-dsh-pui-ces-version", PLUGIN_VERSION);
    if (!sheets.length) document.head.appendChild(style);
    for (var i = 1; i < sheets.length; i++) sheets[i].remove();
    return style;
  } catch (error) {
    return null;
  }
}
function uninstallStyles() {
  try {
    if (typeof document === "undefined") return;
    var sheets = document.querySelectorAll('style[data-dsh-pui-style="' + STYLE_NAME + '"], style[data-plugin-css="' + PLUGIN_ID + '"]');
    for (var i = 0; i < sheets.length; i++) sheets[i].remove();
  } catch (error) {
  }
}
var __cesInstanceSeq = 0;
var __cesOwnerToken = {};
var __cesDecided = false;
var __cesIsOwner = false;
var __levelsCacheHit = false;
var SETTINGS_EVENT = "dsh-power-ui:settings";
var SETTINGS_VERSION = 3;
var SETTINGS_SCHEMA = [
  {
    key: "motion",
    kind: "radio",
    label: "手感",
    default: "full",
    options: [
      { value: "fast", label: "快速", category: "档位" },
      { value: "smooth", label: "平滑", category: "档位" },
      { value: "quick", label: "简洁", category: "连续" },
      { value: "full", label: "完整", category: "连续" }
    ]
  },
  {
    key: "carryEffort",
    kind: "switch",
    label: "切换模型时沿用档位",
    default: true
  },
  {
    key: "showOff",
    kind: "switch",
    label: "显示 Off 档位",
    hint: "仅在支持 Off 的 DeepSeek 账号和 API 模型上生效。选择 Off 会关闭思考，可能影响回答质量。",
    default: false
  },
  { key: "wheelTrack", kind: "switch", more: true, label: "滚轮换档", default: false },
  {
    key: "reachedTicks",
    appearance: true,
    kind: "radio",
    group: "已到达档位的刻度点",
    label: "刻度点",
    default: "hidden",
    options: [
      { value: "highlight", label: "亮白显示" },
      { value: "dim", label: "与未到达同色" },
      { value: "hidden", label: "隐藏" }
    ]
  },
  {
    key: "composerBar",
    appearance: true,
    kind: "switch",
    group: "模型按钮彩环",
    label: "在模型按钮外描一圈彩边",
    default: true
  },
  { key: "startColor", appearance: true, kind: "color", label: "起始色", default: "#4d93f8" },
  { key: "midColor", appearance: true, kind: "color", label: "中段色", default: "#9333ea" },
  { key: "endColor", appearance: true, kind: "color", label: "最高档颜色", default: "#4c1d95" },
  { key: "particleShape", appearance: true, kind: "radio", label: "粒子形状", group: "粒子形状", default: "dot", options: [
    { value: "dot", label: "圆点" },
    { value: "diamond", label: "菱形" },
    { value: "spark", label: "四角星" },
    { value: "glyph", label: "自定义符号" }
  ] },
  { key: "particleGlyph", appearance: true, kind: "glyph", label: "粒子符号", default: "✦" },
  { key: "effectMeteor", appearance: true, effect: true, kind: "switch", label: "偶发流星", default: false },
  { key: "effectDepth", appearance: true, effect: true, kind: "switch", label: "远景小星", default: false },
  { key: "effectTwinkle", appearance: true, effect: true, kind: "switch", label: "星光微闪", default: false },
  { key: "effectBurst", appearance: true, effect: true, kind: "switch", label: "最高档星尘", default: false }
];
function schemaDefaults() {
  var schema = typeof SETTINGS_SCHEMA === "undefined" ? [] : SETTINGS_SCHEMA;
  var out = { customPalette: false };
  for (var i = 0; i < schema.length; i += 1) {
    var item = schema[i];
    if (item.default !== void 0) {
      out[item.key] = item.default;
      continue;
    }
    if (item.kind === "radio") out[item.key] = item.options[0].value;
    else if (item.kind === "switch") out[item.key] = true;
    else if (item.kind === "range") out[item.key] = item.scale || 1;
    else out[item.key] = null;
  }
  return out;
}
function normalizeSettings2(raw) {
  var schema = typeof SETTINGS_SCHEMA === "undefined" ? [] : SETTINGS_SCHEMA;
  var out = schemaDefaults();
  var source = raw && typeof raw === "object" ? raw : {};
  out.customPalette = source.customPalette === true;
  for (var i = 0; i < schema.length; i += 1) {
    var item = schema[i];
    var value = source[item.key];
    if (value === void 0) continue;
    if (item.kind === "radio") {
      for (var j = 0; j < item.options.length; j += 1) {
        if (item.options[j].value === value) {
          out[item.key] = value;
          break;
        }
      }
    } else if (item.kind === "switch") {
      if (typeof value === "boolean") out[item.key] = value;
    } else if (item.kind === "color") {
      if (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)) out[item.key] = value.toLowerCase();
    } else if (item.kind === "glyph") {
      if (typeof value === "string" && value.trim()) {
        var symbol = value.trim().slice(0, 32);
        out[item.key] = typeof Intl.Segmenter === "function" ? new Intl.Segmenter().segment(symbol)[Symbol.iterator]().next().value.segment : Array.from(symbol)[0];
      }
    } else if (item.kind === "range") {
      var n = typeof value === "number" ? value : parseFloat(value);
      var scale = item.scale || 1;
      if (isFinite(n)) {
        var lo = item.min / scale, hi = item.max / scale;
        out[item.key] = n < lo ? lo : n > hi ? hi : n;
      }
    }
  }
  return out;
}
var settingsCache = null;
var boundEffortStore = null;
function settingsEventName() {
  return typeof SETTINGS_EVENT === "undefined" ? "dsh-power-ui:settings" : SETTINGS_EVENT;
}
function cacheGet() {
  return typeof settingsCache === "undefined" ? null : settingsCache;
}
function cacheSet(value) {
  if (typeof settingsCache !== "undefined") settingsCache = value;
}
function effortT(key, params) {
  if (boundEffortStore) return boundEffortStore.t(key, params);
  var langTag = typeof document !== "undefined" ? document.documentElement?.lang : "en";
  return createTranslator(resolveLanguage(langTag))(key, params);
}
function toShortEffortSettings(s) {
  return {
    v: SETTINGS_VERSION,
    motion: s.effortMotion,
    carryEffort: s.effortCarryEffort,
    showOff: s.effortShowOff,
    wheelTrack: s.effortWheelTrack,
    reachedTicks: s.effortReachedTicks,
    composerBar: s.effortComposerBar,
    customPalette: s.effortCustomPalette,
    startColor: s.effortStartColor,
    midColor: s.effortMidColor,
    endColor: s.effortEndColor,
    particleShape: s.effortParticleShape,
    particleGlyph: s.effortParticleGlyph,
    effectMeteor: s.effortEffectMeteor,
    effectDepth: s.effortEffectDepth,
    effectTwinkle: s.effortEffectTwinkle,
    effectBurst: s.effortEffectBurst
  };
}
function toUnifiedEffortPatch(patch) {
  var out = {};
  var keyMap = {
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
  for (var k in patch) {
    if (!Object.prototype.hasOwnProperty.call(patch, k)) continue;
    var mapped = keyMap[k];
    if (mapped) out[mapped] = patch[k];
  }
  if (patch.customPalette === void 0 && (patch.startColor || patch.midColor || patch.endColor)) {
    out.effortCustomPalette = true;
  }
  return out;
}
function bindEffortStore(store) {
  boundEffortStore = store;
  cacheSet(store ? toShortEffortSettings(store.getSnapshot().settings) : null);
}
function readSettings() {
  if (boundEffortStore) {
    return toShortEffortSettings(boundEffortStore.getSnapshot().settings);
  }
  var cached = cacheGet();
  if (cached !== null) return cached;
  var out = normalizeSettings2(toShortEffortSettings(DEFAULT_SETTINGS));
  out.v = SETTINGS_VERSION;
  cacheSet(out);
  return out;
}
function writeSettings(patch) {
  if (boundEffortStore) {
    var unifiedPatch = patch && typeof patch === "object" ? toUnifiedEffortPatch(patch) : {};
    void boundEffortStore.update(unifiedPatch);
    var nextBound = toShortEffortSettings(boundEffortStore.getSnapshot().settings);
    cacheSet(nextBound);
    try {
      if (typeof window !== "undefined" && typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
        window.dispatchEvent(new CustomEvent(settingsEventName(), { detail: nextBound }));
      }
    } catch (error) {
    }
    return nextBound;
  }
  var cur = readSettings();
  var merged = {};
  for (var k in cur) if (Object.prototype.hasOwnProperty.call(cur, k)) merged[k] = cur[k];
  if (patch && typeof patch === "object") {
    for (var k2 in patch) if (Object.prototype.hasOwnProperty.call(patch, k2)) merged[k2] = patch[k2];
    if (patch.customPalette === void 0 && (patch.startColor || patch.midColor || patch.endColor)) merged.customPalette = true;
  }
  var next = normalizeSettings2(merged);
  next.v = typeof SETTINGS_VERSION === "undefined" ? 3 : SETTINGS_VERSION;
  cacheSet(next);
  try {
    if (typeof window !== "undefined" && typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
      window.dispatchEvent(new CustomEvent(settingsEventName(), { detail: next }));
    }
  } catch (error) {
  }
  return next;
}
function motionMode() {
  var mode = readSettings().motion;
  return mode === "quick" || mode === "fast" || mode === "smooth" ? mode : "full";
}
function motionParamsForMode() {
  var mode = motionMode();
  if (mode === "quick") return MOTION_REDUCED;
  if (mode === "fast") return MOTION_FAST;
  if (mode === "smooth") return MOTION_SMOOTH;
  return MOTION;
}
function systemReducedMotion() {
  try {
    return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches === true;
  } catch (error) {
    return false;
  }
}
var traceBuf = [];
function tracePush(entry) {
  try {
    traceBuf.push(entry);
    if (traceBuf.length > 400) traceBuf.splice(0, traceBuf.length - 400);
  } catch (error) {
  }
}
function traceClear() {
  try {
    traceBuf.length = 0;
  } catch (error) {
  }
}
function layoutDiagnostics() {
  var lines = ["运行版本 " + PLUGIN_VERSION];
  try {
    var sheet = document.querySelector('style[data-dsh-pui-style="' + STYLE_NAME + '"]');
    lines.push("CSS " + (sheet && sheet.getAttribute("data-dsh-pui-ces-version") || "未知") + (sheet && sheet.textContent === CSS2 ? "（匹配）" : "（内容不匹配）"));
    var track = document.querySelector('[data-dsh-pui-ces-part="track"]');
    if (!track) return lines.concat("未找到滑条");
    var origin = track.getBoundingClientRect();
    ["track", "visuals", "fill", "knob-motion", "knob"].forEach(function(name) {
      var el = name === "track" ? track : track.querySelector('[data-dsh-pui-ces-part="' + name + '"]');
      if (!el) {
        lines.push(name + " 缺失");
        return;
      }
      var box = el.getBoundingClientRect();
      var css = window.getComputedStyle ? window.getComputedStyle(el) : null;
      lines.push(name + " " + box.width + "×" + box.height + " x=" + (box.left - origin.left) + " y=" + (box.top - origin.top) + (css ? " " + css.position + " / " + css.display + " / " + css.transform : ""));
    });
  } catch (error) {
    lines.push("布局信息不可用");
  }
  return lines;
}
function dumpTrace() {
  try {
    var buf = traceBuf.slice();
    var samples = buf.filter(function(e) {
      return e && e.k === "s";
    });
    var jumps = [];
    for (var i = 1; i < samples.length; i += 1) {
      var d = Math.abs((samples[i].shown || 0) - (samples[i - 1].shown || 0));
      if (d > 0.02) jumps.push({ at: i, d: Math.round(d * 1e3) / 10, from: samples[i - 1], to: samples[i] });
    }
    jumps.sort(function(a, b) {
      return b.d - a.d;
    });
    var lines = [];
    lines.push("=== 滑条诊断 " + (/* @__PURE__ */ new Date()).toISOString() + " ===");
    lines = lines.concat(layoutDiagnostics());
    lines.push("记录 " + buf.length + " 条（采样 " + samples.length + "）");
    lines.push("动画模式 = " + readSettings().motion + " ; 系统减少动态 = " + systemReducedMotion());
    lines.push("单帧跳变(>2%) 次数: " + jumps.length);
    for (var j = 0; j < Math.min(8, jumps.length); j += 1) {
      var x = jumps[j];
      lines.push("  跳 " + x.d + "%  " + JSON.stringify({ from: x.from, to: x.to }));
    }
    var rel = buf.filter(function(e) {
      return e && e.k === "release";
    });
    lines.push("松手事件 " + rel.length + " 次，最后 3 次:");
    for (var r = Math.max(0, rel.length - 3); r < rel.length; r += 1) lines.push("  " + JSON.stringify(rel[r]));
    var evCounts = {};
    for (var ci = 0; ci < buf.length; ci += 1) {
      var kk = buf[ci] && buf[ci].k;
      if (kk) evCounts[kk] = (evCounts[kk] || 0) + 1;
    }
    lines.push("事件计数: " + JSON.stringify(evCounts));
    var marks = [];
    for (var mi = 0; mi < buf.length; mi += 1) {
      if (buf[mi] && buf[mi].k && buf[mi].k !== "s") marks.push(mi);
    }
    for (var mj = Math.max(0, marks.length - 5); mj < marks.length; mj += 1) {
      var mIdx = marks[mj];
      lines.push("=== 事件 " + JSON.stringify(buf[mIdx]));
      for (var mb = Math.max(0, mIdx - 2); mb < mIdx; mb += 1) lines.push("  前 " + JSON.stringify(buf[mb]));
      for (var ma = mIdx + 1; ma < Math.min(buf.length, mIdx + 7); ma += 1) lines.push("  后 " + JSON.stringify(buf[ma]));
    }
    lines.push("--- 最后 120 条原始记录 ---");
    var tail = buf.slice(-120);
    for (var k = 0; k < tail.length; k += 1) lines.push(JSON.stringify(tail[k]));
    return lines.join("\n");
  } catch (error) {
    return "诊断生成失败: " + String(error && error.message ? error.message : error);
  }
}
var EMPTY_SNAPSHOT = Object.freeze({
  current: null,
  groups: [],
  failures: [],
  status: "idle",
  pending: null,
  error: null,
  retainedEffort: void 0
});
function modelOf(state) {
  var current = state && state.current;
  if (!current || typeof current.provider !== "string" || typeof current.model !== "string") return null;
  var groups = state && Array.isArray(state.groups) ? state.groups : [];
  for (var i = 0; i < groups.length; i += 1) {
    var group = groups[i];
    if (!group || group.id !== current.provider) continue;
    var models = Array.isArray(group.models) ? group.models : [];
    for (var j = 0; j < models.length; j += 1) {
      if (models[j] && models[j].id === current.model) return models[j];
    }
  }
  return null;
}
function levelsOf(state) {
  var model = modelOf(state);
  var efforts = model && model.reasoning && Array.isArray(model.reasoning.efforts) ? model.reasoning.efforts : [];
  var out = [];
  for (var i = 0; i < efforts.length; i += 1) {
    var effort = efforts[i];
    if (!effort || typeof effort.id !== "string" || effort.id.length === 0) continue;
    out.push({
      id: effort.id,
      name: typeof effort.name === "string" && effort.name.length > 0 ? effort.name : effort.id
    });
  }
  return out;
}
function resolveLevels(liveLevels, liveKey, cache) {
  if (liveLevels.length > 0) {
    cache.key = liveKey;
    cache.levels = liveLevels;
    return liveLevels;
  }
  var sameModel = liveKey === null || cache.key === null || liveKey === cache.key;
  if (cache.levels.length > 0 && sameModel) return cache.levels;
  return liveLevels;
}
function effectiveEffortId(state) {
  var current = state && state.current;
  if (current && typeof current.reasoningEffort === "string" && current.reasoningEffort.length > 0) {
    return current.reasoningEffort;
  }
  var model = modelOf(state);
  var fallback = model && model.reasoning && model.reasoning.defaultEffort;
  return typeof fallback === "string" && fallback.length > 0 ? fallback : null;
}
function isAutoLevel(level) {
  return level.id.trim().toLowerCase() === "auto" || level.name.trim().toLowerCase() === "auto";
}
function manualLevels(catalog, provider, defaultId, selectedId, showOff) {
  var deepSeek = provider === "deepseek-account" || provider === "deepseek-official";
  var hideOff = deepSeek && !showOff && defaultId !== "off" && selectedId !== "off";
  var manual = catalog.filter(function(level) {
    return !isAutoLevel(level);
  });
  if (!hideOff || manual.length < 2) return manual;
  return manual.filter(function(level) {
    return level.id !== "off";
  });
}
function carriedLevelIndex(previous, levels) {
  var exact = indexOfLevel(levels, previous.id);
  if (exact >= 0) return exact;
  var name = previous.name.replace(/\s+/g, "").toLowerCase();
  if (name) {
    for (var i = 0; i < levels.length; i++) {
      if (levels[i].name.replace(/\s+/g, "").toLowerCase() === name) return i;
    }
  }
  if (isOffLevel(previous)) return -1;
  var pct = pctFromIndex(previous.index, previous.count);
  var nearest = indexFromPct(pct, levels.length);
  if (!isOffLevel(levels[nearest])) return nearest;
  var active = levels.filter(function(level) {
    return !isOffLevel(level);
  });
  return active.length ? levels.indexOf(active[indexFromPct(pct, active.length)]) : -1;
}
function indexOfLevel(levels, id) {
  if (typeof id !== "string") return -1;
  for (var i = 0; i < levels.length; i += 1) if (levels[i].id === id) return i;
  return -1;
}
function clamp01(value) {
  if (!(value > 0)) return 0;
  return value > 1 ? 1 : value;
}
function wheelStep(event, gesture, now) {
  var dy = event.deltaY;
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || !dy || !isFinite(dy) || Math.abs(event.deltaX || 0) >= Math.abs(dy)) return 0;
  event.preventDefault();
  event.stopPropagation();
  if (gesture.last === void 0 || now - gesture.last > 160) {
    gesture.smooth = false;
    gesture.sum = 0;
    gesture.used = false;
  }
  gesture.last = now;
  var distance = Math.abs(dy);
  if (event.deltaMode || !gesture.smooth && distance >= 40 && distance % 10 === 0) {
    return dy < 0 ? 1 : -1;
  }
  gesture.smooth = true;
  if (gesture.used) return 0;
  gesture.sum += dy;
  if (Math.abs(gesture.sum) < 10) return 0;
  gesture.used = true;
  return gesture.sum < 0 ? 1 : -1;
}
function indexFromPct(pct, count) {
  if (count <= 1) return 0;
  return Math.max(0, Math.min(count - 1, Math.round(clamp01(pct) * (count - 1))));
}
function pctFromIndex(index, count) {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  var safe = Math.max(0, Math.min(count - 1, index));
  return safe / (count - 1);
}
var DETENT_THIRD = 1 / 3;
function detentTargetIndex(pos, cur, count, third) {
  if (count <= 1) return 0;
  var th = typeof third === "number" && third > 0 && third < 0.5 ? third : 1 / 3;
  var lo = Math.max(0, Math.min(count - 1, typeof cur === "number" ? cur : 0));
  var p = Math.max(0, Math.min(count - 1, pos));
  if (p >= lo + th) return Math.min(count - 1, Math.max(lo + 1, Math.round(p)));
  if (p <= lo - (1 - th)) return Math.max(0, Math.min(lo - 1, Math.round(p)));
  return lo;
}
var MOTION = {
  K: 20,
  // 位置→速度映射增益（1/s）
  A: 120,
  // 刹车斜率（pct/s²）：只作速度上限；反向滑行 ≈ v²/(2A)
  k: 40,
  // 速度跟踪增益（1/s）
  amax: 240,
  // 加速度上限（pct/s²，安全阀）
  vmax: 6,
  // 速度上限（pct/s）
  epsX: 15e-4,
  // 到位判定：位置误差阈值
  epsV: 0.02
  // 到位判定：速度阈值
};
var MOTION_REDUCED = {
  K: 40,
  A: 300,
  k: 40,
  amax: 200,
  vmax: 7,
  epsX: 15e-4,
  epsV: 0.02
};
var MOTION_SMOOTH = { followRate: 19, epsX: 4e-4, epsV: 0.01 };
var MOTION_FAST = {
  K: 60,
  A: 500,
  k: 60,
  amax: 300,
  vmax: 10,
  epsX: 15e-4,
  epsV: 0.02
};
var RELEASE_PROJECT_S = 0;
var POINTER_SPEED_EMA = 0.4;
var POINTER_STALE_S = 2 / 60;
var POINTER_SPEED_TAU = 0.03;
var MAX_FRAME_DT = 0.05;
function snapOnRelease(m, target, mode) {
  m.target = target;
  if (mode !== "quick" && mode !== "full") return;
  m.v = m.a = 0;
  m.snap = m.x === target ? null : {
    from: m.x,
    elapsed: 0,
    duration: mode === "quick" ? 0.14 : 0.21
  };
}
function clampAbs(value, limit) {
  if (value > limit) return limit;
  return value < -limit ? -limit : value;
}
function motionStep(m, dt, p) {
  if (m.snap) {
    var snap = m.snap;
    snap.elapsed += dt;
    var remaining = Math.max(0, 1 - snap.elapsed / snap.duration);
    m.x = m.target + (snap.from - m.target) * remaining * remaining;
    if (remaining === 0) m.snap = null;
    return m;
  }
  if (p.followRate) {
    m.x += (m.target - m.x) * (1 - Math.exp(-p.followRate * dt));
    m.v = m.a = 0;
    if (motionSettled(m, p)) m.x = m.target;
    return m;
  }
  var e = m.target - m.x;
  var vAbs = p.K * Math.abs(e);
  var brake = Math.sqrt(2 * p.A * Math.abs(e));
  if (brake < vAbs) vAbs = brake;
  if (vAbs > p.vmax) vAbs = p.vmax;
  var vDesired = e > 0 ? vAbs : e < 0 ? -vAbs : 0;
  m.a = clampAbs(p.k * (vDesired - m.v), p.amax);
  m.v = clampAbs(m.v + m.a * dt, p.vmax);
  if (e !== 0 && Math.abs(m.v * dt) >= Math.abs(e)) {
    m.x = m.target;
    m.v = 0;
    m.a = 0;
    return m;
  }
  var xRaw = m.x + m.v * dt;
  var xClamped = xRaw < 0 ? 0 : xRaw > 1 ? 1 : xRaw;
  if (xClamped !== xRaw && (xClamped === 0 && m.v < 0 || xClamped === 1 && m.v > 0)) {
    m.v = 0;
    m.a = 0;
  }
  m.x = xClamped;
  if (motionSettled(m, p)) {
    m.x = m.target;
    m.v = 0;
    m.a = 0;
  }
  return m;
}
function motionSettled(m, p) {
  return !m.snap && Math.abs(m.target - m.x) < p.epsX && Math.abs(m.v) < p.epsV;
}
function decayPointerSpeed(vPtr, sinceS, staleS, tau) {
  if (!(sinceS > staleS)) return vPtr;
  return vPtr * Math.exp(-(sinceS - staleS) / tau);
}
function releaseIndexFor(targetPct, vPtr, count) {
  return indexFromPct(clamp01(targetPct + vPtr * RELEASE_PROJECT_S), count);
}
function scheduleFrame(cb) {
  if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
    return { raf: true, id: window.requestAnimationFrame(cb) };
  }
  return { raf: false, id: setTimeout(function() {
    cb(nowMs());
  }, 16) };
}
function cancelFrame(handle) {
  if (!handle) return;
  if (handle.raf) {
    if (typeof window !== "undefined" && typeof window.cancelAnimationFrame === "function") {
      window.cancelAnimationFrame(handle.id);
    }
  } else {
    clearTimeout(handle.id);
  }
}
function nowMs() {
  return typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
}
function errorText(error) {
  if (error === null || error === void 0) return "档位切换失败";
  if (typeof error === "string") return error;
  if (typeof error.message === "string" && error.message.length > 0) return error.message;
  if (typeof error.code === "string" && error.code.length > 0) return error.code;
  return String(error);
}
var PARTICLES = (function buildParticles() {
  var count = 22;
  var out = [];
  var i;
  for (i = 0; i < count; i += 1) {
    out.push({ y: 0, phase: (i + 1) * GOLDEN_RATIO % 1 });
  }
  var byPhase = [];
  for (i = 0; i < count; i += 1) byPhase.push(i);
  byPhase.sort(function(a, b) {
    return out[a].phase - out[b].phase;
  });
  var slots = null;
  for (var salt = 71; salt < 4e3 && slots === null; salt += 1) {
    var candidate = [];
    for (i = 0; i < count; i += 1) candidate.push(i);
    candidate.sort(function(a, b) {
      var ha = starHash01(a, salt);
      var hb = starHash01(b, salt);
      return ha === hb ? a - b : ha - hb;
    });
    var ok = true;
    for (var k = 1; k < count && ok; k += 1) {
      if (Math.abs(candidate[k] - candidate[k - 1]) < MIN_HEIGHT_SLOTS) ok = false;
    }
    if (ok) slots = candidate;
  }
  if (slots === null) {
    slots = [];
    for (i = 0; i < count; i += 1) slots.push(i * 5 % count);
  }
  for (var rank = 0; rank < count; rank += 1) {
    out[byPhase[rank]].y = 8 + slots[rank] / (count - 1) * 84;
  }
  return out;
})();
function mixColor(from, to, t) {
  var k = clamp01(t);
  return [
    Math.round(from[0] + (to[0] - from[0]) * k),
    Math.round(from[1] + (to[1] - from[1]) * k),
    Math.round(from[2] + (to[2] - from[2]) * k)
  ];
}
function rgbOf(color) {
  return "rgb(" + color[0] + "," + color[1] + "," + color[2] + ")";
}
function paletteFor(settings) {
  if (!settings.customPalette && settings.startColor === "#4d93f8" && settings.midColor === "#9333ea" && settings.endColor === "#4c1d95") return null;
  function channels(hex) {
    return [1, 3, 5].map(function(i) {
      return parseInt(hex.slice(i, i + 2), 16);
    });
  }
  return { start: channels(settings.startColor), mid: channels(settings.midColor), end: channels(settings.endColor) };
}
function fillChannelsFor(pct, palette) {
  var t = clamp01(pct);
  var start = palette ? palette.start : COLOR_BLUE;
  var mid = palette ? palette.mid : COLOR_VIOLET;
  var end = palette ? palette.end : COLOR_DEEP;
  if (t <= ENERGY_START) return start;
  if (t <= ENERGY_END) return mixColor(start, mid, (t - ENERGY_START) / (ENERGY_END - ENERGY_START));
  return mixColor(mid, end, (t - ENERGY_END) / (1 - ENERGY_END));
}
function fillColorFor(pct, palette) {
  return rgbOf(fillChannelsFor(pct, palette));
}
function fillBackgroundFor(pct, palette) {
  return "linear-gradient(90deg, " + rgbOf(palette ? palette.start : COLOR_BLUE) + ", " + fillColorFor(pct, palette) + ")";
}
function valueColorFor(pct, level, palette) {
  return levelColorsFor(pct, level, palette).text;
}
function levelColorsFor(pct, level, palette) {
  var channels = palette ? fillChannelsFor(pct, palette) : mixColor(COLOR_BLUE, COLOR_TEXT_VIOLET, energyFor(pct));
  return { text: isOffLevel(level) ? "" : rgbOf(channels), glow: palette ? channels.join(",") : "168,85,247" };
}
function seatRingShadow(energy, color) {
  var alpha = Math.round((0.16 + 0.34 * energy) * 100);
  return "inset 0 0 0 1px color-mix(in srgb, " + color + " " + alpha + "%, transparent), 0 0 " + Math.round(energy * 16) + "px color-mix(in srgb, " + color + " 50%, transparent)";
}
function isOffLevel(level) {
  if (!level) return false;
  var candidates = [level.id, level.name];
  for (var i = 0; i < candidates.length; i += 1) {
    if (typeof candidates[i] !== "string") continue;
    var flat = candidates[i].replace(/\s+/g, "").toLowerCase();
    if (flat === "off" || flat === "none" || flat === "关闭" || flat === "无") return true;
  }
  return false;
}
function energyFor(pct) {
  return clamp01((clamp01(pct) - ENERGY_START) / (1 - ENERGY_START));
}
function speedFor(pct) {
  return Math.min(2, Math.max(0.55, 3 * clamp01(pct) - 1));
}
function particleCountFor(pct) {
  return Math.round(energyFor(pct) * PARTICLES.length);
}
function starHash01(index, salt) {
  var value = (index + 1) * salt * 2654435761 % 4294967296;
  return (value >>> 8) % 1e3 / 1e3;
}
function starBrightnessFor(index) {
  return STARFIELD_MIN + (1 - STARFIELD_MIN) * starHash01(index, 61);
}
var STARFIELD_DURATION_FIXED = 2;
function starDurationFor(index, speedFactor) {
  var spread = 1 - STARFIELD_DURATION_SPREAD + 2 * STARFIELD_DURATION_SPREAD * starHash01(index, 29);
  return STARFIELD_DURATION_FIXED * spread;
}
function starDelayFor(index, duration) {
  var particle = PARTICLES[index];
  var phase = particle && typeof particle.phase === "number" ? particle.phase : 0;
  var jitter = starHash01(index, 53) * 0.03;
  return -((phase + jitter) % 1) * duration;
}
function starCountFor(pct) {
  return particleCountFor(pct);
}
function starLayerOpacityFor(pct) {
  return 0.6 + 0.4 * energyFor(pct);
}
function knobOffsetOf(pct) {
  var t = Math.round(clamp01(pct) * 1e4) / 1e4;
  return "calc(" + KNOB_RADIUS + "px + " + t + " * (100% - " + KNOB_RADIUS * 2 + "px))";
}
function createDirectoryAccess(ctx, sessionId, timers) {
  var listeners = /* @__PURE__ */ new Set();
  var directory = null;
  var unsubscribe = null;
  var last = EMPTY_SNAPSHOT;
  var retryIndex = 0;
  var retryTimer = null;
  var closed = false;
  var lastLoadAt = 0;
  function notify() {
    var current = [];
    listeners.forEach(function(listener) {
      current.push(listener);
    });
    for (var i = 0; i < current.length; i += 1) {
      try {
        current[i]();
      } catch (error) {
      }
    }
  }
  function scheduleRetry() {
    if (closed || retryTimer !== null || retryIndex >= RETRY_DELAYS.length) return;
    var delay = RETRY_DELAYS[retryIndex];
    retryIndex += 1;
    retryTimer = timers.set(function() {
      retryTimer = null;
      if (resolve() !== null) {
        notify();
        return;
      }
      scheduleRetry();
    }, delay);
  }
  function resolve() {
    if (closed) return null;
    var fresh = null;
    try {
      fresh = ctx.modelDirectories.directoryFor(sessionId);
    } catch (error) {
      fresh = null;
    }
    if (!fresh || !fresh.store || typeof fresh.store.getSnapshot !== "function") fresh = null;
    if (fresh === directory) return directory;
    if (unsubscribe !== null) {
      try {
        unsubscribe();
      } catch (error) {
      }
      unsubscribe = null;
    }
    directory = fresh;
    if (directory !== null) {
      retryIndex = 0;
      try {
        unsubscribe = typeof directory.store.subscribe === "function" ? directory.store.subscribe(notify) : null;
      } catch (error) {
        unsubscribe = null;
      }
      kickLoad();
    }
    return directory;
  }
  function kickLoad() {
    if (closed || directory === null || typeof directory.load !== "function") return;
    var now = Date.now();
    if (now - lastLoadAt < 400) return;
    lastLoadAt = now;
    var target = directory;
    try {
      Promise.resolve(target.load()).catch(function() {
      });
    } catch (error) {
    }
  }
  return {
    getSnapshot: function() {
      if (closed) return EMPTY_SNAPSHOT;
      if (directory === null) {
        resolve();
        if (directory === null) scheduleRetry();
      }
      if (directory !== null) {
        try {
          var value = directory.store.getSnapshot();
          if (value && typeof value === "object") last = value;
        } catch (error) {
        }
      }
      return last;
    },
    subscribe: function(listener) {
      if (closed) return function() {
      };
      listeners.add(listener);
      if (directory === null) {
        resolve();
        if (directory === null) scheduleRetry();
      }
      return function() {
        listeners.delete(listener);
      };
    },
    /** 取当前真正可写的目录（load/select 在调用时重新解析，避免用失效实例）。 */
    directory: function() {
      var fresh = resolve();
      return fresh !== null ? fresh : directory;
    },
    load: kickLoad,
    dispose: function() {
      closed = true;
      listeners.clear();
      if (retryTimer !== null) {
        try {
          timers.clear(retryTimer);
        } catch (error) {
        }
        retryTimer = null;
      }
      if (unsubscribe !== null) {
        try {
          unsubscribe();
        } catch (error) {
        }
        unsubscribe = null;
      }
      directory = null;
    }
  };
}
function firstSpanText(row) {
  try {
    var spans = row.querySelectorAll("span");
    for (var i = 0; i < spans.length; i += 1) {
      var text = spans[i].textContent;
      if (typeof text === "string" && text.length > 0) return text;
    }
  } catch (error) {
  }
  return "";
}
function setSeatLevels(element, labels) {
  if (!element) return;
  var current = element.getAttribute("data-dsh-pui-ces-seat-levels");
  if (current === labels) return;
  if (labels) element.setAttribute("data-dsh-pui-ces-seat-levels", labels);
  else if (current !== null) element.removeAttribute("data-dsh-pui-ces-seat-levels");
}
function clearEffortPreview(element) {
  if (element && element.getAttribute("data-dsh-pui-ces-preview") !== null) {
    element.removeAttribute("data-dsh-pui-ces-preview");
  }
}
function setEffortText(element, text, preview) {
  if (!element) return;
  var changed = element.textContent !== text;
  if (preview && changed) {
    if (element.getAttribute("data-dsh-pui-ces-preview") !== text) element.setAttribute("data-dsh-pui-ces-preview", text);
  } else {
    clearEffortPreview(element);
    if (changed) element.textContent = text;
  }
}
function findValueElement(row) {
  if (!row || typeof row.querySelectorAll !== "function") return null;
  try {
    var byClass = row.querySelectorAll("span[class*='cellValue']");
    if (byClass.length > 0) return byClass[byClass.length - 1];
    var spans = row.querySelectorAll("span");
    var pluginHost = row.querySelector('[data-dsh-pui-ces-part="host"]');
    var found = null;
    for (var i = 1; i < spans.length; i += 1) {
      if (pluginHost && pluginHost.contains(spans[i])) continue;
      var text = spans[i].textContent;
      if (typeof text === "string" && text.replace(/\s+/g, "").length > 0) found = spans[i];
    }
    return found;
  } catch (error) {
    return null;
  }
}
function findSeatEffort(doc, composer, expectedLabels) {
  if (!doc || !composer || typeof doc.querySelectorAll !== "function") return null;
  var list = typeof expectedLabels === "string" ? [expectedLabels] : expectedLabels;
  if (Object.prototype.toString.call(list) !== "[object Array]") return null;
  var wanted = [];
  for (var n = 0; n < list.length; n += 1) {
    var name = typeof list[n] === "string" ? list[n].replace(/\s+/g, "") : "";
    if (name.length > 0 && wanted.indexOf(name) < 0) wanted.push(name);
  }
  if (wanted.length === 0) return null;
  try {
    var queryRoot = typeof composer.querySelectorAll === "function" ? composer : doc;
    var seats = queryRoot.querySelectorAll('button[aria-haspopup="menu"]');
    for (var i = 0; i < seats.length; i += 1) {
      if (!composer.contains(seats[i])) continue;
      var spans = seats[i].querySelectorAll("span");
      for (var j = 0; j < spans.length; j += 1) {
        var text = spans[j].textContent;
        if (typeof text === "string" && wanted.indexOf(text.replace(/\s+/g, "")) >= 0) return spans[j];
      }
    }
  } catch (error) {
    return null;
  }
  return null;
}
function findEffortRow(doc, composer) {
  if (!doc || !composer || typeof doc.querySelectorAll !== "function") return null;
  var queryRoot = typeof composer.querySelectorAll === "function" ? composer : doc;
  var seats = queryRoot.querySelectorAll('button[aria-haspopup="menu"][aria-expanded="true"]');
  var seat = null;
  for (var i = 0; i < seats.length; i += 1) {
    if (composer.contains(seats[i])) {
      seat = seats[i];
      break;
    }
  }
  if (seat === null) return null;
  var menuId = typeof seat.getAttribute === "function" ? seat.getAttribute("aria-controls") : null;
  var menu = menuId && typeof doc.getElementById === "function" ? doc.getElementById(menuId) : null;
  if (!menu) return null;
  var items = menu.querySelectorAll('button[role="menuitem"]');
  for (var j = 0; j < items.length; j += 1) {
    var label = firstSpanText(items[j]).trim();
    for (var k = 0; k < EFFORT_ROW_LABELS.length; k += 1) {
      if (label === EFFORT_ROW_LABELS[k]) return items[j];
    }
  }
  return null;
}
function createMenuBridge(options) {
  var doc = options.doc;
  var win = options.win;
  var anchor = options.anchor;
  var active = options.active;
  var onChange = options.onChange;
  if (!doc || typeof doc.createElement !== "function") return null;
  var current = null;
  var seat = null;
  var composerBar = null;
  var composerBarPrevShadow = "";
  var seatColor = "";
  var seatLevels = null;
  var unsubscribeObserver = null;
  var timer = null;
  var disposed = false;
  var seatLabels = options.seatLabels;
  function composerOf() {
    var node = anchor();
    if (!node) return null;
    var el = node;
    while (el && el.nodeType === 1) {
      if (typeof el.getAttribute === "function" && el.getAttribute("data-composer-card") !== null) return el;
      el = el.parentNode;
    }
    return null;
  }
  function detach() {
    if (current === null) return;
    var row = current.row;
    var container = current.container;
    try {
      if (container && container.parentNode) container.parentNode.removeChild(container);
    } catch (error) {
    }
    try {
      var previous = current.previous;
      if (row && row.style) {
        row.style.height = previous.height;
        row.style.flexWrap = previous.flexWrap;
        row.style.paddingTop = previous.paddingTop;
        row.style.paddingBottom = previous.paddingBottom;
        row.style.boxShadow = previous.boxShadow;
      }
      clearEffortPreview(current.value);
      if (current.value && current.value.style) current.value.style.color = previous.valueColor;
    } catch (error) {
    }
    current = null;
    onChange(null);
  }
  function releaseSeat() {
    if (seat === null) return;
    try {
      clearEffortPreview(seat.el);
      setSeatLevels(seat.el, null);
      if (seat.el && seat.el.style) seat.el.style.color = seat.previousColor;
    } catch (error) {
    }
    seat = null;
  }
  function syncSeat() {
    var composer = composerOf();
    if (composer === null || active() !== true) {
      releaseSeat();
      return;
    }
    if (seat !== null && seat.el && doc.documentElement && doc.documentElement.contains(seat.el)) {
      if (seatColor && seat.el.style) seat.el.style.color = seatColor;
      return;
    }
    releaseSeat();
    var wanted = typeof seatLabels === "function" ? seatLabels() : null;
    var el = findSeatEffort(doc, composer, wanted);
    if (el === null || !el.style) return;
    seat = { el, previousColor: el.style.color || "" };
    setSeatLevels(el, seatLevels);
    if (seatColor) el.style.color = seatColor;
  }
  function scan() {
    if (disposed) return;
    var previousSeat = seat;
    try {
      syncSeat();
    } catch (error) {
    }
    var rebound = seat !== null && seat !== previousSeat;
    try {
      var composer = composerOf();
      if (composer === null || active() !== true) {
        detach();
        return;
      }
      var row = findEffortRow(doc, composer);
      if (row === null) {
        detach();
        if (rebound && options.onRebind) options.onRebind();
        return;
      }
      if (current !== null && current.row === row && row.contains(current.container)) {
        if (!current.value || !row.contains(current.value)) {
          var replacement = findValueElement(row);
          if (replacement !== current.value) {
            clearEffortPreview(current.value);
            if (current.value) current.value.style.color = current.previous.valueColor;
            current.value = replacement;
            current.previous.valueColor = replacement ? replacement.style.color || "" : "";
            rebound = true;
          }
        }
        if (rebound && options.onRebind) options.onRebind();
        return;
      }
      detach();
      var value = findValueElement(row);
      var previous = {
        // 真实 DOM 里未设置的内联属性读作 ""，这里统一成同样的语义，还原时才不会写回
        // 字面量 "undefined"（那在浏览器里是无效值，会把我们的加高留在原地）。
        height: row.style.height || "",
        flexWrap: row.style.flexWrap || "",
        paddingTop: row.style.paddingTop || "",
        paddingBottom: row.style.paddingBottom || "",
        boxShadow: row.style.boxShadow || "",
        // 数值文字原来的内联颜色（通常没设过，读作 ""）
        valueColor: value && value.style ? value.style.color || "" : ""
      };
      row.style.height = "auto";
      row.style.flexWrap = "wrap";
      row.style.paddingTop = ROW_PADDING_BLOCK;
      row.style.paddingBottom = ROW_PADDING_BLOCK;
      var container = doc.createElement("div");
      container.className = "dsh-pui-ces-slider-root";
      container.setAttribute("data-dsh-pui-ces-part", "host");
      row.appendChild(container);
      current = { row, container, value, previous };
      onChange(current);
    } catch (error) {
      try {
        detach();
      } catch (inner) {
      }
    }
  }
  function start() {
    scan();
    var MO = win && (win.MutationObserver || (typeof MutationObserver === "function" ? MutationObserver : null));
    if (typeof MO === "function" && doc) {
      var scanPending = false;
      unsubscribeObserver = subscribeDomObserver(doc, function() {
        if (scanPending) return;
        scanPending = true;
        (typeof win.requestAnimationFrame === "function" && doc.visibilityState !== "hidden" ? win.requestAnimationFrame.bind(win) : function(cb) {
          (win.setTimeout || setTimeout)(cb, 16);
        })(function() {
          scanPending = false;
          if (!disposed) scan();
        });
      });
      return;
    }
    if (win && typeof win.setInterval === "function") timer = win.setInterval(scan, 400);
  }
  return {
    scan,
    start,
    /** 组件把当前该用的颜色给进来；桥负责在（重新）抓到元素时立刻应用。 */
    setSeatColor: function(color) {
      seatColor = typeof color === "string" ? color : "";
      if (seat !== null && seat.el && seat.el.style) {
        try {
          seat.el.style.color = seatColor;
        } catch (error) {
        }
      }
    },
    setSeatLevels: function(labels) {
      seatLevels = labels;
      if (seat !== null) setSeatLevels(seat.el, labels);
    },
    setSeatEffort: function(text, preview) {
      if (seat === null || typeof text !== "string" || text === "") return;
      setEffortText(seat.el, text, preview);
    },
    clearSeatPreview: function() {
      if (seat !== null) clearEffortPreview(seat.el);
    },
    /**
     * 模型按钮「彩环」✓ —— **完全照抄滑条周围那一圈**（用户 2026-11-17 最终规格）：
     *   · 1px 纯色描边：`rgba(168,85,247, 0.16 + 0.34 × energy)` ✓（和官方那一行的紫边公式一致 ✓）
     *   · 外发光：`0 0 energy×16px rgba(168,85,247,.5)` ✓（和滑条轨道的柔光一致 ✓）
     *   → energy 随位置从 0 → 1 ✓，所以**拖动时彩环渐渐显示** ✓；off 档 energy=0 → 完全不显示 ✓。
     * 直接写按钮的 boxShadow ✓（不加节点 ✓、不会被 overflow:hidden 裁 ✓），关闭/卸载时还原 ✓。
     */
    restoreSeatRing: function() {
      if (composerBar === null) return;
      try {
        composerBar.style.boxShadow = composerBarPrevShadow;
      } catch (error) {
      }
      composerBar = null;
      composerBarPrevShadow = "";
    },
    setComposerBar: function(energy, color) {
      var host = null;
      try {
        if (seat !== null && seat.el && typeof seat.el.closest === "function") {
          host = seat.el.closest("button");
        }
        if (!host) {
          var comp = composerOf();
          if (comp && typeof comp.querySelectorAll === "function") {
            var btns = comp.querySelectorAll('button[aria-haspopup="menu"]');
            var wanted = typeof seatLabels === "function" ? seatLabels() : null;
            for (var b = 0; btns && b < btns.length; b += 1) {
              var txt = btns[b] && typeof btns[b].textContent === "string" ? btns[b].textContent : "";
              if (!txt) continue;
              if (Array.isArray(wanted) && wanted.length > 0) {
                for (var w = 0; w < wanted.length; w += 1) {
                  if (wanted[w] && txt.indexOf(wanted[w]) >= 0) {
                    host = btns[b];
                    break;
                  }
                }
                if (host) break;
              }
            }
          }
        }
      } catch (error) {
        host = null;
      }
      if (host === null || !host.style) return;
      var e = typeof energy === "number" && isFinite(energy) ? Math.max(0, Math.min(1, energy)) : 0;
      if (e <= 0) {
        if (composerBar !== null && composerBar !== host) {
          try {
            composerBar.style.boxShadow = composerBarPrevShadow;
          } catch (error) {
          }
          composerBar = null;
          composerBarPrevShadow = "";
        }
        if (host === composerBar) this.restoreSeatRing();
        return;
      }
      if (composerBar !== host) {
        this.restoreSeatRing();
        composerBar = host;
        composerBarPrevShadow = host.style.boxShadow || "";
      }
      var ringColor = typeof color === "string" && color ? color : "rgb(168,85,247)";
      var shadow = seatRingShadow(e, ringColor);
      try {
        if (host.style.boxShadow !== shadow) host.style.boxShadow = shadow;
      } catch (error) {
      }
    },
    dispose: function() {
      disposed = true;
      try {
        if (composerBar !== null) composerBar.style.boxShadow = composerBarPrevShadow;
      } catch (error) {
      }
      composerBar = null;
      composerBarPrevShadow = "";
      if (unsubscribeObserver !== null) {
        try {
          unsubscribeObserver();
        } catch (error) {
        }
        unsubscribeObserver = null;
      }
      if (timer !== null) {
        try {
          win.clearInterval(timer);
        } catch (error) {
        }
        timer = null;
      }
      releaseSeat();
      detach();
    },
    host: function() {
      return current;
    }
  };
}
function starSlot(el, dot, index) {
  return {
    el,
    dot,
    index,
    rank: index,
    lap: 0,
    band: Math.min(3, Math.floor((PARTICLES[index].y - 8) / 21)),
    brightness: starBrightnessFor(index),
    visibility: 0,
    animations: null
  };
}
function paintStar(slot, glow) {
  var brightness = (slot.brightness * glow).toFixed(3);
  if (brightness !== slot.b) {
    slot.b = brightness;
    cssVariable(slot.dot, "--dsh-pui-ces-b", brightness);
    slot.dot.setAttribute("data-brightness", brightness);
  }
  var opacity = (slot.visibility * (0.7 + 0.3 * slot.brightness)).toFixed(3);
  if (slot.opacity !== opacity) {
    slot.opacity = opacity;
    slot.dot.style.opacity = opacity;
  }
}
function nextStarPass(parts, event) {
  if (!parts || event.animationName !== "dsh-pui-ces-star-sweep") return;
  var stars = parts.particles;
  var slot = stars.find(function(p) {
    return p.el === event.target;
  });
  if (!slot) return;
  var turn = slot.index + ++slot.lap * stars.length;
  if (parts.meteor && parts.starEnergy > 0 && slot.index === 0 && slot.lap % 3 === 1) {
    parts.meteor.style.top = 30 + 40 * starHash01(turn, 45) + "%";
    playStarEffect(parts.meteor, [
      { transform: "translateX(0%)", opacity: 0 },
      { transform: "translateX(-12%)", opacity: 1, offset: 0.12 },
      { transform: "translateX(-85%)", opacity: 1, offset: 0.85 },
      { transform: "translateX(-100%)", opacity: 0 }
    ], 780);
  }
  var population = [0, 0, 0, 0];
  for (var i = 0; i < stars.length; i++) population[stars[i].band] += 1 + stars[i].visibility;
  var first = (slot.band + 1 + Math.floor(starHash01(turn, 73) * 3)) % 4;
  var band = first;
  for (var j = 1; j < 4; j++) {
    var candidate = (first + j) % 4;
    if (candidate !== slot.band && population[candidate] < population[band]) band = candidate;
  }
  slot.band = band;
  slot.el.style.top = (8 + 21 * (band + starHash01(turn, 113))).toFixed(2) + "%";
  slot.brightness = (starBrightnessFor(slot.index) + starBrightnessFor(turn)) / 2;
  paintStar(slot, parts.starGlow);
  if (slot.visibility === 0) {
    var peer = stars[(slot.index + 1 + Math.floor(starHash01(turn, 97) * (stars.length - 1))) % stars.length];
    if (peer.visibility === 0) {
      var rank = slot.rank;
      slot.rank = peer.rank;
      peer.rank = rank;
    }
  }
}
function playStarEffect(el, keyframes, duration) {
  if (typeof el.animate !== "function") return;
  el.getAnimations().forEach(function(animation) {
    animation.cancel();
  });
  el.animate(keyframes, { duration, easing: "linear" });
}
function burstOnEntry(parts, previous, next, count) {
  if (!parts || !parts.burst || count < 2 || previous == null || previous === next || next !== count - 1) return;
  parts.burst.style.left = parts.starEnergy > 0 ? knobOffsetOf(parts.positionPct) : "";
  var sparks = parts.burst.children;
  for (var i = 0; i < sparks.length; i++) {
    var y = (i - 2) * 5;
    var x = -42 + Math.abs(i - 2) * 12;
    playStarEffect(sparks[i], [
      { transform: "translate(0,0) scale(.55)", opacity: 0 },
      { transform: "translate(" + x * 0.22 + "px," + y * 0.22 + "px) scale(1)", opacity: 1, offset: 0.1 },
      { transform: "translate(" + x * 0.76 + "px," + y * 0.76 + "px) scale(.88)", opacity: 0.95, offset: 0.48 },
      { transform: "translate(" + x + "px," + y + "px) scale(.38)", opacity: 0 }
    ], 520 - 16 * Math.abs(i - 2));
  }
}
function effectElement(parent, part, className) {
  var el = document.createElement("span");
  el.className = className;
  el.setAttribute("data-dsh-pui-ces-part", part);
  parent.appendChild(el);
  return el;
}
function syncParticleEffects(parts, settings) {
  var host = parts.effectsHost;
  function layer(host2, enabled, name, className, populate) {
    var el = host2.querySelector('[data-dsh-pui-ces-part="' + name + '"]');
    if (!enabled) {
      if (el) el.remove();
      return null;
    }
    if (!el) {
      el = effectElement(host2, name, className);
      if (populate) populate(el);
    }
    return el;
  }
  var field = layer(host, settings.effectDepth, "far-field", "dsh-pui-ces-far-field", function(field2) {
    for (var i = 0; i < 8; i++) {
      var star = effectElement(field2, "far-star", "dsh-pui-ces-far-star");
      var duration = starDurationFor(i);
      star.style.top = 8 + 83 * starHash01(i, 113) + "%";
      star.style.animationDuration = duration + "s";
      star.style.animationDelay = starDelayFor(i, duration) + "s";
    }
  });
  parts.farStars = field ? Array.from(field.children, function(el) {
    return { el, animations: null };
  }) : [];
  parts.meteor = layer(host, settings.effectMeteor, "meteor", "dsh-pui-ces-meteor");
  parts.burst = layer(parts.burstPlane, settings.effectBurst, "burst", "dsh-pui-ces-burst", function(burst) {
    for (var i = 0; i < 5; i++) burst.appendChild(document.createElement("i"));
  });
  parts.root.setAttribute("data-twinkle", settings.effectTwinkle ? "1" : "0");
}
function sliderParts(track, previous) {
  function one(name) {
    return track.querySelector('[data-dsh-pui-ces-part="' + name + '"]');
  }
  return {
    track,
    root: track.parentNode,
    visuals: one("visuals"),
    fill: one("fill"),
    knobMotion: one("knob-motion"),
    energy: one("energy"),
    stars: one("stars"),
    effectsHost: one("effects"),
    burstPlane: one("burst-plane"),
    ticks: track.querySelectorAll('[data-dsh-pui-ces-part="tick"]'),
    particles: Array.from(track.querySelectorAll('[data-dsh-pui-ces-part="star"]'), function(el, i) {
      var dot = el.querySelector('[data-dsh-pui-ces-part="particle"]');
      var prior = previous && previous.particles[i];
      return prior && prior.el === el && prior.dot === dot ? prior : starSlot(el, dot, i);
    })
  };
}
function cssVariable(el, key, value) {
  if (el.style.setProperty) el.style.setProperty(key, value);
  else el.style[key] = value;
}
function setStarRate(star, rate) {
  if (typeof star.el.getAnimations !== "function") return;
  if (!star.animations || !star.animations.length) star.animations = star.el.getAnimations();
  for (var i = 0; i < star.animations.length; i++) {
    var animation = star.animations[i];
    if (animation.playbackRate !== rate) animation.playbackRate = rate;
  }
}
function paintPosition(parts, pct, count, palette, time) {
  var energy = energyFor(pct);
  var energyChanged = parts.starEnergy === void 0 || parts.starEnergy > 0 !== energy > 0;
  parts.starEnergy = energy;
  var moved = parts.positionPct !== pct;
  if (moved) {
    var offset = knobOffsetOf(pct);
    parts.positionPct = pct;
    parts.knobMotion.style.transform = "translateX(" + pct * 100 + "%)";
    cssVariable(parts.visuals, "--dsh-pui-ces-fill-edge", offset);
    if (parts.burst && !parts.burst.style.left) cssVariable(parts.burstPlane, "--dsh-pui-ces-live-knob", offset);
    cssVariable(parts.root, "--dsh-pui-ces-energy", String(energy));
  }
  if (moved || parts.palette !== palette) {
    parts.palette = palette;
    parts.fill.style.backgroundImage = fillBackgroundFor(pct, palette);
  }
  if (energyChanged) parts.root.setAttribute("data-energy", energy > 0 ? "1" : "0");
  if (time !== void 0 && !energyChanged && time - parts.particlePaintAt < PARTICLE_UPDATE_MS) return;
  parts.particlePaintAt = time;
  parts.particlePct = pct;
  parts.stars.style.opacity = starLayerOpacityFor(pct).toFixed(3);
  var anchor = count > 1 ? pctFromIndex(1, count) : 0;
  var progress = anchor < 1 ? clamp01((pct - anchor) / (1 - anchor)) : pct;
  var glow = 0.45 + 0.55 * progress;
  parts.starGlow = glow;
  var rate = speedFor(pct);
  if (parts.farStars.length) {
    var t = clamp01((pct - ENERGY_END) / (1 - ENERGY_END));
    var farRate = rate * (0.32 + 0.28 * t * t * (3 - 2 * t));
    for (var k = 0; k < parts.farStars.length; k++) setStarRate(parts.farStars[k], farRate);
  }
  for (var i = 0; i < parts.particles.length; i++) {
    var p = parts.particles[i];
    p.visibility = clamp01((progress - p.rank / parts.particles.length) / 0.22);
    paintStar(p, glow);
    setStarRate(p, rate);
  }
}
function CodexEffortSlider(props) {
  var sessionId = typeof props.sessionId === "string" && props.sessionId.length > 0 ? props.sessionId : null;
  var locked = props.locked === true;
  var ctx = props.__ctx;
  var __slotWin = typeof window !== "undefined" ? window : null;
  if (!__cesDecided && __slotWin) {
    __cesDecided = true;
    if (__slotWin.__DSH_POWER_UI_EFFORT_OWNER__ == null) {
      __slotWin.__DSH_POWER_UI_EFFORT_OWNER__ = __cesOwnerToken;
      __cesIsOwner = true;
    }
  } else if (!__slotWin) {
    __cesDecided = true;
    __cesIsOwner = true;
  }
  if (__cesIsOwner) {
    import_react.default.useEffect(function() {
      return function() {
        if (typeof window !== "undefined" && window.__DSH_POWER_UI_EFFORT_OWNER__ === __cesOwnerToken) {
          window.__DSH_POWER_UI_EFFORT_OWNER__ = null;
        }
      };
    }, []);
  } else {
    return null;
  }
  var instanceRef = import_react.default.useRef(null);
  if (instanceRef.current === null) instanceRef.current = ++__cesInstanceSeq;
  var __cesInstanceId = instanceRef.current;
  var settings = readSettings();
  var palette = import_react.default.useMemo(
    function() {
      return paletteFor(settings);
    },
    [settings.startColor, settings.midColor, settings.endColor, settings.customPalette]
  );
  var effectiveReducedMotion = settings.motion === "quick";
  var settingsTick = import_react.default.useState(0);
  import_react.default.useEffect(function() {
    var bump = function() {
      settingsTick[1](function(n2) {
        return n2 + 1;
      });
    };
    var unsubStore = boundEffortStore ? boundEffortStore.subscribe(bump) : null;
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener(settingsEventName(), bump);
    }
    return function() {
      if (typeof unsubStore === "function") unsubStore();
      if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
        window.removeEventListener(settingsEventName(), bump);
      }
    };
  }, []);
  var buttonDownRef = import_react.default.useRef(false);
  var activePointerRef = import_react.default.useRef(null);
  var autoDragStartRef = import_react.default.useRef(null);
  var effectivePctRef = import_react.default.useRef(0);
  var holdFramesRef = import_react.default.useRef(0);
  var previewIdRef = import_react.default.useRef(null);
  var visualRef = import_react.default.useRef(null);
  var partsRef = import_react.default.useRef(null);
  var dragRectRef = import_react.default.useRef(null);
  var releaseGenRef = import_react.default.useRef(0);
  var lastValidIndexRef = import_react.default.useRef(0);
  var levelsRef = import_react.default.useRef([]);
  var endDragRef = import_react.default.useRef(null);
  var detentIndexRef = import_react.default.useRef(-1);
  import_react.default.useEffect(function() {
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return void 0;
    var stopDrag = function(event) {
      if (!ownsDrag(event)) return;
      buttonDownRef.current = false;
      if (draggingRef.current && typeof endDragRef.current === "function") endDragRef.current();
    };
    window.addEventListener("pointerup", stopDrag, true);
    window.addEventListener("pointercancel", cancelPointerDrag, true);
    return function() {
      window.removeEventListener("pointerup", stopDrag, true);
      window.removeEventListener("pointercancel", cancelPointerDrag, true);
    };
  }, []);
  var access = import_react.default.useMemo(
    function() {
      if (sessionId === null || !ctx) return null;
      return createDirectoryAccess(ctx, sessionId, {
        set: function(fn, delay) {
          return setTimeout(fn, delay);
        },
        clear: function(handle) {
          clearTimeout(handle);
        }
      });
    },
    [ctx, sessionId]
  );
  import_react.default.useEffect(function() {
    return function() {
      if (access !== null) access.dispose();
    };
  }, [access]);
  var subscribe = import_react.default.useCallback(
    function(onChange) {
      return access === null ? function() {
      } : access.subscribe(onChange);
    },
    [access]
  );
  var getSnapshot = import_react.default.useCallback(
    function() {
      return access === null ? EMPTY_SNAPSHOT : access.getSnapshot();
    },
    [access]
  );
  var state = import_react.default.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  var liveLevels = levelsOf(state);
  var liveLevelKey = state && state.current && typeof state.current.provider === "string" && typeof state.current.model === "string" ? state.current.provider + "\0" + state.current.model : null;
  var sessionCache = import_react.default.useMemo(function() {
    return { key: null, levels: [] };
  }, [sessionId]);
  var catalogLevels = resolveLevels(liveLevels, liveLevelKey, sessionCache);
  if (liveLevels.length) {
    sessionCache.defaultId = modelOf(state).reasoning.defaultEffort;
    sessionCache.provider = state.current.provider;
  }
  var effectiveId = effectiveEffortId(state);
  if (!effectiveId && catalogLevels.length) effectiveId = sessionCache.defaultId;
  var autoOption = catalogLevels.find(isAutoLevel);
  var autoMode = !!autoOption && effectiveId === autoOption.id;
  var levels = manualLevels(catalogLevels, sessionCache.provider, sessionCache.defaultId, effectiveId, settings.showOff);
  if (autoMode && !levels.length) levels = [autoOption];
  var scope = sessionId + "\0" + (liveLevelKey || sessionCache.key || "");
  var scopeRef = import_react.default.useRef(scope);
  scopeRef.current = scope;
  var levelsCacheUsed = liveLevels.length === 0 && levels.length > 0;
  if (levelsCacheUsed !== __levelsCacheHit) {
    __levelsCacheHit = levelsCacheUsed;
    tracePush({ k: "levels-cache", hit: levelsCacheUsed, n: levels.length, emptyLive: liveLevels.length === 0 });
  }
  var committedIndex = indexOfLevel(levels, effectiveId);
  var levelCount = levels.length;
  var previous = sessionCache.previousEffort;
  var carryIndex = -1;
  if (settings.carryEffort && !locked && !autoMode && previous && previous.key !== liveLevelKey && liveLevels.length && levelCount && state.routable !== false && (state.status === "ready" || state.status === "selecting") && (!effectiveId || effectiveId === sessionCache.defaultId)) {
    carryIndex = carriedLevelIndex(previous, levels);
  }
  var draftRef = import_react.default.useRef(null);
  var optimisticState = import_react.default.useState(null);
  var optimistic = optimisticState[0];
  var setOptimistic = optimisticState[1];
  var errorState = import_react.default.useState(null);
  var errorText_ = errorState[0];
  var setError = errorState[1];
  var busyState = import_react.default.useState(false);
  var busy = busyState[0];
  var setBusy = busyState[1];
  var hostState = import_react.default.useState(null);
  var host = hostState[0];
  var setHost = hostState[1];
  var anchorRef = import_react.default.useRef(null);
  var trackRef = import_react.default.useRef(null);
  var optimisticIdRef = import_react.default.useRef(null);
  var pending = import_react.default.useMemo(function() {
    return { timer: null, inFlight: false, queued: null, safetyTimer: null, active: true };
  }, [access, scope, autoMode]);
  var draggingRef = import_react.default.useRef(false);
  var levelCountRef = import_react.default.useRef(0);
  var seatNamesRef = import_react.default.useRef([]);
  var bridgeRef = import_react.default.useRef(null);
  levelCountRef.current = levelCount;
  levelsRef.current = levels;
  endDragRef.current = endDrag;
  import_react.default.useEffect(function() {
    if (sessionId === null || !ctx) return void 0;
    var bridge = createMenuBridge({
      doc: typeof document === "undefined" ? null : document,
      win: typeof window === "undefined" ? null : window,
      anchor: function() {
        return anchorRef.current;
      },
      active: function() {
        return levelCountRef.current > 0;
      },
      onChange: function(next) {
        setHost(next);
      },
      onRebind: function() {
        var draft = draftRef.current;
        paintLevel(draft ? draft.pct : effectivePctRef.current, draft ? draft.index : visualRef.current.effectiveIndex);
      },
      // 收起态那一行显示的档位名（官方 trigger 里的文字就是它）；给全部名字更抗"官方还没重渲染"
      seatLabels: function() {
        return seatNamesRef.current;
      }
    });
    if (bridge === null) return void 0;
    bridgeRef.current = bridge;
    bridge.start();
    return function() {
      bridgeRef.current = null;
      bridge.dispose();
    };
  }, [ctx, sessionId]);
  import_react.default.useEffect(function() {
    if (bridgeRef.current !== null) bridgeRef.current.scan();
  }, [levels.length, scope, autoMode]);
  var optimisticId = optimistic !== null && optimistic.scope === scope ? optimistic.id : null;
  var optimisticIndex = optimisticId === null ? -1 : indexOfLevel(levels, optimisticId);
  if (committedIndex >= 0) lastValidIndexRef.current = committedIndex;
  var midIndex = Math.max(0, Math.min(Math.max(0, levelCount - 1), Math.floor((levelCount - 1) / 2)));
  var lastIdx = lastValidIndexRef.current;
  var fallbackIndex = typeof lastIdx === "number" && lastIdx >= 0 && lastIdx < levelCount ? lastIdx : midIndex;
  var effectiveIndex = committedIndex >= 0 ? committedIndex : fallbackIndex;
  if (carryIndex >= 0) effectiveIndex = carryIndex;
  if (optimisticIndex >= 0) effectiveIndex = optimisticIndex;
  var effectivePct = pctFromIndex(effectiveIndex, levelCount);
  effectivePctRef.current = effectivePct;
  var seatNames = [];
  for (var n = 0; n < catalogLevels.length; n += 1) {
    seatNames.push(catalogLevels[n].name);
  }
  seatNamesRef.current = seatNames;
  var useLayoutEffect3 = import_react.default.useLayoutEffect || import_react.default.useEffect;
  var seatWidthLabels = host && !autoMode && levelCount > 1 ? levels.map(function(level) {
    return level.name;
  }).join("\n") : null;
  useLayoutEffect3(function() {
    if (bridgeRef.current) bridgeRef.current.setSeatLevels(seatWidthLabels);
  }, [host, seatWidthLabels]);
  visualRef.current = {
    host,
    palette,
    settings,
    pending,
    effectiveIndex,
    autoLevel: autoMode ? autoOption : null
  };
  function paintLevel(pct, index) {
    var view = visualRef.current;
    var label = view.autoLevel || levelsRef.current[index];
    if (!label) return;
    var energy = energyFor(pct);
    var colorPct = view.palette && !view.autoLevel ? pctFromIndex(index, levelsRef.current.length) : pct;
    var colors = levelColorsFor(colorPct, label, view.palette);
    var color = colors.text;
    var preview = draggingRef.current || view.pending.timer !== null;
    var target = view.host;
    if (target) {
      target.row.style.boxShadow = energy > 0 ? "inset 0 0 0 1px rgba(" + colors.glow + "," + (0.16 + 0.34 * energy).toFixed(2) + ")" : "";
      if (target.value) {
        target.value.style.color = color;
        setEffortText(target.value, label.name, preview);
      }
    }
    var bridge = bridgeRef.current;
    if (bridge) {
      bridge.setSeatColor(color);
      bridge.setSeatEffort(label.name, preview);
      bridge.setComposerBar(view.settings.composerBar ? energy : 0, color);
    }
    var parts = partsRef.current;
    if (parts && parts.glow !== colors.glow) {
      cssVariable(parts.root, "--dsh-pui-ces-glow", colors.glow);
      parts.glow = colors.glow;
    }
    if (!parts) return;
    var valueNow = view.autoLevel ? Math.round(pct * 100) : index;
    if (parts.valueNow !== valueNow) {
      parts.track.setAttribute("aria-valuenow", String(valueNow));
      parts.valueNow = valueNow;
    }
    if (parts.index === index && parts.label === label.name) return;
    parts.index = index;
    parts.label = label.name;
    parts.track.setAttribute("aria-valuetext", label.name);
    parts.track.setAttribute("title", view.autoLevel ? effortT("effort.title.auto", { name: label.name }) : effortT("effort.title.manual", { name: label.name }));
    for (var i = 0; i < parts.ticks.length; i++) parts.ticks[i].setAttribute("data-on", i <= index ? "1" : "0");
  }
  function draw(pct, index, time) {
    if (partsRef.current) paintPosition(partsRef.current, pct, levelsRef.current.length, visualRef.current.palette, time);
    paintLevel(pct, index);
  }
  useLayoutEffect3(function() {
    return cancelMotion;
  }, [scope, host, locked, autoMode, levelCount]);
  useLayoutEffect3(function() {
    if (pending.timer !== null && (locked || autoMode || !settings.wheelTrack || levelCount < 2)) {
      cancelWheel();
      cancelMotion();
    }
    var track = host && levelCount > 0 ? trackRef.current : null;
    partsRef.current = track ? sliderParts(track, partsRef.current) : null;
    if (partsRef.current) syncParticleEffects(partsRef.current, settings);
    var current = draftRef.current;
    draw(current ? current.pct : effectivePct, current ? current.index : effectiveIndex);
  });
  import_react.default.useEffect(function() {
    if (optimisticId !== null && effectiveId === optimisticId) setOptimistic(null);
  }, [effectiveId, optimisticId]);
  import_react.default.useEffect(function() {
    if (optimisticId === null) return void 0;
    var handle = setTimeout(function() {
      if (isCurrentCommit() && optimisticIdRef.current === optimisticId) {
        if (!draggingRef.current && pending.queued === null && pending.timer === null) cancelMotion();
        optimisticIdRef.current = null;
        setOptimistic(null);
        setError(effortT("effort.err.timeout"));
      }
    }, COMMIT_DEADLINE_MS);
    return function() {
      clearTimeout(handle);
    };
  }, [optimisticId, pending]);
  useLayoutEffect3(function() {
    pending.active = true;
    optimisticIdRef.current = null;
    setBusy(false);
    setError(null);
    setOptimistic(null);
    return function() {
      pending.active = false;
      clearTimeout(pending.timer);
      clearTimeout(pending.safetyTimer);
      pending.queued = null;
    };
  }, [pending]);
  useLayoutEffect3(function() {
    if (!liveLevelKey || state.pending || state.status !== "ready" || state.routable === false) return;
    if (currentState() !== state) return;
    if (!liveLevels.length) {
      var model = modelOf(state);
      if (model && !model.reasoning) sessionCache.previousEffort = null;
      return;
    }
    var level = levels[committedIndex];
    sessionCache.previousEffort = !autoMode && level ? {
      key: liveLevelKey,
      id: level.id,
      name: level.name,
      index: committedIndex,
      count: levelCount
    } : null;
    if (carryIndex >= 0 && carryIndex !== committedIndex) requestCommit(levels[carryIndex].id, true);
  }, [state, sessionCache, carryIndex, levelCount]);
  function isCurrentCommit() {
    return pending.active && scopeRef.current === scope;
  }
  function currentState() {
    return access === null ? EMPTY_SNAPSHOT : access.getSnapshot();
  }
  function flush() {
    if (!isCurrentCommit()) return;
    var levelId = pending.queued;
    pending.queued = null;
    if (pending.safetyTimer !== null) {
      clearTimeout(pending.safetyTimer);
      pending.safetyTimer = null;
    }
    tracePush({ k: "flush", id: levelId });
    if (levelId === null || levelId === void 0 || access === null) return;
    var snapshot = currentState();
    var current = snapshot && snapshot.current;
    if (!current || typeof current.provider !== "string" || typeof current.model !== "string") {
      setError(effortT("effort.err.notReady"));
      return;
    }
    var selectedId = effectiveEffortId(snapshot);
    var latestAuto = levelsOf(snapshot).find(isAutoLevel) || autoOption;
    if (autoMode || latestAuto && selectedId === latestAuto.id) return;
    if (selectedId === levelId) {
      tracePush({ k: "flush-skip", id: levelId, why: "dedupe" });
      return;
    }
    if (scope !== sessionId + "\0" + current.provider + "\0" + current.model) return;
    var directory = access.directory();
    if (directory === null || typeof directory.select !== "function") {
      setError(effortT("effort.err.unavailable"));
      return;
    }
    pending.inFlight = true;
    optimisticIdRef.current = levelId;
    setOptimistic({ id: levelId, scope });
    setError(null);
    setBusy(true);
    var result;
    try {
      result = directory.select({
        provider: current.provider,
        model: current.model,
        reasoningEffort: levelId
      });
    } catch (error) {
      result = Promise.reject(error);
    }
    Promise.resolve(result).then(
      function(outcome) {
        if (!isCurrentCommit()) return;
        pending.inFlight = false;
        tracePush({ k: outcome && outcome.ok === false ? "commit-fail" : "commit-ok" });
        if (outcome && outcome.ok === false) {
          if (!draggingRef.current && pending.queued === null && pending.timer === null) cancelMotion();
          optimisticIdRef.current = null;
          setOptimistic(null);
          setError(errorText(outcome.error));
        }
      },
      function(error) {
        if (!isCurrentCommit()) return;
        if (!draggingRef.current && pending.queued === null && pending.timer === null) cancelMotion();
        pending.inFlight = false;
        optimisticIdRef.current = null;
        setOptimistic(null);
        setError(errorText(error));
      }
    ).then(function() {
      if (!isCurrentCommit()) return;
      setBusy(false);
      tracePush({ k: "commit-settle", inFlight: pending.inFlight, queued: pending.queued });
      if (pending.queued !== null) flush();
    });
  }
  function requestCommit(levelId, immediate) {
    if (autoMode || levelId === null || levelId === void 0) return;
    if (!isCurrentCommit()) return;
    cancelWheel();
    if (!immediate) {
      pending.queued = null;
      pending.timer = setTimeout(function() {
        pending.timer = null;
        if (isCurrentCommit() && indexOfLevel(levelsRef.current, levelId) >= 0) requestCommit(levelId, true);
      }, COMMIT_THROTTLE_MS);
      return;
    }
    var snapshot = currentState();
    if (effectiveEffortId(snapshot) === levelId && pending.queued === null && !pending.inFlight) return;
    pending.queued = levelId;
    tracePush({ k: "req", id: levelId, imm: immediate === true, inFlight: pending.inFlight, queued: pending.queued });
    if (pending.inFlight) {
      if (pending.safetyTimer === null) {
        var armSafety = function() {
          pending.safetyTimer = setTimeout(function() {
            pending.safetyTimer = null;
            if (pending.queued === null) return;
            if (pending.inFlight) {
              armSafety();
              return;
            }
            tracePush({ k: "safety-flush", id: pending.queued });
            flush();
          }, 50);
        };
        armSafety();
      }
      return;
    }
    flush();
  }
  function cancelWheel() {
    if (pending.timer === null) return;
    clearTimeout(pending.timer);
    pending.timer = null;
  }
  var motionRef = import_react.default.useRef(null);
  var frameRef = import_react.default.useRef(null);
  var lastTsRef = import_react.default.useRef(0);
  var lastPtrPctRef = import_react.default.useRef(null);
  var lastPointerAtRef = import_react.default.useRef(0);
  var snapIndexRef = import_react.default.useRef(null);
  function motionParams() {
    return motionParamsForMode();
  }
  function ensureMotion() {
    if (motionRef.current === null) {
      var x0 = draftRef.current !== null && typeof draftRef.current.pct === "number" ? draftRef.current.pct : effectivePctRef.current;
      motionRef.current = { x: x0, v: 0, a: 0, target: x0, vPtr: 0 };
    }
    return motionRef.current;
  }
  function publishMotion(m, frameMs, settled) {
    var count = levelsRef.current.length;
    var idx = draggingRef.current ? indexOfLevel(levelsRef.current, previewIdRef.current) : snapIndexRef.current;
    if (idx === null || idx < 0) idx = indexFromPct(m.x, count);
    var prev = draftRef.current;
    if (prev && prev.pct === m.x && prev.index === idx) {
      var parts = partsRef.current;
      if (settled && parts && parts.particlePct !== m.x) paintPosition(parts, m.x, count, visualRef.current.palette);
      return;
    }
    burstOnEntry(partsRef.current, prev ? prev.index : visualRef.current.effectiveIndex, idx, count);
    draftRef.current = { pct: m.x, index: idx };
    var paintAt = nowMs();
    draw(m.x, idx, settled ? void 0 : paintAt);
    tracePush({
      k: "s",
      inst: __cesInstanceId,
      shown: m.x,
      eff: effectivePctRef.current,
      frameMs: frameMs === void 0 ? void 0 : Math.round(frameMs * 10) / 10,
      paintMs: Math.round((nowMs() - paintAt) * 100) / 100,
      w: dragRectRef.current ? Math.round(dragRectRef.current.width) : -1
    });
  }
  import_react.default.useEffect(function() {
    var m = motionRef.current;
    if (m === null) return;
    if (draftRef.current !== null) return;
    m.x = effectivePct;
    m.v = 0;
    m.a = 0;
    m.target = effectivePct;
    m.vPtr = 0;
  }, [effectivePct]);
  function startFrames() {
    if (frameRef.current !== null) return;
    lastTsRef.current = nowMs();
    var generation = releaseGenRef.current;
    var step = function(ts) {
      if (generation !== releaseGenRef.current || !motionRef.current) return;
      var m = motionRef.current;
      var p = motionParams();
      var frameMs = ts - lastTsRef.current;
      var dt = Math.min(MAX_FRAME_DT, Math.max(1e-3, frameMs / 1e3));
      lastTsRef.current = ts;
      m.vPtr = decayPointerSpeed(m.vPtr, (ts - lastPointerAtRef.current) / 1e3, POINTER_STALE_S, POINTER_SPEED_TAU);
      motionStep(m, dt, p);
      var settled = motionSettled(m, p);
      if (settled) {
        m.x = m.target;
        m.v = 0;
        m.a = 0;
        if (!draggingRef.current && visualRef.current.autoLevel) {
          publishMotion(m, frameMs, true);
          frameRef.current = null;
          return;
        }
        if (!draggingRef.current && (Math.abs(effectivePctRef.current - m.target) <= 1e-3 || holdFramesRef.current++ >= 45)) {
          frameRef.current = null;
          snapIndexRef.current = null;
          draftRef.current = null;
          m.target = m.x = effectivePctRef.current;
          draw(m.x, visualRef.current.effectiveIndex);
          return;
        }
      }
      publishMotion(m, frameMs, settled);
      frameRef.current = scheduleFrame(step);
    };
    frameRef.current = scheduleFrame(step);
  }
  function pctAt(clientX) {
    var track = trackRef.current;
    if (!track || typeof track.getBoundingClientRect !== "function") return null;
    var rect = dragRectRef.current || (dragRectRef.current = track.getBoundingClientRect());
    var usable = rect.width - KNOB_RADIUS * 2;
    return usable > 0 ? clamp01((clientX - rect.left - KNOB_RADIUS) / usable) : null;
  }
  function swallow(event) {
    if (event && typeof event.stopPropagation === "function") event.stopPropagation();
  }
  function moveTo(clientX) {
    if (levelCount === 0) return;
    var pct = pctAt(clientX);
    if (pct === null) return;
    var m = ensureMotion();
    var now = nowMs();
    var dtPtr = (now - lastPointerAtRef.current) / 1e3;
    if (lastPtrPctRef.current !== null && dtPtr > 1e-3) {
      var raw = (pct - lastPtrPctRef.current) / dtPtr;
      m.vPtr = m.vPtr * (1 - POINTER_SPEED_EMA) + clampAbs(raw, MOTION.vmax) * POINTER_SPEED_EMA;
    }
    lastPtrPctRef.current = pct;
    lastPointerAtRef.current = now;
    m.snap = null;
    var mode = motionMode();
    var fastMode = !autoMode && mode === "fast";
    if (fastMode) {
      var pos = pct * Math.max(1, levelCount - 1);
      var curDetent = detentIndexRef.current;
      if (!(curDetent >= 0)) curDetent = indexFromPct(m.target, levelCount);
      curDetent = detentTargetIndex(pos, curDetent, levelCount, DETENT_THIRD);
      detentIndexRef.current = curDetent;
      m.target = pctFromIndex(curDetent, levelCount);
    } else {
      m.target = pct;
    }
    var idx = fastMode ? detentIndexRef.current : indexFromPct(pct, levelCount);
    if (!autoMode && mode === "smooth") m.target = pctFromIndex(idx, levelCount);
    previewIdRef.current = levels[idx].id;
    publishMotion(m);
    startFrames();
  }
  function endDrag() {
    tracePush({ k: "endDrag-enter", inst: __cesInstanceId, dragging: draggingRef.current, buttonDown: buttonDownRef.current });
    if (!draggingRef.current) return;
    draggingRef.current = false;
    activePointerRef.current = null;
    autoDragStartRef.current = null;
    buttonDownRef.current = false;
    var m = ensureMotion();
    var levelCountNow = levelCountRef.current;
    var levelsNow = levelsRef.current;
    if (!(levelCountNow > 0) || !levelsNow || levelsNow.length < levelCountNow) {
      tracePush({ k: "release-abort", why: "levelCount=0", mTarget: Math.round(m.target * 1e4) / 1e4 });
      cancelMotion();
      return;
    }
    var idx = indexOfLevel(levelsNow, previewIdRef.current);
    if (idx < 0) {
      cancelMotion();
      return;
    }
    snapIndexRef.current = idx;
    m.vPtr = 0;
    if (!autoMode) {
      snapOnRelease(m, pctFromIndex(idx, levelCountNow), motionMode());
      if (m.snap) lastTsRef.current = nowMs();
    }
    dragRectRef.current = null;
    paintLevel(m.x, idx);
    if (!autoMode) requestCommit(levelsNow[idx].id, true);
    tracePush({ k: "release", idx, x: m.x, target: m.target });
    publishMotion(m);
    startFrames();
  }
  function ownsDrag(event) {
    return draggingRef.current && (event.pointerId === void 0 || event.pointerId === activePointerRef.current);
  }
  function cancelPointerDrag(event) {
    if (!ownsDrag(event)) return;
    var previous2 = autoDragStartRef.current;
    cancelMotion();
    draftRef.current = previous2;
    draw(previous2 ? previous2.pct : effectivePctRef.current, previous2 ? previous2.index : visualRef.current.effectiveIndex);
  }
  function onTrackPointerDown(event) {
    if (locked || draggingRef.current || levelCount === 0 || event.button !== void 0 && event.button !== 0) return;
    swallow(event);
    cancelWheel();
    activePointerRef.current = event.pointerId;
    autoDragStartRef.current = autoMode ? draftRef.current : null;
    draggingRef.current = true;
    buttonDownRef.current = true;
    previewIdRef.current = null;
    dragRectRef.current = null;
    detentIndexRef.current = -1;
    if (motionMode() === "fast") {
      var p0 = pctAt(event.clientX);
      if (p0 !== null && levelCount > 0) detentIndexRef.current = indexFromPct(p0, levelCount);
    }
    holdFramesRef.current = 0;
    snapIndexRef.current = null;
    try {
      if (event.currentTarget && typeof event.currentTarget.setPointerCapture === "function" && event.pointerId !== void 0) {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    } catch (error) {
    }
    lastPtrPctRef.current = null;
    moveTo(event.clientX);
  }
  function onTrackPointerMove(event) {
    if (!ownsDrag(event)) return;
    if (event && event.buttons === 0 && buttonDownRef.current !== true) return;
    swallow(event);
    moveTo(event.clientX);
  }
  function onKeyDown(event) {
    if (locked || levelCount === 0) return;
    var key = event.key;
    var count = autoMode ? 11 : levelCount;
    var index = draftRef.current !== null ? draftRef.current.index : effectiveIndex;
    if (autoMode) index = indexFromPct(ensureMotion().target, count);
    var next = null;
    if (key === "ArrowLeft" || key === "ArrowDown") next = Math.max(0, index - 1);
    else if (key === "ArrowRight" || key === "ArrowUp") next = Math.min(count - 1, index + 1);
    else if (key === "Home") next = 0;
    else if (key === "End") next = count - 1;
    else return;
    swallow(event);
    if (typeof event.preventDefault === "function") event.preventDefault();
    moveByStep(next, count, true);
  }
  function moveByStep(next, count, immediate) {
    var m = ensureMotion();
    holdFramesRef.current = 0;
    var targetPct = pctFromIndex(next, count);
    m.snap = null;
    snapIndexRef.current = autoMode ? indexFromPct(targetPct, levelCount) : next;
    m.target = targetPct;
    m.vPtr = 0;
    if (!immediate && !autoMode) requestCommit(levels[next].id, false);
    else cancelWheel();
    publishMotion(m);
    startFrames();
    if (immediate && !autoMode) requestCommit(levels[next].id, true);
  }
  var wheelGesture = import_react.default.useMemo(
    function() {
      return {};
    },
    [scope, host, locked, autoMode, levelCount, settings.wheelTrack]
  );
  useLayoutEffect3(function() {
    var node = trackRef.current;
    if (!host || !node || locked || autoMode || !settings.wheelTrack || levelCount < 2) return;
    function onWheel(event) {
      if (draggingRef.current || !isCurrentCommit() || !document.body.contains(node)) return;
      var step = wheelStep(event, wheelGesture, nowMs());
      if (!step) return;
      var index = draftRef.current ? draftRef.current.index : effectiveIndex;
      var next = index + step;
      if (next >= 0 && next < levelCount) moveByStep(next, levelCount, false);
    }
    node.addEventListener("wheel", onWheel, { passive: false });
    return function() {
      node.removeEventListener("wheel", onWheel);
    };
  }, [host, locked, autoMode, settings.wheelTrack, levelCount, wheelGesture, effectiveIndex]);
  function cancelMotion() {
    activePointerRef.current = null;
    autoDragStartRef.current = null;
    var target = visualRef.current.host;
    if (target) clearEffortPreview(target.value);
    var bridge = bridgeRef.current;
    if (bridge) bridge.clearSeatPreview();
    releaseGenRef.current++;
    cancelFrame(frameRef.current);
    frameRef.current = null;
    motionRef.current = null;
    draftRef.current = null;
    previewIdRef.current = null;
    snapIndexRef.current = null;
    dragRectRef.current = null;
    draggingRef.current = buttonDownRef.current = false;
    holdFramesRef.current = 0;
  }
  import_react.default.useEffect(function() {
    if (!host || !window.addEventListener) return;
    var invalidate = function() {
      dragRectRef.current = null;
    };
    window.addEventListener("resize", invalidate);
    window.addEventListener("scroll", invalidate, true);
    var observer = typeof ResizeObserver === "function" && trackRef.current ? new ResizeObserver(invalidate) : null;
    if (observer) observer.observe(trackRef.current);
    return function() {
      window.removeEventListener("resize", invalidate);
      window.removeEventListener("scroll", invalidate, true);
      if (observer) observer.disconnect();
    };
  }, [host, levelCount > 0]);
  var tickNodes = levels.map(function(level, t) {
    return import_react.default.createElement("span", {
      key: level.id,
      className: "dsh-pui-ces-tick",
      "data-dsh-pui-ces-part": "tick",
      style: { left: knobOffsetOf(pctFromIndex(t, levelCount)) }
    });
  });
  var particleNodes = PARTICLES.map(function(p, i) {
    var duration = starDurationFor(i);
    return import_react.default.createElement(
      "span",
      {
        key: i,
        className: i % 3 === 0 ? "dsh-pui-ces-star dsh-pui-ces-glint" : "dsh-pui-ces-star",
        "data-dsh-pui-ces-part": "star",
        style: {
          top: p.y + "%",
          animationDuration: duration.toFixed(3) + "s",
          animationDelay: starDelayFor(i, duration).toFixed(3) + "s",
          "--dsh-pui-ces-glint-period": 1.7 + 1.4 * starHash01(i, 47) + "s",
          "--dsh-pui-ces-glint-delay": -3 * starHash01(i, 79) + "s"
        }
      },
      import_react.default.createElement("span", {
        className: "dsh-pui-ces-star__dot",
        "data-dsh-pui-ces-part": "particle",
        "data-symbol": settings.particleShape === "glyph" ? settings.particleGlyph : void 0
      })
    );
  });
  var ui = null;
  if (host !== null && host.container && levels.length > 0) {
    ui = import_react_dom.default.createPortal(
      import_react.default.createElement(
        "div",
        {
          className: "dsh-pui-ces-slider-root",
          "data-dsh-pui-ces-part": "root",
          "data-motion": settings.motion === "smooth" ? "smooth" : effectiveReducedMotion ? "concise" : "full",
          "data-reached-ticks": settings.reachedTicks,
          "data-shape": settings.particleShape,
          "data-busy": busy ? "1" : "0"
        },
        levelCount > 0 && import_react.default.createElement(
          "div",
          {
            ref: trackRef,
            className: "dsh-pui-ces-track",
            "data-dsh-pui-ces-part": "track",
            role: "slider",
            tabIndex: locked ? -1 : 0,
            "aria-label": autoMode ? effortT("effort.aria.auto") : effortT("effort.aria.manual"),
            "aria-valuemin": 0,
            "aria-valuemax": autoMode ? 100 : Math.max(0, levelCount - 1),
            "aria-disabled": locked ? "true" : void 0,
            onPointerDown: onTrackPointerDown,
            onPointerMove: onTrackPointerMove,
            onPointerUp: function(event) {
              if (ownsDrag(event)) endDrag();
            },
            onPointerCancel: cancelPointerDrag,
            onLostPointerCapture: cancelPointerDrag,
            onKeyDown,
            onClick: swallow
          },
          import_react.default.createElement(
            "div",
            { className: "dsh-pui-ces-visuals", "data-dsh-pui-ces-part": "visuals" },
            import_react.default.createElement("div", { className: "dsh-pui-ces-fill", "data-dsh-pui-ces-part": "fill" }),
            import_react.default.createElement(
              "div",
              {
                className: "dsh-pui-ces-energy",
                "data-dsh-pui-ces-part": "energy",
                style: palette ? { backgroundImage: "linear-gradient(90deg," + settings.startColor + "," + settings.midColor + "," + settings.endColor + ")" } : void 0
              },
              import_react.default.createElement("div", { className: "dsh-pui-ces-energy__sweep", "data-dsh-pui-ces-part": "sweep" })
            ),
            // 星星独立于星云淡入，保留高档位星点的亮度。
            import_react.default.createElement(
              "div",
              {
                className: "dsh-pui-ces-stars",
                "data-dsh-pui-ces-part": "stars",
                onAnimationIteration: function(event) {
                  nextStarPass(partsRef.current, event);
                }
              },
              import_react.default.createElement("span", { className: "dsh-pui-ces-effects", "data-dsh-pui-ces-part": "effects", "aria-hidden": "true" }),
              particleNodes
            )
          ),
          tickNodes,
          import_react.default.createElement("span", { className: "dsh-pui-ces-burst-plane", "data-dsh-pui-ces-part": "burst-plane", "aria-hidden": "true" }),
          import_react.default.createElement(
            "div",
            { className: "dsh-pui-ces-knob-motion", "data-dsh-pui-ces-part": "knob-motion" },
            import_react.default.createElement("div", { className: "dsh-pui-ces-knob", "data-dsh-pui-ces-part": "knob" })
          )
        ),
        errorText_ !== null ? import_react.default.createElement("div", { className: "dsh-pui-ces-error", "data-dsh-pui-ces-part": "error", role: "status" }, errorText_) : null
      ),
      host.container
    );
  }
  return import_react.default.createElement("span", {
    ref: anchorRef,
    hidden: true,
    "data-dsh-pui-ces-part": "anchor",
    "aria-hidden": "true"
  }, ui);
}
var inject = ["slots", "sessions", "modelDirectories", "remote", "remote.session"];
function apply(ctx, store) {
  if (store) bindEffortStore(store);
  installStyles();
  var off = null;
  try {
    off = ctx.slots.inject(SLOT_NAME, function() {
      return ctx.slots.register(
        {
          name: SLOT_NAME,
          id: ENTRY_ID,
          order: ENTRY_ORDER,
          label: function() {
            return effortT("effort.slot.label");
          },
          // 会话 id 的第二条来路（标准 props 一般已经带了；两条都走 props.sessionId）。
          inject: function(sessionId) {
            return { sessionId };
          }
        },
        function SlotComponent(props) {
          return import_react.default.createElement(CodexEffortSlider, Object.assign({}, props, { __ctx: ctx }));
        }
      );
    });
  } catch (error) {
    try {
      console.error("[dsh-power-ui] effort slider slot registration failed:", error);
    } catch (e) {
    }
  }
  return function() {
    try {
      if (typeof off === "function") off();
    } catch (e) {
    }
    uninstallStyles();
  };
}
effortExports.apply = apply;
effortExports.inject = inject;
effortExports.__internals = {
  CSS: CSS2,
  SLOT_NAME,
  ENTRY_ID,
  PARTICLES,
  ROW_PADDING_BLOCK,
  EFFORT_ROW_LABELS,
  CodexEffortSlider,
  createMenuBridge,
  findEffortRow,
  firstSpanText,
  levelsOf,
  resolveLevels,
  modelOf,
  effectiveEffortId,
  indexOfLevel,
  indexFromPct,
  pctFromIndex,
  detentTargetIndex,
  DETENT_THIRD,
  energyFor,
  speedFor,
  particleCountFor,
  starCountFor,
  starLayerOpacityFor,
  starBrightnessFor,
  starDurationFor,
  starDelayFor,
  starHash01,
  STARFIELD_DURATION_MEAN,
  STARFIELD_DURATION_FIXED,
  STARFIELD_DURATION_SPREAD,
  STARFIELD_MIN,
  GOLDEN_RATIO,
  MAX_SPEED_FACTOR,
  readSettings,
  writeSettings,
  normalizeSettings: normalizeSettings2,
  schemaDefaults,
  motionMode,
  motionParamsForMode,
  tracePush,
  dumpTrace,
  traceClear,
  bindEffortStore,
  SETTINGS_SCHEMA,
  SETTINGS_VERSION,
  SETTINGS_EVENT,
  MIN_HEIGHT_SLOTS,
  fillColorFor,
  fillBackgroundFor,
  valueColorFor,
  isOffLevel,
  findValueElement,
  findSeatEffort,
  knobOffsetOf,
  KNOB_RADIUS,
  KNOB_SIZE,
  TRACK_HEIGHT,
  BASE_SPEEDUP,
  ENERGY_START,
  ENERGY_END,
  clamp01,
  installStyles,
  uninstallStyles,
  // ── 连续运动引擎（导出是为了让测试能注入固定 dt 精确断言）──
  MOTION,
  MOTION_REDUCED,
  MOTION_FAST,
  RELEASE_PROJECT_S,
  POINTER_SPEED_EMA,
  POINTER_STALE_S,
  POINTER_SPEED_TAU,
  motionStep,
  motionSettled,
  snapOnRelease,
  wheelStep,
  decayPointerSpeed,
  releaseIndexFor,
  clampAbs
};
var applyEffortSlider = effortExports.apply;
var effortSliderInject = effortExports.inject;
var effortSliderInternals = effortExports.__internals;
var bindEffortSliderStore = bindEffortStore;

// src/client/components/ComposerBeam.tsx
var import_react2 = __toESM(require("react"), 1);

// src/client/react-portal.ts
var ReactDOMNs = __toESM(require("react-dom"), 1);
var ReactDOMClientNs = __toESM(require("react-dom/client"), 1);
function renderPortal(node, container) {
  const ns = ReactDOMNs;
  const fn = ns.createPortal ?? ns.default?.createPortal;
  return typeof fn === "function" ? fn(node, container) : null;
}
function mountReactRoot(container) {
  const ns = ReactDOMClientNs;
  const fn = ns.createRoot ?? ns.default?.createRoot;
  return typeof fn === "function" ? fn(container) : null;
}

// src/shared/palettes.ts
var BEAM_PALETTE_HEX = Object.freeze({
  gemini: Object.freeze(["#4285F4", "#9B72CB", "#EB4335", "#FA8C33", "#FABC05", "#34A853"]),
  aurora: Object.freeze(["#29E09E", "#26BDFA", "#7561FA", "#DB70FA"]),
  colorful: Object.freeze(["#33D170", "#2E94F2", "#AD57F2", "#FA57A3", "#FA9E38"]),
  neon: Object.freeze(["#00D6FA", "#4766FF", "#D133FA", "#FA3394"])
});
var BEAM_PALETTE_GL = Object.freeze({
  gemini: Object.freeze([
    [0.26, 0.52, 0.96, 1],
    [0.61, 0.45, 0.8, 1],
    [0.92, 0.26, 0.21, 1],
    [0.98, 0.55, 0.2, 1],
    [0.98, 0.74, 0.02, 1],
    [0.2, 0.66, 0.33, 1]
  ]),
  aurora: Object.freeze([
    [0.16, 0.88, 0.62, 1],
    [0.15, 0.74, 0.98, 1],
    [0.46, 0.38, 0.98, 1],
    [0.86, 0.44, 0.98, 1]
  ]),
  colorful: Object.freeze([
    [0.2, 0.82, 0.44, 1],
    [0.18, 0.58, 0.95, 1],
    [0.68, 0.34, 0.95, 1],
    [0.98, 0.34, 0.64, 1],
    [0.98, 0.62, 0.22, 1]
  ]),
  neon: Object.freeze([
    [0, 0.84, 0.98, 1],
    [0.28, 0.4, 1, 1],
    [0.82, 0.2, 0.98, 1],
    [0.98, 0.2, 0.58, 1]
  ])
});
var ACCENT_FALLBACK_HEX = "#4D6BFE";
var ACCENT_CSS_TOKEN = `var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, ${ACCENT_FALLBACK_HEX}))`;
var ACCENT_CSS_COLORS = Object.freeze([
  ACCENT_CSS_TOKEN,
  `color-mix(in srgb, ${ACCENT_CSS_TOKEN} 72%, white)`,
  ACCENT_CSS_TOKEN
]);
var WAITING_PALETTE_HEX = Object.freeze([
  "#D97706",
  "#F59E0B",
  "#FCD34D",
  "#FCD34D",
  "#F59E0B",
  "#D97706"
]);
var WAITING_PALETTE_GL = Object.freeze([
  [0.85, 0.47, 0.02, 1],
  [0.96, 0.62, 0.04, 1],
  [0.99, 0.83, 0.3, 1],
  [0.99, 0.83, 0.3, 1],
  [0.96, 0.62, 0.04, 1],
  [0.85, 0.47, 0.02, 1]
]);
function expandPaletteStops(colors) {
  if (colors.length === 0) {
    return [...BEAM_PALETTE_HEX.gemini];
  }
  if (colors.length === 1) {
    const single = colors[0];
    return [single, single, single, single, single, single];
  }
  return Array.from({ length: 6 }, (_, i) => {
    const pos = i * (colors.length - 1) / 5;
    const lo = Math.floor(pos);
    const hi = Math.min(colors.length - 1, lo + 1);
    const frac = pos - lo;
    const loColor = colors[lo];
    const hiColor = colors[hi];
    if (lo === hi || frac < 1e-3) return loColor;
    if (frac > 0.999) return hiColor;
    const hiPct = Math.round(frac * 100);
    return `color-mix(in srgb, ${loColor} ${100 - hiPct}%, ${hiColor} ${hiPct}%)`;
  });
}
function buildAccentGlPalette(rgb) {
  const [r, g, b] = rgb;
  const hiR = Math.min(1, r * 1.18 + 0.12);
  const hiG = Math.min(1, g * 1.18 + 0.12);
  const hiB = Math.min(1, b * 1.18 + 0.12);
  return [
    [r, g, b, 0.32],
    [r, g, b, 1],
    [hiR, hiG, hiB, 1],
    [r, g, b, 0.32]
  ];
}
function resolveEffectiveSidebarPalette(sidebarPalette, composerPalette) {
  return sidebarPalette === "sync" ? composerPalette : sidebarPalette;
}
function getPaletteCssStops(paletteKey) {
  if (paletteKey === "accent") {
    return expandPaletteStops(ACCENT_CSS_COLORS);
  }
  return expandPaletteStops(BEAM_PALETTE_HEX[paletteKey]);
}
function getPaletteSwatch(paletteKey) {
  switch (paletteKey) {
    case "gemini":
      return "conic-gradient(from 30deg, #4285F4, #9B72CB, #EB4335, #FA8C33, #FABC05, #34A853, #4285F4)";
    case "aurora":
      return "conic-gradient(from 30deg, #29E09E, #26BDFA, #7561FA, #DB70FA, #29E09E)";
    case "colorful":
      return "conic-gradient(from 30deg, #33D170, #2E94F2, #AD57F2, #FA57A3, #FA9E38, #33D170)";
    case "neon":
      return "conic-gradient(from 30deg, #00D6FA, #4766FF, #D133FA, #FA3394, #00D6FA)";
    case "accent":
      return `linear-gradient(135deg, var(--dsw-alias-state-business-primary, ${ACCENT_FALLBACK_HEX}), color-mix(in srgb, var(--dsw-alias-state-business-primary, ${ACCENT_FALLBACK_HEX}) 55%, white))`;
  }
}

// src/shared/corner-shape.ts
var CIRCLE_CORNER_EXPONENT = 2;
function cornerExponentFromCssValue(rawValue) {
  const value = (rawValue ?? "").trim().toLowerCase();
  if (!value || value === "round") return CIRCLE_CORNER_EXPONENT;
  if (value === "squircle") return 4;
  if (value === "bevel") return 1;
  if (value === "square") return 16;
  const match = /superellipse\(\s*([+-]?(?:\d+\.?\d*|\.\d+))\s*\)/.exec(value);
  if (!match) return CIRCLE_CORNER_EXPONENT;
  const parameter = Number(match[1]);
  if (!Number.isFinite(parameter) || parameter < 0 || parameter > 4) {
    return CIRCLE_CORNER_EXPONENT;
  }
  return Math.pow(2, parameter);
}
function readCornerShapeValue(computed) {
  if (!computed || typeof computed.getPropertyValue !== "function") return "";
  const candidates = [
    "corner-shape",
    "corner-top-left-shape",
    "--dsw-corner-shape"
  ];
  for (const property of candidates) {
    const raw = computed.getPropertyValue(property);
    const value = (raw ?? "").trim();
    if (value) return value;
  }
  return "";
}
function buildSuperellipseRectPath(left, top, right, bottom, radius, exponent, stepsPerCorner = 16) {
  const r = Math.max(0, radius);
  const k = Math.max(1, exponent);
  const dir = (angle) => {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [
      Math.sign(c) * Math.pow(Math.abs(c), 2 / k),
      Math.sign(s) * Math.pow(Math.abs(s), 2 / k)
    ];
  };
  const points = [];
  const add = (x, y) => points.push([x, y]);
  add(left + r, top);
  add(right - r, top);
  const corners = [
    [right - r, top + r, -Math.PI / 2, 0],
    [right - r, bottom - r, 0, Math.PI / 2],
    [left + r, bottom - r, Math.PI / 2, Math.PI],
    [left + r, top + r, Math.PI, Math.PI * 1.5]
  ];
  for (const [cx, cy, start, end] of corners) {
    for (let i = 1; i <= stepsPerCorner; i++) {
      const angle = start + (end - start) * i / stepsPerCorner;
      const [dx, dy] = dir(angle);
      add(cx + r * dx, cy + r * dy);
    }
  }
  const fmt = (n) => Number(n.toFixed(2)).toString();
  return points.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${fmt(x)} ${fmt(y)}`).join(" ") + " Z";
}

// src/client/components/ComposerBeam.tsx
var BEAM_VERT_SRC = "attribute vec2 a_pos;void main(){gl_Position=vec4(a_pos,0.0,1.0);}";
var BEAM_FRAG_SRC = `
  precision highp float;
  const float PI = 3.14159265359;
  uniform vec2 u_res;
  uniform float u_dpr;
  uniform vec2 u_size;
  uniform float u_pad;
  uniform float u_radius;
  uniform float u_corner;
  uniform float u_phase;
  uniform float u_arc;
  uniform float u_glow;
  uniform float u_thickness;
  uniform float u_intensity;
  uniform float u_fade;
  uniform float u_dark;
  uniform vec4 u_colors[8];
  uniform int u_count;

  // DSH applies corner-shape: superellipse(1.5) globally, i.e. the border
  // corner follows |u|^k + |v|^k = 1 with k = 2^1.5 (not a circular arc).
  // k = 2 keeps the classic rounded-box SDF; other values use a Newton
  // projection onto the superellipse for an accurate signed distance.
  float sdRoundedBox(vec2 p, vec2 hs, float r, float k) {
    vec2 q = abs(p);
    vec2 c = q - (hs - r);
    if (abs(k - 2.0) < 0.001) {
      return length(max(c, vec2(0.0))) + min(max(c.x, c.y), 0.0) - r;
    }
    if (c.x <= 0.0 || c.y <= 0.0) return max(q.x - hs.x, q.y - hs.y);
    vec2 u = c / max(r, 0.001);
    float f0 = pow(u.x, k) + pow(u.y, k) - 1.0;
    if (f0 < -0.5) return -r;
    vec2 qq = u;
    for (int i = 0; i < 3; i++) {
      float f = pow(qq.x, k) + pow(qq.y, k) - 1.0;
      vec2 g = k * vec2(pow(qq.x, k - 1.0), pow(qq.y, k - 1.0));
      float g2 = dot(g, g);
      if (g2 < 0.000000001) break;
      qq -= g * (f / g2);
    }
    float d = length(qq - u) * r;
    return f0 >= 0.0 ? d : -d;
  }

  float perimeterParam(vec2 p, vec2 hs, float r, float k) {
    vec2 ih = max(hs - r, vec2(0.0));
    float q = PI * r * 0.5;
    float L = 4.0 * ih.x + 4.0 * ih.y + 4.0 * q;
    float baseBL = ih.y + q + 2.0 * ih.x;
    float baseL = baseBL + q;
    float baseTL = baseL + 2.0 * ih.y;
    float baseTR = baseTL + q + 2.0 * ih.x;
    vec2 ap = abs(p);
    float s;
    if (ap.x > ih.x && ap.y > ih.y) {
      vec2 v = ap - ih;
      // Superellipse parametrization: u = cos(a)^(2/k), v = sin(a)^(2/k).
      float ang = atan(pow(v.y, k * 0.5), pow(v.x, k * 0.5));
      if (p.x >= 0.0 && p.y >= 0.0) s = ih.y + r * ang;
      else if (p.x < 0.0 && p.y >= 0.0) s = baseBL + r * (PI * 0.5 - ang);
      else if (p.x < 0.0) s = baseTL + r * ang;
      else s = baseTR + r * (PI * 0.5 - ang);
    } else if ((hs.x - ap.x) < (hs.y - ap.y)) {
      if (p.x >= 0.0) s = p.y >= 0.0 ? p.y : L + p.y;
      else s = baseL + (ih.y - p.y);
    } else {
      if (p.y >= 0.0) s = ih.y + q + (ih.x - p.x);
      else s = baseTL + q + (p.x + ih.x);
    }
    return fract(s / max(L, 0.001));
  }

  vec4 getColor(int idx) {
    if (idx <= 0) return u_colors[0];
    if (idx == 1) return u_colors[1];
    if (idx == 2) return u_colors[2];
    if (idx == 3) return u_colors[3];
    if (idx == 4) return u_colors[4];
    if (idx == 5) return u_colors[5];
    if (idx == 6) return u_colors[6];
    return u_colors[7];
  }

  vec4 samplePalette(float t) {
    if (u_count <= 1) return u_colors[0];
    float x = clamp(t, 0.0, 1.0) * float(u_count - 1);
    int i = int(floor(x));
    if (i > u_count - 2) i = u_count - 2;
    float f = x - float(i);
    return mix(getColor(i), getColor(i + 1), f);
  }

  vec2 superellipseDir(float a, float k) {
    float c = cos(a);
    float s = sin(a);
    return vec2(sign(c) * pow(abs(c), 2.0 / k), sign(s) * pow(abs(s), 2.0 / k));
  }

  vec2 boundaryPoint(float s, vec2 hs, float r, float k) {
    vec2 ih = max(hs - r, vec2(0.0));
    float q = PI * r * 0.5;
    float L = 4.0 * ih.x + 4.0 * ih.y + 4.0 * q;
    float rr = max(r, 0.001);
    s = s - L * floor(s / max(L, 0.001));
    float l = ih.y;
    if (s < l) return vec2(hs.x, s); s -= l;
    l = q; if (s < l) { float a = s / rr; return vec2(ih.x, ih.y) + r * superellipseDir(a, k); } s -= l;
    l = 2.0 * ih.x; if (s < l) return vec2(ih.x - s, hs.y); s -= l;
    l = q; if (s < l) { float a = PI * 0.5 + s / rr; return vec2(-ih.x, ih.y) + r * superellipseDir(a, k); } s -= l;
    l = 2.0 * ih.y; if (s < l) return vec2(-hs.x, ih.y - s); s -= l;
    l = q; if (s < l) { float a = PI + s / rr; return vec2(-ih.x, -ih.y) + r * superellipseDir(a, k); } s -= l;
    l = 2.0 * ih.x; if (s < l) return vec2(-ih.x + s, -hs.y); s -= l;
    l = q; if (s < l) { float a = PI * 1.5 + s / rr; return vec2(ih.x, -ih.y) + r * superellipseDir(a, k); } s -= l;
    return vec2(hs.x, -ih.y + s);
  }

  vec4 orbitGlowBlobs(vec2 p, float absSd, vec2 hs, float r, float k, float sigmaBase) {
    vec2 ih = max(hs - r, vec2(0.0));
    float q = PI * r * 0.5;
    float L = 4.0 * ih.x + 4.0 * ih.y + 4.0 * q;
    float delta = u_arc * L / 48.0;
    float sigmaN = max(sigmaBase, 0.5);
    float sigmaT = max(sigmaN, 0.72 * delta);
    if (absSd > 3.0 * sigmaN) return vec4(0.0);
    float inv2t2 = 0.5 / (sigmaT * sigmaT);
    float inv2n2 = 0.5 / (sigmaN * sigmaN);
    float norm = delta / (sigmaT * 2.50663);
    float start = 1.0 - u_arc;
    vec4 acc = vec4(0.0);
    float dn2 = absSd * absSd;
    for (int j = 0; j < 48; j++) {
      float t = (float(j) + 0.5) / 48.0;
      float sp = fract(start + t * u_arc + u_phase);
      vec2 pt = boundaryPoint(sp * L, hs, r, k);
      vec2 dv = p - pt;
      float d2 = dot(dv, dv);
      float dt2 = max(0.0, d2 - dn2);
      float g = exp(-(dt2 * inv2t2 + dn2 * inv2n2));
      if (g < 0.003) continue;
      float bell = pow(sin(PI * t), 1.6);
      vec4 c4 = samplePalette(t);
      float v = g * norm * bell * clamp(c4.a, 0.0, 1.0);
      acc += vec4(c4.rgb * v, v);
    }
    return acc;
  }

  void main() {
    if (u_fade <= 0.001) { gl_FragColor = vec4(0.0); return; }
    vec2 pos = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_dpr;
    vec2 hs = u_size * 0.5;
    float r = min(u_radius, min(hs.x, hs.y));
    vec2 p = pos - (vec2(u_pad) + hs);
    float thickness = clamp(u_thickness, 0.25, 2.0);
    float sd = sdRoundedBox(p, hs, r, u_corner);
    if (sd > u_pad) { gl_FragColor = vec4(0.0); return; }
    if (sd < -max(3.0 * u_glow * 0.72, 3.0)) { gl_FragColor = vec4(0.0); return; }
    float distIn = max(0.0, -sd);
    float outsideFade = min(max(u_pad - 0.4, 0.5), 4.4 * thickness);
    float outsideMask = 1.0 - smoothstep(0.0, outsideFade, max(0.0, sd));
    float insideMask = smoothstep(min(u_pad, 2.4 * thickness), -0.4 * thickness, sd);
    vec4 acc = vec4(0.0);
    float aParam = perimeterParam(p, hs, r, u_corner);
    float tt = (fract(aParam - u_phase) - (1.0 - u_arc)) / u_arc;
    if (tt >= 0.0) {
      float profile = pow(sin(PI * clamp(tt, 0.0, 1.0)), 1.2);
      float crispBoost = mix(1.12, 1.0, u_dark);
      float crispInner = 0.45 * thickness;
      float crispOuter = max(crispInner + 0.55, 2.05 * thickness);
      float crisp = crispBoost * (1.0 - smoothstep(crispInner, crispOuter, abs(sd))) * smoothstep(max(0.75, 2.1 * thickness), -0.2 * thickness, sd);
      float haloWt = mix(0.46, 0.62, u_dark);
      float halo = haloWt * exp(-distIn / max(u_glow * 0.14, 0.25)) * outsideMask;
      vec4 c4 = samplePalette(tt);
      float w = (crisp + halo) * profile * clamp(c4.a, 0.0, 1.0);
      acc += vec4(c4.rgb * w, w);
    }
    vec4 blobs = orbitGlowBlobs(p, abs(sd), hs, r, u_corner, max(u_glow, 0.001) * 0.72);
    float blobGain = mix(0.32, 0.54, u_dark) * max(insideMask, 0.24 * outsideMask);
    acc += blobGain * blobs;
    // Subtle dark-mode static base ring: keeps the bezel perceptible while the short arc is on the far side.
    float ringWidth = max(1.0, 1.5 * thickness);
    float darkRing = 0.12 * u_dark * (1.0 - smoothstep(0.0, ringWidth, abs(sd)));
    if (darkRing > 0.0) {
      vec4 ringColor = samplePalette(aParam);
      acc.rgb += ringColor.rgb * darkRing;
      acc.a += darkRing;
    }
    float total = acc.a;
    if (total <= 0.0001) { gl_FragColor = vec4(0.0); return; }
    vec3 rgb = acc.rgb / total;
    float alpha = clamp(total * u_intensity * u_fade, 0.0, 1.0);
    gl_FragColor = vec4(rgb * alpha, alpha);
  }
`;
var DEFAULT_ACCENT_RGB = [0.3, 0.42, 1];
var BLUR_FRAME_MS = 50;
var cachedAccentProbeCtx = null;
var persistentAccentEl = null;
function cleanupAccentProbe() {
  try {
    persistentAccentEl?.remove();
  } catch {
  }
  persistentAccentEl = null;
  cachedAccentProbeCtx = null;
}
function readCanvasRgb(colorStr) {
  if (!colorStr) return null;
  try {
    if (!cachedAccentProbeCtx && typeof document !== "undefined") {
      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      cachedAccentProbeCtx = canvas.getContext?.("2d", { willReadFrequently: true }) ?? null;
    }
    if (!cachedAccentProbeCtx) return null;
    cachedAccentProbeCtx.clearRect(0, 0, 1, 1);
    cachedAccentProbeCtx.fillStyle = "rgba(0,0,0,0)";
    cachedAccentProbeCtx.fillStyle = colorStr;
    cachedAccentProbeCtx.fillRect(0, 0, 1, 1);
    const data = cachedAccentProbeCtx.getImageData(0, 0, 1, 1).data;
    return data[3] > 0 ? [data[0] / 255, data[1] / 255, data[2] / 255] : null;
  } catch {
    return null;
  }
}
function resolveAccentRgb() {
  try {
    if (typeof document === "undefined") return DEFAULT_ACCENT_RGB;
    const docEl = document.documentElement;
    if (!docEl || typeof getComputedStyle !== "function") return DEFAULT_ACCENT_RGB;
    for (const varName of ["--dsw-alias-state-business-primary", "--dsw-alias-brand-primary"]) {
      for (const el of [document.body, docEl]) {
        if (!el) continue;
        const raw = (getComputedStyle(el)?.getPropertyValue?.(varName) ?? "").trim();
        const direct = readCanvasRgb(raw);
        if (direct) return direct;
      }
    }
    if (!persistentAccentEl || !persistentAccentEl.isConnected) {
      const probe = document.createElement("span");
      probe.setAttribute("data-dsh-pui-accent-probe", "true");
      probe.setAttribute("aria-hidden", "true");
      probe.style.cssText = "position:fixed;left:-9999px;top:-9999px;color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary,#4D6BFE));pointer-events:none;visibility:hidden";
      (document.head || document.body)?.append?.(probe);
      persistentAccentEl = probe;
    }
    const computed = readCanvasRgb(getComputedStyle(persistentAccentEl).color);
    if (computed) return computed;
  } catch {
  }
  return DEFAULT_ACCENT_RGB;
}
function resolveBeamColors(paletteKey) {
  if (paletteKey === "accent" || paletteKey === "quota") {
    return buildAccentGlPalette(resolveAccentRgb());
  }
  if (paletteKey in BEAM_PALETTE_GL) {
    return BEAM_PALETTE_GL[paletteKey];
  }
  return BEAM_PALETTE_GL.gemini;
}
function initBeamGl(canvas) {
  try {
    const gl = canvas.getContext?.("webgl2", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false
    }) || canvas.getContext?.("webgl", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false
    }) || canvas.getContext?.("experimental-webgl", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      depth: false,
      stencil: false
    });
    if (!gl) return null;
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, BEAM_VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, BEAM_FRAG_SRC);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return null;
    }
    const prog = gl.createProgram();
    if (!prog) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    const buf = gl.createBuffer();
    if (!buf) {
      gl.deleteProgram(prog);
      return null;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const locAttr = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(locAttr);
    gl.vertexAttribPointer(locAttr, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(prog);
    const u = (name) => gl.getUniformLocation(prog, name);
    return {
      gl,
      prog,
      buf,
      loc: {
        res: u("u_res"),
        dpr: u("u_dpr"),
        size: u("u_size"),
        pad: u("u_pad"),
        radius: u("u_radius"),
        corner: u("u_corner"),
        phase: u("u_phase"),
        arc: u("u_arc"),
        glow: u("u_glow"),
        thickness: u("u_thickness"),
        intensity: u("u_intensity"),
        fade: u("u_fade"),
        dark: u("u_dark"),
        colors: u("u_colors[0]"),
        count: u("u_count")
      }
    };
  } catch {
    return null;
  }
}
function isTargetVisible(el, inViewport = true) {
  if (typeof document !== "undefined" && document.hidden) return false;
  if (!el || !el.isConnected || !inViewport) return false;
  const checkVis = el.checkVisibility;
  if (typeof checkVis === "function") {
    try {
      if (!checkVis.call(el, { checkOpacity: true, checkVisibilityCSS: true })) return false;
    } catch {
    }
  }
  const rect = el.getBoundingClientRect?.();
  if (!rect || rect.width < 20 || rect.height < 20) return false;
  const vw = globalThis.innerWidth || document.documentElement?.clientWidth || 0;
  const vh = globalThis.innerHeight || document.documentElement?.clientHeight || 0;
  if (vw > 0 && vh > 0 && Number.isFinite(rect.top) && Number.isFinite(rect.left) && Number.isFinite(rect.bottom) && Number.isFinite(rect.right) && (rect.bottom <= 0 || rect.right <= 0 || rect.top >= vh || rect.left >= vw)) {
    return false;
  }
  return true;
}
function isDarkThemeActive() {
  if (typeof document === "undefined") return false;
  return Boolean(
    document.body?.hasAttribute("data-ds-dark-theme") || document.documentElement?.classList?.contains("dark")
  );
}
function ComposerWorkingBeam({
  frame,
  active,
  paletteKey,
  speedScale,
  thicknessScale,
  motion,
  testId = "dsh-pui-composer-beam"
}) {
  const canvasRef = (0, import_react2.useRef)(null);
  const reactId = (0, import_react2.useId)().replace(/[^a-zA-Z0-9_-]/g, "");
  const [fallback, setFallback] = (0, import_react2.useState)(false);
  const [box, setBox] = (0, import_react2.useState)({ w: 0, h: 0, r: 20, k: CIRCLE_CORNER_EXPONENT });
  const clampedSpeed = Math.max(0.25, Math.min(2, Number(speedScale) || 1));
  const clampedThickness = Math.max(0.25, Math.min(2, Number(thicknessScale) || 1));
  const canvasPad = Math.max(6, Math.ceil(4.4 * clampedThickness + 1.6));
  (0, import_react2.useEffect)(() => {
    if (!frame) {
      setBox({ w: 0, h: 0, r: 20, k: CIRCLE_CORNER_EXPONENT });
      return;
    }
    frame.setAttribute("data-dsh-pui-beam-host", "true");
    const measure = () => {
      const rect = frame.getBoundingClientRect?.();
      if (!frame.isConnected || !rect || rect.width < 20 || rect.height < 20) {
        setBox(
          (prev) => prev.w === 0 && prev.h === 0 ? prev : { w: 0, h: 0, r: 20, k: CIRCLE_CORNER_EXPONENT }
        );
        return;
      }
      let radius = 20;
      let cornerExponent = CIRCLE_CORNER_EXPONENT;
      try {
        const view = frame.ownerDocument?.defaultView ?? globalThis;
        const computed = typeof view?.getComputedStyle === "function" ? view.getComputedStyle(frame) : null;
        radius = parseFloat(computed?.borderRadius || "") || 20;
        cornerExponent = cornerExponentFromCssValue(readCornerShapeValue(computed));
      } catch {
        radius = 20;
        cornerExponent = CIRCLE_CORNER_EXPONENT;
      }
      const nextW = Math.round(rect.width * 10) / 10;
      const nextH = Math.round(rect.height * 10) / 10;
      const nextR = Math.round(radius * 10) / 10;
      const nextK = Math.round(cornerExponent * 1e3) / 1e3;
      setBox(
        (prev) => prev.w === nextW && prev.h === nextH && prev.r === nextR && (prev.k ?? 2) === nextK ? prev : { w: nextW, h: nextH, r: nextR, k: nextK }
      );
    };
    measure();
    let deferredMeasure = 0;
    if (typeof requestAnimationFrame === "function") {
      deferredMeasure = requestAnimationFrame(() => {
        deferredMeasure = 0;
        measure();
      });
    }
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    ro?.observe(frame);
    return () => {
      if (deferredMeasure && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(deferredMeasure);
      }
      ro?.disconnect();
      try {
        frame.removeAttribute("data-dsh-pui-beam-host");
      } catch {
      }
    };
  }, [frame]);
  const animRef = (0, import_react2.useRef)({
    phase: 0.62,
    fade: 0,
    lastTs: 0,
    raf: 0,
    timer: 0,
    cancelMotion: null,
    glState: null,
    glFailed: false,
    active: false,
    box: { w: 0, h: 0, r: 20, k: CIRCLE_CORNER_EXPONENT },
    paletteKey: "gemini",
    speedScale: 1,
    thicknessScale: 1,
    pad: 6,
    wake: null
  });
  animRef.current.active = Boolean(active);
  animRef.current.box = box;
  animRef.current.paletteKey = paletteKey || "gemini";
  animRef.current.speedScale = clampedSpeed;
  animRef.current.thicknessScale = clampedThickness;
  animRef.current.pad = canvasPad;
  (0, import_react2.useEffect)(() => {
    const st = animRef.current;
    if (st.glFailed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const targetEl = frame || canvas;
    let inViewport = true;
    let visibilityCache = isTargetVisible(targetEl, inViewport);
    const isVisible = () => visibilityCache;
    const refreshVisibility = () => {
      visibilityCache = isTargetVisible(targetEl, inViewport);
    };
    const isFocused = () => typeof document !== "undefined" ? document.hasFocus?.() !== false : true;
    if (!st.glState) {
      st.glState = initBeamGl(canvas);
      if (!st.glState) {
        st.glFailed = true;
        setFallback(true);
        return;
      }
    }
    let scheduleGen = 0;
    const clearScheduled = () => {
      scheduleGen += 1;
      if (st.cancelMotion) {
        try {
          st.cancelMotion();
        } catch {
        }
        st.cancelMotion = null;
      }
      if (st.raf) {
        cancelAnimationFrame(st.raf);
        st.raf = 0;
      }
      if (st.timer) {
        clearTimeout(st.timer);
        st.timer = 0;
      }
    };
    const clearCanvas = () => {
      const gl = st.glState?.gl;
      if (!gl || gl.isContextLost?.()) return;
      try {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      } catch {
      }
    };
    const pause = (shouldClear = false) => {
      clearScheduled();
      st.lastTs = 0;
      if (shouldClear) clearCanvas();
    };
    const scheduleNext = (visible = isVisible()) => {
      const focused = isFocused();
      const motionActive = Boolean(motion?.active);
      if (!visible || !focused && motionActive || !(st.active || st.fade > 1e-3)) return;
      if (focused) {
        if (st.timer) {
          clearTimeout(st.timer);
          st.timer = 0;
        }
        if (motionActive && motion) {
          if (st.raf) {
            cancelAnimationFrame(st.raf);
            st.raf = 0;
          }
          if (!st.cancelMotion) {
            const gen = scheduleGen;
            st.cancelMotion = motion.requestFrame((now) => {
              if (gen !== scheduleGen) return;
              st.cancelMotion = null;
              drawFrame(now);
            });
          }
          return;
        }
        if (st.cancelMotion) {
          scheduleGen += 1;
          try {
            st.cancelMotion();
          } catch {
          }
          st.cancelMotion = null;
        }
        if (!st.raf && typeof requestAnimationFrame === "function") {
          const gen = scheduleGen;
          st.raf = requestAnimationFrame((now) => {
            if (gen !== scheduleGen) return;
            st.raf = 0;
            drawFrame(now);
          });
        }
      } else {
        if (st.cancelMotion) {
          scheduleGen += 1;
          try {
            st.cancelMotion();
          } catch {
          }
          st.cancelMotion = null;
        }
        if (st.raf) {
          cancelAnimationFrame(st.raf);
          st.raf = 0;
        }
        if (!st.timer) {
          const gen = scheduleGen;
          st.timer = setTimeout(() => {
            if (gen !== scheduleGen) return;
            st.timer = 0;
            const vis = isVisible();
            if (!vis || !isFocused() && Boolean(motion?.active) || !(st.active || st.fade > 1e-3)) {
              pause(!vis);
              return;
            }
            if (!st.raf && typeof requestAnimationFrame === "function") {
              const rafGen = scheduleGen;
              st.raf = requestAnimationFrame((now) => {
                if (rafGen !== scheduleGen) return;
                st.raf = 0;
                drawFrame(now);
              });
            }
          }, BLUR_FRAME_MS);
        }
      }
    };
    const flat = new Float32Array(32);
    const followsAccent = st.paletteKey === "accent";
    let count = 0;
    let paletteAt = -Infinity;
    let lastDark;
    let darkTheme = isDarkThemeActive();
    let uploaded;
    const drawFrame = (now) => {
      const visible = isVisible();
      if (!visible || !isFocused() && Boolean(motion?.active)) {
        pause(!visible);
        return;
      }
      const dt = st.lastTs ? Math.min(0.1, Math.max(0, (now - st.lastTs) / 1e3)) : 0.016;
      st.lastTs = now;
      if (st.active) st.fade = Math.min(1, st.fade + dt / 0.32);
      else st.fade = Math.max(0, st.fade - dt / 0.55);
      st.phase = (st.phase + dt * (st.speedScale || 1) / 2.8) % 1;
      const glState = st.glState;
      if (!glState) return;
      const { gl, loc } = glState;
      if (gl.isContextLost?.()) {
        st.glState = null;
        st.glFailed = true;
        st.lastTs = 0;
        setFallback(true);
        return;
      }
      const pad = st.pad || 6;
      const thickness = st.thicknessScale || 1;
      const dpr = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
      const cssW = st.box.w + pad * 2;
      const cssH = st.box.h + pad * 2;
      const pxW = Math.max(1, Math.round(cssW * dpr));
      const pxH = Math.max(1, Math.round(cssH * dpr));
      const resized = canvas.width !== pxW || canvas.height !== pxH;
      if (resized) {
        canvas.width = pxW;
        canvas.height = pxH;
        gl.viewport(0, 0, pxW, pxH);
      }
      if (st.fade <= 1e-3) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        st.lastTs = 0;
        return;
      }
      const isDark = darkTheme;
      let paletteChanged = false;
      if (!count || lastDark !== isDark || followsAccent && now - paletteAt >= 500) {
        const colors = resolveBeamColors(st.paletteKey);
        const nextCount = Math.min(8, colors.length);
        paletteChanged = nextCount !== count;
        count = nextCount;
        for (let i = 0; i < count; i++) {
          const stop = colors[i];
          for (let channel = 0; channel < 4; channel++) {
            const value = Math.fround(stop[channel] ?? 1);
            const index = i * 4 + channel;
            paletteChanged ||= flat[index] !== value;
            flat[index] = value;
          }
        }
        lastDark = isDark;
        paletteAt = now;
      }
      const easedFade = st.fade * st.fade * (3 - 2 * st.fade);
      gl.useProgram(glState.prog);
      const { w, h, r } = st.box;
      const cornerK = typeof st.box.k === "number" && Number.isFinite(st.box.k) ? Math.min(16, Math.max(1, st.box.k)) : CIRCLE_CORNER_EXPONENT;
      if (!uploaded || resized || uploaded.dpr !== dpr || uploaded.w !== w || uploaded.h !== h || uploaded.r !== r || uploaded.k !== cornerK || uploaded.pad !== pad || uploaded.isDark !== isDark || uploaded.thickness !== thickness || paletteChanged) {
        gl.uniform2f(loc.res, pxW, pxH);
        gl.uniform1f(loc.dpr, dpr);
        gl.uniform2f(loc.size, w, h);
        gl.uniform1f(loc.pad, pad);
        gl.uniform1f(loc.radius, Math.max(4, Math.min(r, w / 2, h / 2)));
        gl.uniform1f(loc.corner, cornerK);
        gl.uniform1f(loc.arc, 0.34);
        gl.uniform1f(loc.glow, (isDark ? 12.5 : 9) * thickness);
        gl.uniform1f(loc.thickness, thickness);
        gl.uniform1f(loc.intensity, isDark ? 0.96 : 0.9);
        gl.uniform1f(loc.dark, isDark ? 1 : 0);
        gl.uniform4fv(loc.colors, flat);
        gl.uniform1i(loc.count, count);
        uploaded = { dpr, w, h, r, k: cornerK, pad, isDark, thickness };
      }
      gl.uniform1f(loc.phase, st.phase);
      gl.uniform1f(loc.fade, easedFade);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const keepGoing = st.active || st.fade > 1e-3;
      if (keepGoing) scheduleNext(visible);
      else st.lastTs = 0;
    };
    const wake = () => {
      const visible = isVisible();
      if (!visible || !isFocused() && Boolean(motion?.active)) {
        pause(!visible);
        return;
      }
      if (st.active || st.fade > 1e-3) scheduleNext(visible);
    };
    st.wake = wake;
    const onContextLost = (e) => {
      e.preventDefault?.();
      pause();
      st.glState = null;
      st.glFailed = true;
      setFallback(true);
    };
    let io = null;
    if (typeof IntersectionObserver === "function" && targetEl) {
      io = new IntersectionObserver(
        (entries) => {
          const latest = entries[entries.length - 1];
          if (!latest) return;
          inViewport = Boolean(latest.isIntersecting);
          refreshVisibility();
          wake();
        },
        { threshold: 0 }
      );
      io.observe(targetEl);
    }
    wake();
    const win = globalThis.window || globalThis;
    const unsubTheme = subscribeDomObserver(document, () => {
      const nextDark = isDarkThemeActive();
      if (nextDark !== darkTheme) {
        darkTheme = nextDark;
        wake();
      }
    });
    const onViewportChanged = () => {
      refreshVisibility();
      wake();
    };
    canvas.addEventListener?.("webglcontextlost", onContextLost, false);
    document.addEventListener?.("visibilitychange", onViewportChanged);
    win?.addEventListener?.("focus", wake);
    win?.addEventListener?.("blur", wake);
    win?.addEventListener?.("resize", onViewportChanged);
    return () => {
      st.wake = null;
      pause();
      io?.disconnect?.();
      unsubTheme();
      canvas.removeEventListener?.("webglcontextlost", onContextLost, false);
      document.removeEventListener?.("visibilitychange", onViewportChanged);
      win?.removeEventListener?.("focus", wake);
      win?.removeEventListener?.("blur", wake);
      win?.removeEventListener?.("resize", onViewportChanged);
    };
  }, [frame, motion]);
  (0, import_react2.useEffect)(() => {
    const st = animRef.current;
    const motionActive = Boolean(motion?.active);
    const modeChanged = st.lastMotionActive !== motionActive;
    st.lastMotionActive = motionActive;
    if (!st.glFailed && (st.active || st.fade > 1e-3) && (modeChanged || !st.raf && !st.cancelMotion && !st.timer)) {
      st.wake?.();
    }
  }, [active, box.w, box.h, box.r, box.k, paletteKey, speedScale, thicknessScale, motion, motion?.active]);
  (0, import_react2.useEffect)(() => {
    return () => {
      const st = animRef.current;
      if (st.cancelMotion) {
        try {
          st.cancelMotion();
        } catch {
        }
        st.cancelMotion = null;
      }
      if (st.raf) {
        cancelAnimationFrame(st.raf);
        st.raf = 0;
      }
      if (st.timer) {
        clearTimeout(st.timer);
        st.timer = 0;
      }
      if (st.glState) {
        try {
          const { gl, prog, buf } = st.glState;
          gl.deleteBuffer(buf);
          gl.deleteProgram(prog);
          gl.getExtension?.("WEBGL_lose_context")?.loseContext?.();
        } catch {
        }
        st.glState = null;
      }
    };
  }, []);
  if (fallback) {
    const pad = Math.max(5, Math.ceil(3.5 * clampedThickness + 1.5));
    const inset = 0.5;
    const r = Math.max(4, Math.min(box.r, (box.w - inset * 2) / 2, (box.h - inset * 2) / 2));
    const left = pad + inset;
    const top = pad + inset;
    const right = pad + box.w - inset;
    const bottom = pad + box.h - inset;
    const cornerK = typeof box.k === "number" && Number.isFinite(box.k) ? Math.min(16, Math.max(1, box.k)) : CIRCLE_CORNER_EXPONENT;
    const d = Math.abs(cornerK - 2) < 0.01 ? `M ${left + r} ${top} H ${right - r} A ${r} ${r} 0 0 1 ${right} ${top + r} V ${bottom - r} A ${r} ${r} 0 0 1 ${right - r} ${bottom} H ${left + r} A ${r} ${r} 0 0 1 ${left} ${bottom - r} V ${top + r} A ${r} ${r} 0 0 1 ${left + r} ${top} Z` : buildSuperellipseRectPath(left, top, right, bottom, r, cornerK);
    const cols = resolveBeamColors(paletteKey);
    const toRgb = (c) => `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
    const sampleStop = (t) => {
      const pos = t * Math.max(1, cols.length - 1);
      const lo = Math.floor(pos);
      const hi = Math.min(cols.length - 1, lo + 1);
      const f = pos - lo;
      const a = cols[lo];
      const b = cols[hi];
      return [
        a[0] + (b[0] - a[0]) * f,
        a[1] + (b[1] - a[1]) * f,
        a[2] + (b[2] - a[2]) * f,
        a[3] + (b[3] - a[3]) * f
      ];
    };
    const stops = Array.from({ length: 6 }, (_, i) => sampleStop(i / 5));
    const gradId = `dsh-pui-beam-fb-${paletteKey || "gemini"}-${reactId}`;
    const svgStyle = {
      "--dsh-pui-beam-speed": String(clampedSpeed),
      top: `-${pad}px`,
      left: `-${pad}px`,
      width: `${(box.w + pad * 2).toFixed(1)}px`,
      height: `${(box.h + pad * 2).toFixed(1)}px`
    };
    return /* @__PURE__ */ import_react2.default.createElement(
      "svg",
      {
        className: "dsh-pui-composer-beam-svg",
        "data-testid": testId,
        "data-active": active ? "true" : "false",
        "data-palette": paletteKey,
        "data-speed": String(Math.round(clampedSpeed * 100)),
        "data-thickness": String(Math.round(clampedThickness * 100)),
        style: svgStyle,
        viewBox: `0 0 ${(box.w + pad * 2).toFixed(1)} ${(box.h + pad * 2).toFixed(1)}`,
        preserveAspectRatio: "none",
        fill: "none",
        "aria-hidden": "true"
      },
      /* @__PURE__ */ import_react2.default.createElement("defs", null, /* @__PURE__ */ import_react2.default.createElement("linearGradient", { id: gradId, x1: "0%", y1: "0%", x2: "100%", y2: "100%" }, stops.map((stop, index) => /* @__PURE__ */ import_react2.default.createElement(
        "stop",
        {
          key: index,
          offset: `${Math.round(index / 5 * 100)}%`,
          stopColor: toRgb(stop)
        }
      ))), /* @__PURE__ */ import_react2.default.createElement("filter", { id: `${gradId}-glow`, x: "-20%", y: "-20%", width: "140%", height: "140%" }, /* @__PURE__ */ import_react2.default.createElement("feGaussianBlur", { stdDeviation: "3.5" }))),
      /* @__PURE__ */ import_react2.default.createElement(
        "path",
        {
          className: "dsh-pui-composer-beam-arc-glow",
          d,
          pathLength: 100,
          stroke: `url(#${gradId})`,
          strokeWidth: Number((3.2 * clampedThickness).toFixed(2)),
          strokeLinecap: "round",
          strokeDasharray: "32 68",
          opacity: 0.42,
          filter: `url(#${gradId}-glow)`
        }
      ),
      /* @__PURE__ */ import_react2.default.createElement(
        "path",
        {
          className: "dsh-pui-composer-beam-arc",
          d,
          pathLength: 100,
          stroke: `url(#${gradId})`,
          strokeWidth: Number((2 * clampedThickness).toFixed(2)),
          strokeLinecap: "round",
          strokeDasharray: "32 68"
        }
      )
    );
  }
  const canvasStyle = {
    top: `-${canvasPad}px`,
    left: `-${canvasPad}px`,
    width: `${(box.w + canvasPad * 2).toFixed(1)}px`,
    height: `${(box.h + canvasPad * 2).toFixed(1)}px`
  };
  return /* @__PURE__ */ import_react2.default.createElement(
    "canvas",
    {
      ref: canvasRef,
      className: "dsh-pui-composer-beam-canvas",
      "data-testid": testId,
      "data-active": active ? "true" : "false",
      "data-palette": paletteKey,
      "data-speed": String(Math.round(clampedSpeed * 100)),
      "data-thickness": String(Math.round(clampedThickness * 100)),
      style: canvasStyle,
      "aria-hidden": "true"
    }
  );
}
function createComposerOverlaySlotComponent({
  store,
  bridge,
  motion,
  onSlotPresenceChange
}) {
  return function ComposerOverlaySlotComponent(props) {
    const markerRef = (0, import_react2.useRef)(null);
    const [frame, setFrame] = (0, import_react2.useState)(null);
    const storeState = (0, import_react2.useSyncExternalStore)(
      store.subscribe,
      store.getSnapshot,
      store.getSnapshot
    );
    const bridgeSnap = (0, import_react2.useSyncExternalStore)(
      bridge.subscribe,
      bridge.getSnapshot,
      bridge.getSnapshot
    );
    const sid = props.sessionId;
    const statusFromHook = props.useSessionStatus?.(
      (statuses) => sid ? statuses.get(sid) : void 0
    );
    const statusFromBridge = sid ? bridgeSnap.sessionsById.get(sid)?.status : void 0;
    const running = Boolean(
      statusFromHook?.running ?? statusFromBridge?.running ?? (statusFromBridge ? statusFromBridge.activeSubagentCount > 0 : false)
    );
    const pendingInteraction = statusFromHook?.pendingInteraction ?? statusFromBridge?.pendingInteraction;
    (0, import_react2.useEffect)(() => {
      if (!sid) {
        bridge.reportComposerSession(null);
        return;
      }
      bridge.reportComposerSession({
        sessionId: sid,
        running,
        pendingInteraction
      });
      return () => {
        bridge.reportComposerSession(null);
      };
    }, [sid, running, pendingInteraction]);
    (0, import_react2.useEffect)(() => {
      onSlotPresenceChange?.(true);
      const card = markerRef.current?.closest("[data-composer-card]") ?? null;
      setFrame(card);
      card?.setAttribute("data-dsh-pui-beam-slot", "true");
      return () => {
        onSlotPresenceChange?.(false);
        try {
          card?.removeAttribute("data-dsh-pui-beam-slot");
        } catch {
        }
      };
    }, []);
    const { settings, beamPreview } = storeState;
    const featureEnabled = settings.enabled && settings.composerWorkingBeam;
    const waiting = pendingInteraction !== void 0;
    const active = featureEnabled && (running || waiting || beamPreview);
    return /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement(
      "span",
      {
        ref: markerRef,
        "data-dsh-pui-composer-marker": "true",
        style: { display: "none" },
        "aria-hidden": "true"
      }
    ), featureEnabled && frame ? /* @__PURE__ */ import_react2.default.createElement(
      ComposerWorkingBeam,
      {
        frame,
        active,
        paletteKey: settings.composerWorkingBeamPalette,
        speedScale: settings.composerWorkingBeamSpeed / 100,
        thicknessScale: settings.composerWorkingBeamThickness / 100,
        motion
      }
    ) : null);
  };
}
function createComposerPreviewFallback({
  store,
  motion,
  doc = typeof document !== "undefined" ? document : void 0
}) {
  let slotMounted = false;
  let rootHost = null;
  let reactRoot = null;
  let currentCard = null;
  let unsubscribeObserver = null;
  let syncScheduled = false;
  let disposed = false;
  function scheduleSync() {
    if (disposed || syncScheduled) return;
    syncScheduled = true;
    const run = () => {
      syncScheduled = false;
      if (!disposed) sync();
    };
    if (typeof queueMicrotask === "function") queueMicrotask(run);
    else void Promise.resolve().then(run);
  }
  function clearPortal() {
    if (reactRoot) {
      try {
        reactRoot.unmount();
      } catch {
      }
      reactRoot = null;
    }
    if (rootHost) {
      try {
        rootHost.remove();
      } catch {
      }
      rootHost = null;
    }
    currentCard = null;
  }
  function sync() {
    if (disposed || !doc) return;
    const { settings, beamPreview } = store.getSnapshot();
    const shouldShow = !slotMounted && settings.enabled && settings.composerWorkingBeam && beamPreview;
    if (!shouldShow) {
      clearPortal();
      return;
    }
    const card = doc.querySelector(
      '[data-composer-card]:not([data-dsh-pui-beam-slot="true"])'
    );
    if (!card) {
      clearPortal();
      return;
    }
    if (card !== currentCard) {
      clearPortal();
      currentCard = card;
      rootHost = doc.createElement("span");
      rootHost.setAttribute("data-dsh-pui-beam-preview-portal", "true");
      rootHost.style.display = "contents";
      card.appendChild(rootHost);
    }
    const node = import_react2.default.createElement(ComposerWorkingBeam, {
      frame: currentCard,
      active: true,
      paletteKey: settings.composerWorkingBeamPalette,
      speedScale: settings.composerWorkingBeamSpeed / 100,
      thicknessScale: settings.composerWorkingBeamThickness / 100,
      motion,
      testId: "dsh-pui-composer-beam-preview"
    });
    if (!reactRoot && rootHost) {
      reactRoot = mountReactRoot(rootHost);
    }
    if (reactRoot) {
      reactRoot.render(node);
    }
  }
  const unsub = store.subscribe(scheduleSync);
  unsubscribeObserver = subscribeDomObserver(doc, (records) => {
    const relevant = records.some((r) => {
      const target = r.target;
      return !target?.hasAttribute?.("data-dsh-pui-beam-preview-portal");
    });
    if (relevant) scheduleSync();
  });
  sync();
  return {
    setSlotMounted(mounted) {
      if (slotMounted === mounted) return;
      slotMounted = mounted;
      sync();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      unsub();
      unsubscribeObserver?.();
      unsubscribeObserver = null;
      clearPortal();
      cleanupAccentProbe();
    }
  };
}

// src/client/components/ComposerGitBar.tsx
var import_react3 = __toESM(require("react"), 1);
var MOUNT_ATTR = "data-dsh-pui-git-bar-mount";
function FolderIcon() {
  return /* @__PURE__ */ import_react3.default.createElement("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ import_react3.default.createElement(
    "path",
    {
      d: "M2 4.2C2 3.54 2.54 3 3.2 3H6.1L7.5 4.5H12.8C13.46 4.5 14 5.04 14 5.7V11.8C14 12.46 13.46 13 12.8 13H3.2C2.54 13 2 12.46 2 11.8V4.2Z",
      stroke: "currentColor",
      strokeWidth: "1.35",
      strokeLinejoin: "round"
    }
  ));
}
function WorktreeIcon() {
  return /* @__PURE__ */ import_react3.default.createElement("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ import_react3.default.createElement("circle", { cx: "4.5", cy: "3.75", r: "1.5", stroke: "currentColor", strokeWidth: "1.3" }), /* @__PURE__ */ import_react3.default.createElement("circle", { cx: "4.5", cy: "12.25", r: "1.5", stroke: "currentColor", strokeWidth: "1.3" }), /* @__PURE__ */ import_react3.default.createElement("circle", { cx: "11.5", cy: "7.5", r: "1.5", stroke: "currentColor", strokeWidth: "1.3" }), /* @__PURE__ */ import_react3.default.createElement(
    "path",
    {
      d: "M4.5 5.25V10.75M4.5 7.5H10",
      stroke: "currentColor",
      strokeWidth: "1.3",
      strokeLinecap: "round"
    }
  ));
}
function BranchIcon() {
  return /* @__PURE__ */ import_react3.default.createElement("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ import_react3.default.createElement("circle", { cx: "5", cy: "4", r: "1.6", stroke: "currentColor", strokeWidth: "1.3" }), /* @__PURE__ */ import_react3.default.createElement("circle", { cx: "5", cy: "12", r: "1.6", stroke: "currentColor", strokeWidth: "1.3" }), /* @__PURE__ */ import_react3.default.createElement("circle", { cx: "11.5", cy: "6", r: "1.6", stroke: "currentColor", strokeWidth: "1.3" }), /* @__PURE__ */ import_react3.default.createElement(
    "path",
    {
      d: "M5 5.6V10.4M11.5 7.6C11.5 9.5 9.5 10 6.6 10",
      stroke: "currentColor",
      strokeWidth: "1.3",
      strokeLinecap: "round"
    }
  ));
}
function ChevronDownIcon() {
  return /* @__PURE__ */ import_react3.default.createElement("svg", { width: "11", height: "11", viewBox: "0 0 12 12", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ import_react3.default.createElement(
    "path",
    {
      d: "M3 4.5L6 7.5L9 4.5",
      stroke: "currentColor",
      strokeWidth: "1.4",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }
  ));
}
function SearchIcon() {
  return /* @__PURE__ */ import_react3.default.createElement("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ import_react3.default.createElement("circle", { cx: "7", cy: "7", r: "4.5", stroke: "currentColor", strokeWidth: "1.3" }), /* @__PURE__ */ import_react3.default.createElement("path", { d: "M10.5 10.5L13.5 13.5", stroke: "currentColor", strokeWidth: "1.3", strokeLinecap: "round" }));
}
function RefreshIcon() {
  return /* @__PURE__ */ import_react3.default.createElement("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ import_react3.default.createElement(
    "path",
    {
      d: "M13 8a5 5 0 1 1-1.46-3.54M13 2.8v2.9h-2.9",
      stroke: "currentColor",
      strokeWidth: "1.3",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }
  ));
}
function CheckIcon() {
  return /* @__PURE__ */ import_react3.default.createElement("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ import_react3.default.createElement(
    "path",
    {
      d: "M3.5 8.5L6.5 11.5L12.5 5",
      stroke: "currentColor",
      strokeWidth: "1.5",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }
  ));
}
async function fetchGitContext(targetPath, { force = false, fetchImpl = fetch } = {}) {
  if (!targetPath) return null;
  const qs = new URLSearchParams({ path: targetPath, ...force ? { force: "1" } : {} });
  const res = await fetchImpl(`/__pui/git/context?${qs.toString()}`, {
    method: "GET",
    credentials: "same-origin"
  });
  if (!res.ok) return null;
  const payload = await res.json();
  return payload?.git ?? null;
}
async function fetchBranches(targetPath, { fetchImpl = fetch } = {}) {
  const qs = new URLSearchParams({ path: targetPath });
  const res = await fetchImpl(`/__pui/git/branches?${qs.toString()}`, {
    method: "GET",
    credentials: "same-origin"
  });
  return await res.json();
}
async function switchBranch(targetPath, branch, { fetchImpl = fetch } = {}) {
  const res = await fetchImpl("/__pui/git/switch", {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ path: targetPath, branch })
  });
  return await res.json();
}
async function openFolderOnHost(targetPath, { fetchImpl = fetch } = {}) {
  if (!targetPath) return { ok: false };
  try {
    const res = await fetchImpl("/__pui/git/open-folder", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path: targetPath })
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok || payload?.ok === false) {
      return { ok: false, error: payload?.error };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : void 0 };
  }
}
function formatBranchDisplay(git) {
  if (git.detached) {
    return git.headSha ? `@${git.headSha}` : "HEAD";
  }
  return git.branch || "";
}
function ComposerGitBarView({ store, bridge, fetchImpl = fetch }) {
  const storeSnap = (0, import_react3.useSyncExternalStore)(store.subscribe, store.getSnapshot, store.getSnapshot);
  const bridgeSnap = (0, import_react3.useSyncExternalStore)(bridge.subscribe, bridge.getSnapshot, bridge.getSnapshot);
  const [git, setGit] = (0, import_react3.useState)(null);
  const [branchOpen, setBranchOpen] = (0, import_react3.useState)(false);
  const [branches, setBranches] = (0, import_react3.useState)(null);
  const [loadingBranches, setLoadingBranches] = (0, import_react3.useState)(false);
  const [switching, setSwitching] = (0, import_react3.useState)("");
  const [query, setQuery] = (0, import_react3.useState)("");
  const [errorMsg, setErrorMsg] = (0, import_react3.useState)("");
  const [activeIndex, setActiveIndex] = (0, import_react3.useState)(-1);
  const [popoverCoords, setPopoverCoords] = (0, import_react3.useState)({ top: 0, left: 0, openAbove: false });
  const triggerRef = (0, import_react3.useRef)(null);
  const popoverRef = (0, import_react3.useRef)(null);
  const searchRef = (0, import_react3.useRef)(null);
  const mountedRef = (0, import_react3.useRef)(true);
  (0, import_react3.useEffect)(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const { settings } = storeSnap;
  const activeRecord = bridgeSnap.mainSessionId ? bridgeSnap.sessionsById.get(bridgeSnap.mainSessionId) : void 0;
  const activePath = activeRecord?.workspacePath ?? activeRecord?.cwd ?? "";
  const enabled = Boolean(settings.enabled && settings.composerGitBar && activePath && !activeRecord?.blank);
  const refreshContext = (0, import_react3.useCallback)(
    async (force = false) => {
      if (!enabled || !activePath) {
        if (mountedRef.current) setGit(null);
        return;
      }
      try {
        const next = await fetchGitContext(activePath, { force, fetchImpl });
        if (mountedRef.current) {
          setGit(next);
        }
      } catch {
      }
    },
    [enabled, activePath, fetchImpl]
  );
  (0, import_react3.useEffect)(() => {
    setBranchOpen(false);
    setBranches(null);
    setErrorMsg("");
    void refreshContext(false);
  }, [activePath, enabled, refreshContext]);
  (0, import_react3.useEffect)(() => {
    if (!enabled) return;
    let timer = null;
    const scheduleRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        if (!document.hidden) void refreshContext(true);
      }, 180);
    };
    const win = typeof window !== "undefined" ? window : void 0;
    win?.addEventListener?.("focus", scheduleRefresh);
    document.addEventListener?.("visibilitychange", scheduleRefresh);
    return () => {
      if (timer) clearTimeout(timer);
      win?.removeEventListener?.("focus", scheduleRefresh);
      document.removeEventListener?.("visibilitychange", scheduleRefresh);
    };
  }, [enabled, refreshContext]);
  const loadBranchList = (0, import_react3.useCallback)(async () => {
    if (!activePath) return;
    setLoadingBranches(true);
    setErrorMsg("");
    try {
      const res = await fetchBranches(activePath, { fetchImpl });
      if (!mountedRef.current) return;
      if (res.ok && Array.isArray(res.branches)) {
        setBranches(res.branches);
        if (res.git) setGit(res.git);
      } else {
        setBranches([]);
        setErrorMsg(res.error ?? store.t("git.switchFailed"));
      }
    } catch {
      if (mountedRef.current) {
        setBranches([]);
        setErrorMsg(store.t("git.switchFailed"));
      }
    } finally {
      if (mountedRef.current) setLoadingBranches(false);
    }
  }, [activePath, fetchImpl, store]);
  const updatePopoverPosition = (0, import_react3.useCallback)(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const width = popoverRef.current?.offsetWidth || 292;
    const estimatedHeight = popoverRef.current?.offsetHeight || 320;
    const left = Math.max(8, Math.min(rect.left, vw - width - 8));
    const openAbove = rect.bottom + 4 + estimatedHeight > vh - 12 && rect.top - 4 - estimatedHeight >= 12;
    const preferredTop = openAbove ? rect.bottom + 4 : rect.top - 4 - estimatedHeight;
    const top = Math.max(8, Math.min(preferredTop, Math.max(8, vh - estimatedHeight - 8)));
    setPopoverCoords({ top, left, openAbove });
  }, []);
  (0, import_react3.useLayoutEffect)(() => {
    if (branchOpen) updatePopoverPosition();
  }, [branchOpen, branches, loadingBranches, errorMsg, updatePopoverPosition]);
  (0, import_react3.useEffect)(() => {
    if (!branchOpen) return;
    setQuery("");
    setActiveIndex(-1);
    setErrorMsg("");
    updatePopoverPosition();
    void loadBranchList();
    const t = setTimeout(() => {
      searchRef.current?.focus?.();
    }, 10);
    const onPointerDown = (ev) => {
      const target = ev.target;
      if (!target) return;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setBranchOpen(false);
    };
    const onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        setBranchOpen(false);
        triggerRef.current?.focus?.();
      }
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("resize", updatePopoverPosition);
    return () => {
      clearTimeout(t);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("resize", updatePopoverPosition);
    };
  }, [branchOpen, loadBranchList, updatePopoverPosition]);
  if (!enabled || !git) {
    return null;
  }
  const folderLabel = git.isWorktree ? git.worktreeName || git.folderName || git.repoName : git.folderName || git.repoName;
  const branchLabel = formatBranchDisplay(git);
  if (!folderLabel && !branchLabel) {
    return null;
  }
  const formatSwitchError = (res) => {
    if (res.code === "CHECKOUT_CONFLICT") {
      return res.error ? `${store.t("git.conflict")}: ${res.error}` : store.t("git.conflict");
    }
    if (res.code === "OPERATION_IN_PROGRESS") {
      return store.t("git.operationActive", { op: res.operation ?? git.operation ?? "git" });
    }
    if (res.code === "CHECKED_OUT_IN_WORKTREE") {
      return store.t("git.occupiedIn", { path: res.checkedOutPath ?? "" });
    }
    return res.error ?? store.t("git.switchFailed");
  };
  const handleSelectBranch = async (item) => {
    if (!item || item.checkedOutPath || switching || git.operation) return;
    if (item.current) {
      setBranchOpen(false);
      return;
    }
    setSwitching(item.name);
    setErrorMsg("");
    try {
      const res = await switchBranch(git.path, item.name, { fetchImpl });
      if (!mountedRef.current) return;
      if (res.ok) {
        if (res.git) setGit(res.git);
        setBranchOpen(false);
        void refreshContext(true);
      } else {
        setErrorMsg(formatSwitchError(res));
        void loadBranchList();
      }
    } catch {
      if (mountedRef.current) setErrorMsg(store.t("git.switchFailed"));
    } finally {
      if (mountedRef.current) setSwitching("");
    }
  };
  const q = query.trim().toLowerCase();
  const filteredBranches = (branches ?? []).filter(
    (b) => !q || b.name.toLowerCase().includes(q) || b.checkedOutPath && b.checkedOutPath.toLowerCase().includes(q)
  );
  const branchOptionId = (optionIndex) => `dsh-pui-git-branch-option-${optionIndex}`;
  const isBranchDisabled = (item) => Boolean(item.checkedOutPath) || Boolean(switching) || Boolean(git.operation && !item.current);
  const selectableIndexes = filteredBranches.map((item, optionIndex) => isBranchDisabled(item) ? -1 : optionIndex).filter((optionIndex) => optionIndex >= 0);
  const moveBranchActive = (delta) => {
    if (!selectableIndexes.length) {
      setActiveIndex(-1);
      return;
    }
    const currentPosition = selectableIndexes.indexOf(activeIndex);
    const nextPosition = currentPosition < 0 ? delta > 0 ? 0 : selectableIndexes.length - 1 : (currentPosition + delta + selectableIndexes.length) % selectableIndexes.length;
    const nextIndex = selectableIndexes[nextPosition];
    setActiveIndex(nextIndex);
    const option = document.getElementById(branchOptionId(nextIndex));
    option?.scrollIntoView?.({ block: "nearest" });
  };
  const onBranchSearchKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      moveBranchActive(event.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (event.key === "Enter" && activeIndex >= 0) {
      const activeBranch = filteredBranches[activeIndex];
      if (activeBranch && !isBranchDisabled(activeBranch)) {
        event.preventDefault();
        void handleSelectBranch(activeBranch);
      }
    }
  };
  const popoverNode = branchOpen && typeof document !== "undefined" && document.body ? renderPortal(
    /* @__PURE__ */ import_react3.default.createElement(
      "div",
      {
        ref: popoverRef,
        className: "dsh-pui-git-pop",
        role: "dialog",
        "aria-label": store.t("git.switchBranch"),
        "data-testid": "dsh-pui-composer-git-popover",
        "data-dsh-pui-git-popover": "true",
        "data-placement": popoverCoords.openAbove ? "top" : "bottom",
        style: {
          left: `${popoverCoords.left}px`,
          top: `${popoverCoords.top}px`
        }
      },
      /* @__PURE__ */ import_react3.default.createElement("div", { className: "dsh-pui-git-pop-search" }, /* @__PURE__ */ import_react3.default.createElement(SearchIcon, null), /* @__PURE__ */ import_react3.default.createElement(
        "input",
        {
          ref: searchRef,
          type: "text",
          value: query,
          "data-testid": "dsh-pui-composer-git-search",
          placeholder: store.t("git.searchBranches"),
          "aria-label": store.t("git.searchBranches"),
          "aria-activedescendant": activeIndex >= 0 && filteredBranches[activeIndex] ? branchOptionId(activeIndex) : void 0,
          onChange: (e) => {
            setQuery(e.target.value);
            setActiveIndex(-1);
          },
          onKeyDown: onBranchSearchKeyDown
        }
      )),
      /* @__PURE__ */ import_react3.default.createElement("div", { className: "dsh-pui-git-pop-meta" }, /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-pop-count", "data-testid": "dsh-pui-composer-git-count" }, store.t("git.branchCount", {
        count: filteredBranches.length,
        total: (branches ?? []).length
      })), git.dirty ? /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-dirty-summary", "data-testid": "dsh-pui-composer-git-dirty-summary" }, store.t("git.dirtySummary")) : null, /* @__PURE__ */ import_react3.default.createElement(
        "button",
        {
          type: "button",
          className: "dsh-pui-git-refresh",
          "data-testid": "dsh-pui-composer-git-refresh",
          disabled: loadingBranches,
          "aria-label": store.t("git.refreshBranches"),
          title: store.t("git.refreshBranches"),
          onClick: () => {
            void loadBranchList();
            void refreshContext(true);
          }
        },
        /* @__PURE__ */ import_react3.default.createElement(RefreshIcon, null)
      )),
      /* @__PURE__ */ import_react3.default.createElement("div", { className: "dsh-pui-git-pop-body", role: "listbox", "aria-label": store.t("git.switchBranch") }, git.repoName ? /* @__PURE__ */ import_react3.default.createElement("div", { className: "dsh-pui-git-pop-repo" }, /* @__PURE__ */ import_react3.default.createElement(FolderIcon, null), /* @__PURE__ */ import_react3.default.createElement("span", { title: git.gitRootPath || git.path }, git.repoName)) : null, git.operation ? /* @__PURE__ */ import_react3.default.createElement("div", { className: "dsh-pui-git-pop-notice" }, store.t("git.operationActive", { op: git.operation })) : null, errorMsg ? /* @__PURE__ */ import_react3.default.createElement(
        "div",
        {
          className: "dsh-pui-git-pop-notice",
          "data-tone": "error",
          role: "alert",
          "data-testid": "dsh-pui-composer-git-error"
        },
        errorMsg
      ) : null, loadingBranches && branches === null ? /* @__PURE__ */ import_react3.default.createElement("div", { className: "dsh-pui-git-pop-empty" }, store.t("git.branchesLoading")) : null, !loadingBranches && branches !== null && filteredBranches.length === 0 ? /* @__PURE__ */ import_react3.default.createElement("div", { className: "dsh-pui-git-pop-empty" }, store.t("git.noBranches")) : null, filteredBranches.map((item, optionIndex) => {
        const occupied = Boolean(item.checkedOutPath);
        const busy = switching === item.name;
        const disabled = isBranchDisabled(item);
        return /* @__PURE__ */ import_react3.default.createElement(
          "button",
          {
            key: item.name,
            id: branchOptionId(optionIndex),
            type: "button",
            role: "option",
            "aria-selected": item.current ? "true" : "false",
            disabled,
            className: "dsh-pui-git-branch-row",
            "data-current": item.current ? "true" : "false",
            "data-active": optionIndex === activeIndex ? "true" : "false",
            "data-testid": `dsh-pui-composer-git-branch-${item.name}`,
            onMouseEnter: () => {
              if (!disabled) setActiveIndex(optionIndex);
            },
            onClick: () => void handleSelectBranch(item)
          },
          /* @__PURE__ */ import_react3.default.createElement(BranchIcon, null),
          /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-branch-main" }, /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-branch-title", title: item.name }, item.name), occupied ? /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-branch-sub", title: item.checkedOutPath }, store.t("git.occupiedIn", { path: item.checkedOutPath })) : null),
          busy ? /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-branch-right" }, store.t("git.switching")) : item.current ? /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-branch-right" }, /* @__PURE__ */ import_react3.default.createElement(CheckIcon, null)) : null
        );
      }))
    ),
    document.body
  ) : null;
  return /* @__PURE__ */ import_react3.default.createElement("div", { className: "dsh-pui-git-pill", "data-testid": "dsh-pui-composer-git-pill" }, folderLabel ? /* @__PURE__ */ import_react3.default.createElement(
    "button",
    {
      type: "button",
      className: `dsh-pui-git-item${git.missing ? "" : " dsh-pui-git-item-btn"}`,
      disabled: git.missing,
      title: git.missing ? git.path : `${git.path} — ${store.t("git.openFolder")}`,
      "aria-label": `${folderLabel} — ${store.t("git.openFolder")}`,
      "data-testid": "dsh-pui-composer-git-folder",
      onClick: () => {
        if (!git.missing) {
          setErrorMsg("");
          void openFolderOnHost(git.path, { fetchImpl }).then((res) => {
            if (!res.ok && mountedRef.current) {
              setErrorMsg(res.error ?? store.t("git.openFolderFailed"));
            }
          });
        }
      }
    },
    git.isWorktree ? /* @__PURE__ */ import_react3.default.createElement(WorktreeIcon, null) : /* @__PURE__ */ import_react3.default.createElement(FolderIcon, null),
    /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-name" }, folderLabel),
    git.isWorktree ? /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-tag", "data-testid": "dsh-pui-composer-git-wt-tag" }, store.t("git.worktree")) : null,
    git.missing ? /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-tag", "data-tone": "error" }, store.t("git.missing")) : null
  ) : null, git.available && branchLabel ? /* @__PURE__ */ import_react3.default.createElement(
    "button",
    {
      ref: triggerRef,
      type: "button",
      className: "dsh-pui-git-trigger",
      "aria-expanded": branchOpen ? "true" : "false",
      "aria-label": store.t("git.switchBranch"),
      "data-testid": "dsh-pui-composer-git-trigger",
      onClick: () => setBranchOpen((o) => !o)
    },
    /* @__PURE__ */ import_react3.default.createElement(BranchIcon, null),
    /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-branch", title: branchLabel }, branchLabel),
    git.dirty ? /* @__PURE__ */ import_react3.default.createElement(
      "span",
      {
        className: "dsh-pui-git-dirty-dot",
        title: store.t("git.dirty"),
        "data-testid": "dsh-pui-composer-git-dirty"
      }
    ) : null,
    git.ahead > 0 ? /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-tag", title: store.t("git.ahead", { count: git.ahead }) }, "↑", git.ahead) : null,
    git.behind > 0 ? /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-tag", title: store.t("git.behind", { count: git.behind }) }, "↓", git.behind) : null,
    git.operation ? /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-tag", "data-tone": "warn" }, git.operation) : null,
    /* @__PURE__ */ import_react3.default.createElement(ChevronDownIcon, null)
  ) : null, !branchOpen && errorMsg ? /* @__PURE__ */ import_react3.default.createElement("span", { className: "dsh-pui-git-tag", "data-tone": "error", role: "status", title: errorMsg }, errorMsg) : null, popoverNode);
}
function createComposerDockProbeComponent({
  bridge
}) {
  return function ComposerDockProbeComponent(props) {
    const sessionsCacheRef = (0, import_react3.useRef)(void 0);
    const workspacesCacheRef = (0, import_react3.useRef)(void 0);
    const statusesCacheRef = (0, import_react3.useRef)(void 0);
    const selectSessions = (0, import_react3.useCallback)((raw) => {
      const prev = sessionsCacheRef.current;
      if (prev && equalBridgeSessionList(prev, raw)) return prev;
      const next = selectBridgeSessionList(raw);
      sessionsCacheRef.current = next;
      return next;
    }, []);
    const selectWorkspaces = (0, import_react3.useCallback)((raw) => {
      const prev = workspacesCacheRef.current;
      if (prev && equalBridgeWorkspaceList(prev, raw)) return prev;
      const next = selectBridgeWorkspaceList(raw);
      workspacesCacheRef.current = next;
      return next;
    }, []);
    const selectStatuses = (0, import_react3.useCallback)(
      (raw) => {
        const prev = statusesCacheRef.current;
        if (prev && equalBridgeSessionStatuses(prev, raw)) return prev;
        const next = selectBridgeSessionStatuses(raw);
        statusesCacheRef.current = next;
        return next;
      },
      []
    );
    const sessionsSnap = props.useSessions?.(selectSessions, equalBridgeSessionList);
    const workspacesSnap = props.useWorkspaces?.(selectWorkspaces, equalBridgeWorkspaceList);
    const statusesMap = props.useSessionStatus?.(selectStatuses, equalBridgeSessionStatuses);
    (0, import_react3.useEffect)(() => {
      if (sessionsSnap) bridge.setSessionsSnapshot(sessionsSnap);
    }, [sessionsSnap]);
    (0, import_react3.useEffect)(() => {
      if (workspacesSnap) bridge.setWorkspacesSnapshot(workspacesSnap);
    }, [workspacesSnap]);
    (0, import_react3.useEffect)(() => {
      if (statusesMap) bridge.setSessionStatuses(statusesMap);
    }, [statusesMap]);
    return null;
  };
}
function createComposerGitBarEnhancer({
  store,
  bridge,
  doc = typeof document !== "undefined" ? document : void 0
}) {
  let disposed = false;
  let mountContainer = null;
  let reactRoot = null;
  let unsubscribeObserver = null;
  let syncScheduled = false;
  function scheduleSync() {
    if (disposed || syncScheduled) return;
    syncScheduled = true;
    const run = () => {
      syncScheduled = false;
      if (!disposed) sync();
    };
    if (typeof queueMicrotask === "function") queueMicrotask(run);
    else void Promise.resolve().then(run);
  }
  function unmountPortal() {
    if (reactRoot) {
      try {
        reactRoot.unmount();
      } catch {
      }
      reactRoot = null;
    }
    if (mountContainer) {
      try {
        mountContainer.remove();
      } catch {
      }
      mountContainer = null;
    }
  }
  function sync() {
    if (disposed || !doc) return;
    const { settings } = store.getSnapshot();
    const snap = bridge.getSnapshot();
    const record = snap.mainSessionId ? snap.sessionsById.get(snap.mainSessionId) : void 0;
    const hasPath = Boolean((record?.workspacePath ?? record?.cwd) && !record?.blank);
    if (!settings.enabled || !settings.composerGitBar || !hasPath) {
      unmountPortal();
      return;
    }
    const card = doc.querySelector("[data-composer-card]");
    const parent = card?.parentElement;
    if (!card || !parent) {
      unmountPortal();
      return;
    }
    if (!mountContainer || mountContainer.parentElement !== parent || mountContainer.nextElementSibling !== card) {
      unmountPortal();
      mountContainer = doc.createElement("div");
      mountContainer.setAttribute(MOUNT_ATTR, "true");
      parent.insertBefore(mountContainer, card);
    }
    if (!reactRoot) {
      reactRoot = mountReactRoot(mountContainer);
    }
    if (reactRoot) {
      reactRoot.render(
        import_react3.default.createElement(ComposerGitBarView, {
          store,
          bridge
        })
      );
    }
  }
  const unsubStore = store.subscribe(sync);
  const unsubBridge = bridge.subscribe(sync);
  unsubscribeObserver = subscribeDomObserver(doc, (records) => {
    const relevant = records.some((r) => {
      const target = r.target;
      return !target?.hasAttribute?.(MOUNT_ATTR) && !target?.closest?.(`[${MOUNT_ATTR}="true"]`) && !target?.hasAttribute?.("data-dsh-pui-git-popover");
    });
    if (relevant) scheduleSync();
  });
  sync();
  return {
    sync,
    dispose() {
      if (disposed) return;
      disposed = true;
      unsubStore();
      unsubBridge();
      unsubscribeObserver?.();
      unsubscribeObserver = null;
      unmountPortal();
      if (doc) {
        for (const stale of doc.querySelectorAll(`[${MOUNT_ATTR}="true"]`)) {
          stale.remove();
        }
        for (const stalePop of doc.querySelectorAll('[data-dsh-pui-git-popover="true"]')) {
          stalePop.remove();
        }
      }
    }
  };
}

// src/client/components/OverviewPinButton.tsx
var import_react4 = __toESM(require("react"), 1);
function PinIcon({ pinned }) {
  return /* @__PURE__ */ import_react4.default.createElement("svg", { width: "15", height: "15", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ import_react4.default.createElement(
    "path",
    {
      d: "M5.5 2.5H10.5L9.75 6.5L12 8.75V10H8.5V13.75L8 14.5L7.5 13.75V10H4V8.75L6.25 6.5L5.5 2.5Z",
      fill: pinned ? "currentColor" : "none",
      stroke: "currentColor",
      strokeWidth: "1.25",
      strokeLinejoin: "round"
    }
  ));
}
function createOverviewPinButtonComponent({
  store
}) {
  return function OverviewPinButton(_props) {
    const snap = (0, import_react4.useSyncExternalStore)(store.subscribe, store.getSnapshot, store.getSnapshot);
    const { settings } = snap;
    if (!settings.enabled) return null;
    const pinned = Boolean(settings.pinOverview);
    const label = pinned ? store.t("overview.unpin") : store.t("overview.pin");
    return /* @__PURE__ */ import_react4.default.createElement(
      "button",
      {
        type: "button",
        className: "dsh-pui-pin-btn",
        "aria-pressed": pinned ? "true" : "false",
        "aria-label": label,
        title: label,
        "data-testid": "dsh-pui-overview-pin-button",
        onClick: () => {
          void store.update({ pinOverview: !pinned });
        }
      },
      /* @__PURE__ */ import_react4.default.createElement(PinIcon, { pinned })
    );
  };
}

// src/client/components/RunningGroup.tsx
var import_react5 = __toESM(require("react"), 1);

// src/client/running-group-state.ts
var MAX_RETAINED = 20;
var MAX_DISMISSED = 64;
function pruneOldest(map, limit) {
  while (map.size > limit) {
    const firstKey = map.keys().next().value;
    if (firstKey === void 0) break;
    map.delete(firstKey);
  }
}
function toRunningItem(record, status, mainSessionId) {
  return {
    id: record.id,
    title: record.title || record.id,
    workspaceId: record.workspaceId,
    workspaceName: record.workspaceName,
    workspacePath: record.workspacePath,
    status,
    activeSubagents: status === "read" || status === "unread" ? 0 : record.status.activeSubagentCount,
    updatedAtMs: record.updatedAtMs,
    createdAtMs: record.createdAtMs,
    isCurrent: record.id === mainSessionId
  };
}
function statusRank(status) {
  switch (status) {
    case "waiting":
      return 0;
    case "unread":
    case "read":
      return 1;
    case "running":
      return 2;
  }
}
var RunningGroupStateMachine = class {
  activeOrder = /* @__PURE__ */ new Map();
  retainedItems = /* @__PURE__ */ new Map();
  lastSeenUnread = /* @__PURE__ */ new Map();
  lastSeenActive = /* @__PURE__ */ new Map();
  viewedFinished = /* @__PURE__ */ new Map();
  dismissed = /* @__PURE__ */ new Map();
  nextOrder = 1;
  pointerInGroup = false;
  lastMainSessionId;
  isPointerInGroup() {
    return this.pointerInGroup;
  }
  /**
   * Updates hover pointer freeze state. When leaving while `keepRead` is off,
   * flushes non-current retained items and returns true if visibility changed.
   */
  setPointerInGroup(inside, keepRead) {
    const wasIn = this.pointerInGroup;
    this.pointerInGroup = inside;
    if (!inside && wasIn && !keepRead) {
      return this.flushNonCurrentRetained();
    }
    return false;
  }
  flushNonCurrentRetained() {
    if (this.pointerInGroup || this.retainedItems.size === 0) return false;
    let changed = false;
    for (const [id] of [...this.retainedItems.entries()]) {
      if (id !== this.lastMainSessionId) {
        this.retainedItems.delete(id);
        changed = true;
      }
    }
    return changed;
  }
  noteOpenSession(sessionId, snapshot, opts) {
    if (!sessionId || !opts.enabled || !opts.sidebarRunningGroup) return;
    const record = snapshot.sessionsById.get(sessionId);
    if (!record || record.archived || record.blank) return;
    const keepRead = Boolean(opts.sidebarRunningGroupKeepRead);
    const keepUnread = Boolean(opts.sidebarRunningGroupKeepUnread);
    if (!keepRead && !keepUnread) return;
    if (this.dismissed.get(sessionId)?.hard) return;
    const isLiveRunning = record.status.waiting || record.status.running || record.status.activeSubagentCount > 0;
    if (isLiveRunning) return;
    if (record.status.completionUnread) {
      this.dismissed.delete(sessionId);
      const item = toRunningItem(record, "read", snapshot.mainSessionId);
      if (keepRead) {
        this.lastSeenUnread.set(sessionId, { item, viewed: true });
      } else if (keepUnread) {
        this.rememberRead(item, false);
      }
    }
  }
  noteViewedFinished(sessionId, snapshot, opts) {
    if (!sessionId || !opts.enabled || !opts.sidebarRunningGroup || !opts.sidebarRunningGroupKeepRead) {
      return false;
    }
    if (this.dismissed.has(sessionId)) return false;
    const record = snapshot.sessionsById.get(sessionId);
    if (record && record.archived) return false;
    const fallback = this.lastSeenActive.get(sessionId) ?? this.lastSeenUnread.get(sessionId)?.item ?? (record ? toRunningItem(record, "read", snapshot.mainSessionId) : void 0);
    if (!fallback) return false;
    this.viewedFinished.set(sessionId, fallback);
    pruneOldest(this.viewedFinished, MAX_DISMISSED);
    return true;
  }
  dismissRead(sessionId, snapshot) {
    if (!sessionId) return false;
    const prevRetained = this.retainedItems.get(sessionId);
    const removedRetained = this.retainedItems.delete(sessionId);
    const prevSeenActive = this.lastSeenActive.get(sessionId);
    const prevUnread = this.lastSeenUnread.get(sessionId)?.item;
    const removedTransient = this.lastSeenUnread.delete(sessionId) || this.viewedFinished.delete(sessionId);
    this.lastSeenActive.delete(sessionId);
    const record = snapshot.sessionsById.get(sessionId);
    const atMs = Math.max(
      prevRetained?.item.updatedAtMs ?? 0,
      prevSeenActive?.updatedAtMs ?? 0,
      prevUnread?.updatedAtMs ?? 0,
      record?.updatedAtMs ?? 0
    );
    const subagentCount = Math.max(
      prevRetained?.item.activeSubagents ?? 0,
      prevSeenActive?.activeSubagents ?? 0,
      record?.status.activeSubagentCount ?? 0
    );
    this.recordDismissed(sessionId, {
      atMs,
      subagentCount,
      hard: false,
      fromActive: Boolean(prevSeenActive || prevRetained?.fromActive)
    });
    return removedRetained || removedTransient;
  }
  clearAllRead(snapshot) {
    let cleared = 0;
    for (const [id, entry] of [...this.retainedItems.entries()]) {
      this.recordDismissed(id, {
        atMs: Math.max(entry.item.updatedAtMs, snapshot.sessionsById.get(id)?.updatedAtMs ?? 0),
        subagentCount: entry.item.activeSubagents,
        hard: false,
        fromActive: entry.fromActive
      });
      cleared += 1;
    }
    for (const [id, seen] of [...this.lastSeenUnread.entries()]) {
      if (seen.viewed) {
        seen.viewed = false;
        this.recordDismissed(id, {
          atMs: Math.max(seen.item.updatedAtMs, snapshot.sessionsById.get(id)?.updatedAtMs ?? 0),
          subagentCount: 0,
          hard: false,
          fromActive: false
        });
        cleared += 1;
      }
    }
    for (const [id, fallback] of [...this.viewedFinished.entries()]) {
      this.recordDismissed(id, {
        atMs: Math.max(fallback.updatedAtMs, snapshot.sessionsById.get(id)?.updatedAtMs ?? 0),
        subagentCount: fallback.activeSubagents,
        hard: this.lastSeenActive.has(id) ? false : false,
        fromActive: this.lastSeenActive.has(id)
      });
      cleared += 1;
    }
    this.retainedItems.clear();
    this.viewedFinished.clear();
    return cleared;
  }
  clearAll() {
    this.activeOrder.clear();
    this.retainedItems.clear();
    this.lastSeenUnread.clear();
    this.lastSeenActive.clear();
    this.viewedFinished.clear();
    this.dismissed.clear();
    this.pointerInGroup = false;
  }
  computeVisible(snapshot, opts, isWindowFocused = true) {
    this.lastMainSessionId = snapshot.mainSessionId;
    if (!opts.enabled || !opts.sidebarRunningGroup) {
      this.clearAll();
      return {
        items: [],
        activeCount: 0,
        hasRunning: false,
        hasUnread: false,
        hasRead: false
      };
    }
    const keepUnread = Boolean(opts.sidebarRunningGroupKeepUnread);
    const keepRead = Boolean(opts.sidebarRunningGroupKeepRead);
    const activeId = snapshot.mainSessionId ?? "";
    const runningById = /* @__PURE__ */ new Map();
    const unreadById = /* @__PURE__ */ new Map();
    for (const record of snapshot.sessionsById.values()) {
      if (record.archived || record.blank) continue;
      if (record.status.waiting) {
        runningById.set(record.id, toRunningItem(record, "waiting", snapshot.mainSessionId));
      } else if (record.status.running || record.status.activeSubagentCount > 0) {
        runningById.set(record.id, toRunningItem(record, "running", snapshot.mainSessionId));
      } else if ((keepUnread || keepRead) && record.status.completionUnread) {
        unreadById.set(record.id, toRunningItem(record, "unread", snapshot.mainSessionId));
      }
    }
    const isLive = (id) => runningById.has(id) || unreadById.has(id);
    for (const id of [...this.activeOrder.keys()]) {
      if (!runningById.has(id)) {
        this.activeOrder.delete(id);
      }
    }
    const arrivals = [];
    for (const [id, item] of runningById) {
      if (!this.activeOrder.has(id)) {
        arrivals.push(item);
      }
    }
    if (arrivals.length > 1) {
      arrivals.sort(
        (a, b) => b.updatedAtMs - a.updatedAtMs || a.id.localeCompare(b.id)
      );
    }
    for (const item of arrivals) {
      this.activeOrder.set(item.id, this.nextOrder++);
    }
    for (const [id, entry] of [...this.dismissed.entries()]) {
      const liveRun = runningById.get(id);
      if (liveRun) {
        if (!entry.fromActive || !this.isActiveDismissed(entry, liveRun)) {
          this.dismissed.delete(id);
        }
        continue;
      }
      const liveUnread = unreadById.get(id);
      if (liveUnread) {
        const advanced = !entry.fromActive && liveUnread.updatedAtMs > entry.atMs;
        if (advanced) {
          this.dismissed.delete(id);
        } else {
          entry.fromActive = false;
          entry.atMs = Math.max(entry.atMs, liveUnread.updatedAtMs);
        }
      }
    }
    if (!keepUnread && !keepRead) {
      this.retainedItems.clear();
      this.lastSeenUnread.clear();
      this.lastSeenActive.clear();
      this.viewedFinished.clear();
      this.dismissed.clear();
    } else {
      if (!keepRead) {
        this.lastSeenActive.clear();
        this.viewedFinished.clear();
        this.dismissed.clear();
      }
      for (const [id, seen] of [...this.lastSeenUnread.entries()]) {
        if (isLive(id)) continue;
        this.lastSeenUnread.delete(id);
        const confirmed = this.viewedFinished.delete(id);
        if (this.dismissed.has(id)) continue;
        const rec = snapshot.sessionsById.get(id);
        if (rec?.archived) continue;
        if (id === activeId || !keepRead && this.pointerInGroup || keepRead && (seen.viewed || confirmed)) {
          this.rememberRead(seen.item, false);
        }
      }
      if (keepRead) {
        for (const [id, prevActiveItem] of [...this.lastSeenActive.entries()]) {
          if (runningById.has(id)) continue;
          this.lastSeenActive.delete(id);
          if (unreadById.has(id) || this.dismissed.has(id)) continue;
          const rec = snapshot.sessionsById.get(id);
          if (!rec || rec.archived) {
            this.viewedFinished.delete(id);
            continue;
          }
          if (this.viewedFinished.delete(id) || id === activeId && isWindowFocused) {
            this.rememberRead(prevActiveItem, true);
          }
        }
        for (const [id, fallback] of [...this.viewedFinished.entries()]) {
          if (isLive(id)) continue;
          this.viewedFinished.delete(id);
          const rec = snapshot.sessionsById.get(id);
          if (this.dismissed.has(id) || !rec || rec.archived) continue;
          this.rememberRead(fallback, false);
        }
      }
      const retainedHitUnread = /* @__PURE__ */ new Set();
      for (const [id] of [...this.retainedItems.entries()]) {
        const rec = snapshot.sessionsById.get(id);
        const invalidated = !rec || rec.archived;
        if (keepRead && !invalidated && unreadById.has(id)) {
          retainedHitUnread.add(id);
        }
        if (isLive(id) || invalidated || !keepRead && !this.pointerInGroup && id !== activeId) {
          this.retainedItems.delete(id);
        }
      }
      if (keepRead) {
        for (const [id, item] of runningById) {
          if (!this.dismissed.has(id)) {
            this.lastSeenActive.set(id, item);
          }
        }
      }
      for (const [id, item] of unreadById) {
        if (this.dismissed.has(id)) {
          this.lastSeenUnread.delete(id);
          continue;
        }
        const prev = this.lastSeenUnread.get(id);
        const viewed = Boolean(keepRead && (prev?.viewed || retainedHitUnread.has(id) || this.viewedFinished.delete(id)));
        this.lastSeenUnread.set(id, { item, viewed });
      }
    }
    if (keepRead) {
      pruneOldest(this.retainedItems, MAX_RETAINED);
    }
    const seenIds = /* @__PURE__ */ new Set();
    const merged = [];
    for (const item of runningById.values()) {
      seenIds.add(item.id);
      merged.push(item);
    }
    if (keepUnread) {
      for (const item of unreadById.values()) {
        if (seenIds.has(item.id) || this.dismissed.has(item.id)) continue;
        seenIds.add(item.id);
        merged.push(item);
      }
    }
    for (const [id, entry] of this.retainedItems) {
      if (seenIds.has(id) || this.dismissed.has(id)) continue;
      seenIds.add(id);
      const fresh = snapshot.sessionsById.get(id);
      const hydrated = fresh ? toRunningItem(fresh, "read", snapshot.mainSessionId) : { ...entry.item, status: "read", isCurrent: id === activeId };
      merged.push(hydrated);
    }
    merged.sort((a, b) => {
      const rankDiff = statusRank(a.status) - statusRank(b.status);
      if (rankDiff !== 0) return rankDiff;
      if (a.status === "waiting" || a.status === "running") {
        const orderDiff = (this.activeOrder.get(a.id) ?? 0) - (this.activeOrder.get(b.id) ?? 0);
        if (orderDiff !== 0) return orderDiff;
      }
      return b.updatedAtMs - a.updatedAtMs || a.id.localeCompare(b.id);
    });
    const hasRunning = merged.some((it) => it.status === "running" || it.status === "waiting");
    const hasUnread = merged.some((it) => it.status === "unread" || it.status === "read");
    const hasRead = keepRead && merged.some((it) => it.status === "read");
    const activeCount = merged.filter((it) => it.status !== "read").length;
    return {
      items: merged,
      activeCount,
      hasRunning,
      hasUnread,
      hasRead
    };
  }
  rememberRead(item, fromActive) {
    const entry = {
      item: { ...item, status: "read", activeSubagents: 0 },
      fromActive
    };
    this.retainedItems.set(item.id, entry);
    pruneOldest(this.retainedItems, MAX_RETAINED);
  }
  recordDismissed(id, entry) {
    const prev = this.dismissed.get(id);
    this.dismissed.set(id, {
      atMs: Math.max(prev?.atMs ?? 0, entry.atMs),
      subagentCount: Math.max(prev?.subagentCount ?? 0, entry.subagentCount),
      hard: Boolean(entry.hard || prev?.hard),
      fromActive: entry.fromActive
    });
    pruneOldest(this.dismissed, MAX_DISMISSED);
  }
  isActiveDismissed(entry, item) {
    if (!entry.fromActive) return false;
    if (item.updatedAtMs > entry.atMs || item.activeSubagents > entry.subagentCount) {
      return false;
    }
    return true;
  }
};

// src/client/components/RunningGroup.tsx
var MONITOR_HEIGHT_STORAGE_KEY = "dsh.power-ui.monitorHeight";
var MOUNT_ATTR2 = "data-dsh-pui-running-group-mount";
var MIN_LIST_HEIGHT = 88;
var DEFAULT_LIST_HEIGHT = 212;
var RAIL_MIN_WIDTH = 120;
var EMPTY_RUNNING_GROUP_VIEW = {
  items: [],
  activeCount: 0,
  hasRunning: false,
  hasUnread: false,
  hasRead: false
};
function formatRelativeTime(t, updatedAtMs) {
  const elapsed = Math.max(0, Date.now() - updatedAtMs);
  if (elapsed < 6e4) return t("monitor.time.justNow");
  if (elapsed < 36e5) return t("monitor.time.minutesAgo", { count: Math.floor(elapsed / 6e4) });
  if (elapsed < 864e5) return t("monitor.time.hoursAgo", { count: Math.floor(elapsed / 36e5) });
  return t("monitor.time.daysAgo", { count: Math.floor(elapsed / 864e5) });
}
function getMaxListHeight() {
  const vh = typeof window !== "undefined" && Number.isFinite(window.innerHeight) ? window.innerHeight : 800;
  return Math.max(240, Math.round(vh * 0.45));
}
function readStoredMonitorHeight() {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    const raw = window.localStorage.getItem(MONITOR_HEIGHT_STORAGE_KEY);
    if (!raw) return null;
    const num = Number(raw);
    if (!Number.isFinite(num) || num < MIN_LIST_HEIGHT) return null;
    return Math.min(getMaxListHeight(), Math.round(num));
  } catch {
    return null;
  }
}
function writeStoredMonitorHeight(height) {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    if (height === null) {
      window.localStorage.removeItem(MONITOR_HEIGHT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(MONITOR_HEIGHT_STORAGE_KEY, String(height));
    }
  } catch {
  }
}
function ChevronIcon() {
  return /* @__PURE__ */ import_react5.default.createElement(
    "svg",
    {
      width: "12",
      height: "12",
      viewBox: "0 0 12 12",
      fill: "none",
      className: "dsh-pui-run-chev",
      "aria-hidden": "true"
    },
    /* @__PURE__ */ import_react5.default.createElement(
      "path",
      {
        d: "M4.25 2.5L7.75 6L4.25 9.5",
        stroke: "currentColor",
        strokeWidth: "1.5",
        strokeLinecap: "round",
        strokeLinejoin: "round"
      }
    )
  );
}
function FolderMiniIcon() {
  return /* @__PURE__ */ import_react5.default.createElement("svg", { width: "11", height: "11", viewBox: "0 0 12 12", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ import_react5.default.createElement(
    "path",
    {
      d: "M1.5 3.25C1.5 2.83579 1.83579 2.5 2.25 2.5H4.55L5.65 3.75H9.75C10.1642 3.75 10.5 4.08579 10.5 4.5V8.75C10.5 9.16421 10.1642 9.5 9.75 9.5H2.25C1.83579 9.5 1.5 9.16421 1.5 8.75V3.25Z",
      stroke: "currentColor",
      strokeWidth: "1.15",
      strokeLinejoin: "round"
    }
  ));
}
function RunningSpinner() {
  return /* @__PURE__ */ import_react5.default.createElement(
    "span",
    {
      className: "dsh-pui-run-spinner",
      "data-testid": "dsh-pui-run-indicator-running",
      "aria-hidden": "true"
    },
    /* @__PURE__ */ import_react5.default.createElement("span", { className: "dsh-pui-run-spinner-dot" }),
    /* @__PURE__ */ import_react5.default.createElement("span", { className: "dsh-pui-run-spinner-dot" }),
    /* @__PURE__ */ import_react5.default.createElement("span", { className: "dsh-pui-run-spinner-dot" })
  );
}
function RunningGroupPanel({ store, bridge, machine }) {
  const storeSnap = (0, import_react5.useSyncExternalStore)(store.subscribe, store.getSnapshot, store.getSnapshot);
  const bridgeSnap = (0, import_react5.useSyncExternalStore)(bridge.subscribe, bridge.getSnapshot, bridge.getSnapshot);
  const [collapsed, setCollapsed] = (0, import_react5.useState)(false);
  const [listMaxHeight, setListMaxHeight] = (0, import_react5.useState)(
    () => readStoredMonitorHeight() ?? DEFAULT_LIST_HEIGHT
  );
  const [isResizing, setIsResizing] = (0, import_react5.useState)(false);
  const [hoverCard, setHoverCard] = (0, import_react5.useState)(null);
  const [revision, setRevision] = (0, import_react5.useState)(0);
  const [view, setView] = (0, import_react5.useState)(EMPTY_RUNNING_GROUP_VIEW);
  const hoverTimerRef = (0, import_react5.useRef)(0);
  const resizeCleanupRef = (0, import_react5.useRef)(null);
  const previousMainSessionRef = (0, import_react5.useRef)(bridgeSnap.mainSessionId);
  const bumpRevision = (0, import_react5.useCallback)(() => setRevision((r) => r + 1), []);
  (0, import_react5.useEffect)(() => {
    const win = typeof window !== "undefined" ? window : void 0;
    const onFocusChange = () => bumpRevision();
    win?.addEventListener?.("focus", onFocusChange);
    win?.addEventListener?.("blur", onFocusChange);
    document.addEventListener?.("visibilitychange", onFocusChange);
    return () => {
      win?.removeEventListener?.("focus", onFocusChange);
      win?.removeEventListener?.("blur", onFocusChange);
      document.removeEventListener?.("visibilitychange", onFocusChange);
    };
  }, [bumpRevision]);
  const hideHover = (0, import_react5.useCallback)((delayed = false) => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = 0;
    }
    if (!delayed) {
      setHoverCard(null);
      return;
    }
    hoverTimerRef.current = setTimeout(() => {
      hoverTimerRef.current = 0;
      setHoverCard(null);
    }, 100);
  }, []);
  (0, import_react5.useEffect)(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      resizeCleanupRef.current?.();
    };
  }, []);
  const updateListHeight = (0, import_react5.useCallback)((next, persist = true) => {
    if (next === null) {
      setListMaxHeight(DEFAULT_LIST_HEIGHT);
      if (persist) writeStoredMonitorHeight(null);
      return;
    }
    const clamped = Math.max(MIN_LIST_HEIGHT, Math.min(getMaxListHeight(), Math.round(next)));
    setListMaxHeight(clamped);
    if (persist) writeStoredMonitorHeight(clamped);
  }, []);
  const startResize = (0, import_react5.useCallback)(
    (startEvent) => {
      startEvent.preventDefault();
      resizeCleanupRef.current?.();
      const startY = startEvent.clientY;
      const startH = listMaxHeight;
      setIsResizing(true);
      let latestH = startH;
      const onMove = (ev) => {
        latestH = Math.max(
          MIN_LIST_HEIGHT,
          Math.min(getMaxListHeight(), Math.round(startH + (ev.clientY - startY)))
        );
        setListMaxHeight(latestH);
      };
      const finish = () => {
        resizeCleanupRef.current = null;
        setIsResizing(false);
        writeStoredMonitorHeight(latestH);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("pointerup", finish);
        window.removeEventListener("mouseup", finish);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("mousemove", onMove);
      window.addEventListener("pointerup", finish);
      window.addEventListener("mouseup", finish);
      resizeCleanupRef.current = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("pointerup", finish);
        window.removeEventListener("mouseup", finish);
      };
    },
    [listMaxHeight]
  );
  const { settings, sidebarBeamPreview } = storeSnap;
  const opts = {
    enabled: settings.enabled,
    sidebarRunningGroup: settings.sidebarRunningGroup,
    sidebarRunningGroupKeepUnread: settings.sidebarRunningGroupKeepUnread,
    sidebarRunningGroupKeepRead: settings.sidebarRunningGroupKeepRead
  };
  const focused = typeof document !== "undefined" ? document.hasFocus?.() !== false : true;
  (0, import_react5.useEffect)(() => {
    if (previousMainSessionRef.current !== bridgeSnap.mainSessionId) {
      previousMainSessionRef.current = bridgeSnap.mainSessionId;
      if (bridgeSnap.mainSessionId) {
        machine.noteViewedFinished(bridgeSnap.mainSessionId, bridgeSnap, opts);
      }
    }
    setView(machine.computeVisible(bridgeSnap, opts, focused));
  }, [
    machine,
    bridgeSnap,
    settings.enabled,
    settings.sidebarRunningGroup,
    settings.sidebarRunningGroupKeepUnread,
    settings.sidebarRunningGroupKeepRead,
    focused,
    revision
  ]);
  if (!opts.enabled || !opts.sidebarRunningGroup) {
    return null;
  }
  const items = [...view.items];
  if (items.length === 0 && sidebarBeamPreview) {
    items.push({
      id: "__preview__",
      title: store.t("effects.sidebarStage.sample"),
      workspaceName: "dsh-power-ui",
      status: "running",
      activeSubagents: 0,
      updatedAtMs: Date.now(),
      createdAtMs: Date.now(),
      isCurrent: false,
      preview: true
    });
  }
  if (items.length === 0) {
    return null;
  }
  const hasRead = view.hasRead;
  const groupTitle = view.hasUnread && !view.hasRunning ? hasRead && view.activeCount === 0 ? store.t("monitor.title.read") : store.t("monitor.title.unread") : view.hasUnread && view.hasRunning ? store.t("monitor.title.mixed") : store.t("monitor.title.running");
  const scheduleHover = (item, anchor) => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = 0;
    }
    const rect = anchor.getBoundingClientRect?.();
    if (!rect) return;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    let left = rect.right + 8;
    if (left + 260 > vw - 8) {
      left = Math.max(8, rect.left - 260 - 8);
    }
    left = Math.min(Math.max(8, left), Math.max(8, vw - 272));
    const top = Math.min(Math.max(8, rect.top), Math.max(8, vh - 120));
    hoverTimerRef.current = setTimeout(() => {
      hoverTimerRef.current = 0;
      setHoverCard({ item, top, left });
    }, 180);
  };
  const statusBadge = (item) => {
    if (item.preview) {
      return /* @__PURE__ */ import_react5.default.createElement("span", { className: "dsh-pui-run-status-wrap" }, /* @__PURE__ */ import_react5.default.createElement("span", { className: "dsh-pui-run-badge", "data-testid": "dsh-pui-run-badge-preview" }, store.t("monitor.preview")), /* @__PURE__ */ import_react5.default.createElement(RunningSpinner, null));
    }
    if (item.status === "waiting") {
      return /* @__PURE__ */ import_react5.default.createElement("span", { className: "dsh-pui-run-badge", "data-tone": "waiting", "data-testid": "dsh-pui-run-badge-waiting" }, store.t("monitor.waiting"));
    }
    if (item.status === "read") return null;
    if (item.status === "unread") {
      return /* @__PURE__ */ import_react5.default.createElement(
        "span",
        {
          className: "dsh-pui-run-unread-dot",
          role: "img",
          "aria-label": store.t("monitor.title.unread"),
          "data-testid": "dsh-pui-run-badge-unread"
        }
      );
    }
    return /* @__PURE__ */ import_react5.default.createElement("span", { className: "dsh-pui-run-status-wrap" }, item.activeSubagents > 0 ? /* @__PURE__ */ import_react5.default.createElement("span", { className: "dsh-pui-run-badge", "data-tone": "subagent", "data-testid": "dsh-pui-run-badge-subagents" }, store.t("monitor.subtasks", { count: item.activeSubagents })) : null, /* @__PURE__ */ import_react5.default.createElement(RunningSpinner, null));
  };
  const portalBody = hoverCard && typeof document !== "undefined" && document.body ? renderPortal(
    /* @__PURE__ */ import_react5.default.createElement(
      "div",
      {
        className: "dsh-pui-run-hc",
        "data-dsh-pui-hover-card": "true",
        role: "tooltip",
        style: { top: `${hoverCard.top}px`, left: `${hoverCard.left}px` }
      },
      /* @__PURE__ */ import_react5.default.createElement("div", { className: "dsh-pui-run-hc-title" }, hoverCard.item.title),
      hoverCard.item.workspacePath ? /* @__PURE__ */ import_react5.default.createElement("div", { className: "dsh-pui-run-hc-path" }, hoverCard.item.workspacePath) : null,
      /* @__PURE__ */ import_react5.default.createElement("div", { className: "dsh-pui-run-hc-meta" }, /* @__PURE__ */ import_react5.default.createElement("span", null, hoverCard.item.workspaceName ?? ""), /* @__PURE__ */ import_react5.default.createElement("span", null, hoverCard.item.preview ? store.t("monitor.preview") : hoverCard.item.status === "waiting" ? store.t("monitor.status.waiting") : hoverCard.item.activeSubagents > 0 ? store.t("monitor.subtasks", { count: hoverCard.item.activeSubagents }) : hoverCard.item.status === "unread" ? store.t("monitor.status.unread") : hoverCard.item.status === "read" ? store.t("monitor.status.read") : store.t("monitor.status.running"), " · ", formatRelativeTime(store.t, hoverCard.item.updatedAtMs)))
    ),
    document.body
  ) : null;
  return /* @__PURE__ */ import_react5.default.createElement(import_react5.default.Fragment, null, /* @__PURE__ */ import_react5.default.createElement(
    "section",
    {
      className: "dsh-pui-run-group",
      "data-testid": "dsh-pui-sidebar-running-group",
      "aria-label": store.t("monitor.aria"),
      onPointerEnter: () => {
        machine.setPointerInGroup(true, opts.sidebarRunningGroupKeepRead);
      },
      onMouseEnter: () => {
        machine.setPointerInGroup(true, opts.sidebarRunningGroupKeepRead);
      },
      onPointerLeave: () => {
        hideHover(true);
        if (machine.setPointerInGroup(false, opts.sidebarRunningGroupKeepRead)) {
          bumpRevision();
        }
      },
      onMouseLeave: () => {
        hideHover(true);
        if (machine.setPointerInGroup(false, opts.sidebarRunningGroupKeepRead)) {
          bumpRevision();
        }
      }
    },
    /* @__PURE__ */ import_react5.default.createElement("div", { className: "dsh-pui-run-head" }, /* @__PURE__ */ import_react5.default.createElement(
      "button",
      {
        type: "button",
        className: "dsh-pui-run-toggle",
        "aria-expanded": !collapsed,
        "aria-controls": "dsh-pui-running-list",
        "data-testid": "dsh-pui-running-toggle",
        onClick: () => setCollapsed((c) => !c)
      },
      /* @__PURE__ */ import_react5.default.createElement(ChevronIcon, null),
      /* @__PURE__ */ import_react5.default.createElement("span", null, groupTitle),
      /* @__PURE__ */ import_react5.default.createElement("span", { className: "dsh-pui-run-count", "data-testid": "dsh-pui-running-count" }, view.activeCount || items.length)
    ), hasRead ? /* @__PURE__ */ import_react5.default.createElement(
      "button",
      {
        type: "button",
        className: "dsh-pui-run-clear-read",
        "data-testid": "dsh-pui-running-clear-read",
        onClick: (e) => {
          hideHover(false);
          e.currentTarget.parentElement?.querySelector(".dsh-pui-run-toggle")?.focus();
          machine.clearAllRead(bridgeSnap);
          bumpRevision();
        }
      },
      store.t("monitor.clearRead")
    ) : null),
    /* @__PURE__ */ import_react5.default.createElement(
      "div",
      {
        id: "dsh-pui-running-list",
        className: "dsh-pui-run-list",
        role: "list",
        "data-testid": "dsh-pui-running-list",
        "data-collapsed": collapsed ? "true" : "false",
        "aria-hidden": collapsed || void 0,
        style: { maxHeight: collapsed ? "0px" : `${listMaxHeight}px` },
        onScroll: () => hideHover(false)
      },
      items.map((item) => {
        const rowButton = /* @__PURE__ */ import_react5.default.createElement(
          "button",
          {
            key: item.id,
            type: "button",
            role: "listitem",
            className: "dsh-pui-run-item",
            "aria-current": item.isCurrent ? "page" : void 0,
            "data-testid": "dsh-pui-running-item",
            "data-dsh-pui-session-id": item.id,
            "data-status": item.status,
            onPointerEnter: (e) => scheduleHover(item, e.currentTarget),
            onMouseEnter: (e) => scheduleHover(item, e.currentTarget),
            onPointerLeave: () => hideHover(true),
            onMouseLeave: () => hideHover(true),
            onFocus: (e) => scheduleHover(item, e.currentTarget),
            onBlur: () => hideHover(false),
            onClick: () => {
              if (item.preview) return;
              hideHover(false);
              machine.noteOpenSession(item.id, bridgeSnap, opts);
              bridge.openSession(item.id);
              bumpRevision();
            }
          },
          /* @__PURE__ */ import_react5.default.createElement("div", { className: "dsh-pui-run-top" }, /* @__PURE__ */ import_react5.default.createElement("span", { className: "dsh-pui-run-title" }, item.title), statusBadge(item)),
          item.workspaceName ? /* @__PURE__ */ import_react5.default.createElement("div", { className: "dsh-pui-run-meta" }, /* @__PURE__ */ import_react5.default.createElement("span", { className: "dsh-pui-run-proj" }, /* @__PURE__ */ import_react5.default.createElement(FolderMiniIcon, null), /* @__PURE__ */ import_react5.default.createElement("span", null, item.workspaceName))) : null
        );
        if (settings.sidebarRunningGroupKeepRead && item.status === "read" && !item.preview) {
          return /* @__PURE__ */ import_react5.default.createElement("div", { key: item.id, className: "dsh-pui-run-row" }, rowButton, /* @__PURE__ */ import_react5.default.createElement(
            "button",
            {
              type: "button",
              className: "dsh-pui-run-dismiss",
              title: store.t("monitor.dismiss"),
              "aria-label": store.t("monitor.dismiss"),
              "data-testid": "dsh-pui-running-dismiss-read",
              onClick: (e) => {
                e.stopPropagation();
                hideHover(false);
                machine.dismissRead(item.id, bridgeSnap);
                bumpRevision();
              }
            },
            "×"
          ));
        }
        return rowButton;
      })
    ),
    !collapsed ? /* @__PURE__ */ import_react5.default.createElement(
      "div",
      {
        className: "dsh-pui-run-resize",
        role: "separator",
        tabIndex: 0,
        "aria-orientation": "horizontal",
        "aria-label": store.t("monitor.resizeAria"),
        "aria-valuemin": MIN_LIST_HEIGHT,
        "aria-valuemax": getMaxListHeight(),
        "aria-valuenow": listMaxHeight,
        "aria-valuetext": store.t("monitor.resizeValue", { height: listMaxHeight }),
        title: store.t("monitor.resizeTip"),
        "data-testid": "dsh-pui-running-resize",
        "data-resizing": isResizing ? "true" : void 0,
        onPointerDown: startResize,
        onDoubleClick: (e) => {
          e.preventDefault();
          updateListHeight(null, true);
        },
        onKeyDown: (e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            updateListHeight(listMaxHeight + 24, true);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            updateListHeight(listMaxHeight - 24, true);
          } else if (e.key === "Home" || e.key === "0") {
            e.preventDefault();
            updateListHeight(null, true);
          }
        }
      },
      /* @__PURE__ */ import_react5.default.createElement("span", { className: "dsh-pui-run-resize-bar", "aria-hidden": "true" })
    ) : null
  ), portalBody);
}
function createRunningGroupEnhancer({
  store,
  bridge,
  doc = typeof document !== "undefined" ? document : void 0
}) {
  const machine = new RunningGroupStateMachine();
  let disposed = false;
  let mountContainer = null;
  let reactRoot = null;
  let unsubscribeObserver = null;
  let syncScheduled = false;
  let resizeObserver = null;
  let observedParent = null;
  function scheduleSync() {
    if (disposed || syncScheduled) return;
    syncScheduled = true;
    const run = () => {
      syncScheduled = false;
      if (!disposed) sync();
    };
    if (typeof queueMicrotask === "function") queueMicrotask(run);
    else void Promise.resolve().then(run);
  }
  function unmountPortal() {
    if (reactRoot) {
      try {
        reactRoot.unmount();
      } catch {
      }
      reactRoot = null;
    }
    if (mountContainer) {
      try {
        mountContainer.remove();
      } catch {
      }
      mountContainer = null;
    }
    resizeObserver?.disconnect();
    resizeObserver = null;
    observedParent = null;
  }
  function sync() {
    if (disposed || !doc) return;
    const { settings } = store.getSnapshot();
    if (!settings.enabled || !settings.sidebarRunningGroup) {
      machine.clearAll();
      unmountPortal();
      return;
    }
    const header = doc.querySelector("[data-sidebar-workspace-header]");
    const listArea = doc.querySelector("[data-sidebar-list-area]");
    const parent = header?.parentElement ?? listArea;
    if (!parent) {
      unmountPortal();
      return;
    }
    const anchorNode = header ?? parent.firstElementChild;
    const rect = parent.getBoundingClientRect?.();
    const isRailNarrow = Boolean(rect && rect.width > 0 && rect.width < RAIL_MIN_WIDTH);
    if (isRailNarrow) {
      unmountPortal();
      return;
    }
    if (parent !== observedParent) {
      resizeObserver?.disconnect();
      observedParent = parent;
      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(sync);
        resizeObserver.observe(parent);
      }
    }
    const expectedNext = header ?? (mountContainer?.parentElement === parent ? mountContainer.nextElementSibling : parent.firstElementChild);
    if (!mountContainer || mountContainer.parentElement !== parent || header && mountContainer.nextElementSibling !== header) {
      unmountPortal();
      mountContainer = doc.createElement("div");
      mountContainer.setAttribute(MOUNT_ATTR2, "true");
      parent.insertBefore(mountContainer, anchorNode ?? null);
    } else if (!header && mountContainer !== parent.firstElementChild) {
      parent.insertBefore(mountContainer, parent.firstElementChild);
    }
    void expectedNext;
    if (!reactRoot) {
      reactRoot = mountReactRoot(mountContainer);
    }
    if (reactRoot) {
      reactRoot.render(
        import_react5.default.createElement(RunningGroupPanel, {
          store,
          bridge,
          machine
        })
      );
    }
  }
  const unsubStore = store.subscribe(scheduleSync);
  unsubscribeObserver = subscribeDomObserver(doc, (records) => {
    const relevant = records.some((r) => {
      const target = r.target;
      return !target?.hasAttribute?.(MOUNT_ATTR2) && !target?.closest?.(`[${MOUNT_ATTR2}="true"]`);
    });
    if (relevant) scheduleSync();
  });
  sync();
  return {
    sync,
    dispose() {
      if (disposed) return;
      disposed = true;
      unsubStore();
      unsubscribeObserver?.();
      unsubscribeObserver = null;
      machine.clearAll();
      unmountPortal();
      if (doc) {
        for (const stale of doc.querySelectorAll(`[${MOUNT_ATTR2}="true"]`)) {
          stale.remove();
        }
        for (const staleHc of doc.querySelectorAll('[data-dsh-pui-hover-card="true"]')) {
          staleHc.remove();
        }
      }
    }
  };
}

// src/client/components/SettingsIcon.tsx
var import_react6 = __toESM(require("react"), 1);
function SettingsIcon({ size = 16 }) {
  return /* @__PURE__ */ import_react6.default.createElement(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 16 16",
      fill: "none",
      "aria-hidden": "true"
    },
    /* @__PURE__ */ import_react6.default.createElement(
      "rect",
      {
        x: "2",
        y: "3",
        width: "12",
        height: "10",
        rx: "2.6",
        stroke: "currentColor",
        strokeWidth: "1.35"
      }
    ),
    /* @__PURE__ */ import_react6.default.createElement(
      "path",
      {
        d: "M4.5 6.2H7.2M4.5 9.8H6.2M8.8 6.2H11.5M8.8 9.8H11.5",
        stroke: "currentColor",
        strokeWidth: "1.35",
        strokeLinecap: "round"
      }
    )
  );
}

// src/client/components/SettingsSection.tsx
var import_react9 = __toESM(require("react"), 1);

// src/client/components/EffortSliderSettings.tsx
var import_react8 = __toESM(require("react"), 1);

// src/client/effort/math.ts
function clamp012(value) {
  if (!(value > 0)) return 0;
  return value > 1 ? 1 : value;
}
function wheelStep2(event, gesture, now) {
  const dy = event.deltaY;
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || !dy || !Number.isFinite(dy) || Math.abs(event.deltaX || 0) >= Math.abs(dy)) {
    return 0;
  }
  event.preventDefault();
  event.stopPropagation();
  if (gesture.last === void 0 || now - gesture.last > 160) {
    gesture.smooth = false;
    gesture.sum = 0;
    gesture.used = false;
  }
  gesture.last = now;
  const distance = Math.abs(dy);
  if (event.deltaMode || !gesture.smooth && distance >= 40 && distance % 10 === 0) {
    return dy < 0 ? 1 : -1;
  }
  gesture.smooth = true;
  if (gesture.used) return 0;
  gesture.sum = (gesture.sum ?? 0) + dy;
  if (Math.abs(gesture.sum) < 10) return 0;
  gesture.used = true;
  return gesture.sum < 0 ? 1 : -1;
}
function indexFromPct2(pct, count) {
  if (count <= 1) return 0;
  return Math.max(0, Math.min(count - 1, Math.round(clamp012(pct) * (count - 1))));
}
function pctFromIndex2(index, count) {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  const safe = Math.max(0, Math.min(count - 1, index));
  return safe / (count - 1);
}
var DETENT_THIRD2 = 1 / 3;
function detentTargetIndex2(pos, cur, count, third) {
  if (count <= 1) return 0;
  const th = typeof third === "number" && third > 0 && third < 0.5 ? third : 1 / 3;
  const lo = Math.max(0, Math.min(count - 1, typeof cur === "number" ? cur : 0));
  const p = Math.max(0, Math.min(count - 1, pos));
  if (p >= lo + th) return Math.min(count - 1, Math.max(lo + 1, Math.round(p)));
  if (p <= lo - (1 - th)) return Math.max(0, Math.min(lo - 1, Math.round(p)));
  return lo;
}

// src/client/ui/Primitives.tsx
var import_react7 = __toESM(require("react"), 1);
function SettingsPage({ children }) {
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "dsh-pui-settings" }, children);
}
function SectionGroup({
  title,
  action,
  children
}) {
  const headingId = (0, import_react7.useId)();
  return /* @__PURE__ */ import_react7.default.createElement("section", { className: "dsh-pui-group", "aria-labelledby": headingId }, /* @__PURE__ */ import_react7.default.createElement("div", { className: "dsh-pui-group-head" }, /* @__PURE__ */ import_react7.default.createElement("h3", { id: headingId, className: "dsh-pui-group-title" }, title), action), /* @__PURE__ */ import_react7.default.createElement("div", { className: "dsh-pui-card" }, children));
}
function SettingRow({
  title,
  description,
  control,
  children,
  testId
}) {
  const titleId = (0, import_react7.useId)();
  const descId = (0, import_react7.useId)();
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "dsh-pui-row-block", "data-testid": testId }, /* @__PURE__ */ import_react7.default.createElement("div", { className: "dsh-pui-row" }, /* @__PURE__ */ import_react7.default.createElement("div", { className: "dsh-pui-row-text" }, /* @__PURE__ */ import_react7.default.createElement("div", { id: titleId, className: "dsh-pui-row-title" }, title), description ? /* @__PURE__ */ import_react7.default.createElement("div", { id: descId, className: "dsh-pui-row-desc" }, description) : null), /* @__PURE__ */ import_react7.default.createElement("div", { className: "dsh-pui-row-control" }, control)), children);
}
function SubDrawer({ children, testId }) {
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "dsh-pui-subdrawer", "data-testid": testId }, children);
}
function SubToggleRow({
  title,
  description,
  checked,
  onChange,
  divided = false,
  testId
}) {
  const titleId = (0, import_react7.useId)();
  const descId = (0, import_react7.useId)();
  return /* @__PURE__ */ import_react7.default.createElement(
    "div",
    {
      className: divided ? "dsh-pui-subrow dsh-pui-subrow-divided" : "dsh-pui-subrow",
      "data-testid": testId
    },
    /* @__PURE__ */ import_react7.default.createElement("div", { className: "dsh-pui-submeta" }, /* @__PURE__ */ import_react7.default.createElement("div", { id: titleId, className: "dsh-pui-subtitle" }, title), description ? /* @__PURE__ */ import_react7.default.createElement("div", { id: descId, className: "dsh-pui-subdesc" }, description) : null),
    /* @__PURE__ */ import_react7.default.createElement(
      Switch,
      {
        checked,
        onChange,
        ariaLabelledBy: titleId,
        ariaDescribedBy: description ? descId : void 0
      }
    )
  );
}
function Switch({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  testId
}) {
  return /* @__PURE__ */ import_react7.default.createElement(
    "button",
    {
      type: "button",
      role: "switch",
      className: "dsh-pui-switch",
      "aria-checked": checked,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabel ? void 0 : ariaLabelledBy,
      "aria-describedby": ariaDescribedBy,
      disabled,
      "data-testid": testId,
      onClick: () => onChange(!checked)
    },
    /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-switch-thumb", "aria-hidden": "true" })
  );
}
function Button({
  children,
  variant = "ghost",
  size = "md",
  pressed,
  disabled = false,
  onClick,
  testId
}) {
  const classes = [
    "dsh-pui-btn",
    size === "sm" ? "dsh-pui-btn-sm" : "",
    `dsh-pui-btn-${variant}`
  ].filter(Boolean).join(" ");
  return /* @__PURE__ */ import_react7.default.createElement(
    "button",
    {
      type: "button",
      className: classes,
      "aria-pressed": pressed,
      disabled,
      "data-testid": testId,
      onClick
    },
    children
  );
}
function SelectMenu({
  value,
  options,
  onChange,
  ariaLabel,
  testId
}) {
  const [open, setOpen] = (0, import_react7.useState)(false);
  const [coords, setCoords] = (0, import_react7.useState)({
    top: 0,
    left: 0,
    minWidth: 148
  });
  const triggerRef = (0, import_react7.useRef)(null);
  const menuRef = (0, import_react7.useRef)(null);
  const itemRefs = (0, import_react7.useRef)([]);
  const selectedOption = options.find((opt) => opt.value === value) ?? options[0];
  const updatePosition = (0, import_react7.useCallback)(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const minWidth = Math.max(148, Math.round(rect.width));
    const maxMenuHeight = Math.min(280, Math.max(120, window.innerHeight - 24));
    const estimatedHeight = Math.min(maxMenuHeight, options.length * 34 + 8);
    const openAbove = rect.bottom + 4 + estimatedHeight > window.innerHeight - 12 && rect.top - 4 - estimatedHeight >= 12;
    const top = openAbove ? Math.max(12, Math.round(rect.top - 4 - estimatedHeight)) : Math.min(window.innerHeight - 12 - estimatedHeight, Math.round(rect.bottom + 4));
    const left = Math.max(12, Math.min(window.innerWidth - minWidth - 12, Math.round(rect.right - minWidth)));
    setCoords({ top, left, minWidth });
  }, [options.length]);
  (0, import_react7.useLayoutEffect)(() => {
    if (!open) return;
    updatePosition();
    const selectedIndex = Math.max(
      0,
      options.findIndex((opt) => opt.value === value)
    );
    const focusTimer = window.setTimeout(() => {
      itemRefs.current[selectedIndex]?.focus();
    }, 0);
    return () => window.clearTimeout(focusTimer);
  }, [open, options, updatePosition, value]);
  (0, import_react7.useEffect)(() => {
    if (!open) return;
    const onPointerDown = (event) => {
      const target = event.target;
      if (!target) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onReposition = () => updatePosition();
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open, updatePosition]);
  const handleItemKeyDown = (event, index) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      itemRefs.current[(index + 1) % options.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      itemRefs.current[(index - 1 + options.length) % options.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      itemRefs.current[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      itemRefs.current[options.length - 1]?.focus();
    }
  };
  const menuEl = open && typeof document !== "undefined" && document.body ? renderPortal(
    /* @__PURE__ */ import_react7.default.createElement(
      "div",
      {
        ref: menuRef,
        role: "menu",
        "aria-label": ariaLabel,
        className: "dsh-pui-menu-surface",
        style: { top: `${coords.top}px`, left: `${coords.left}px`, minWidth: `${coords.minWidth}px` }
      },
      options.map((opt, idx) => {
        const selected = opt.value === value;
        return /* @__PURE__ */ import_react7.default.createElement(
          "button",
          {
            key: String(opt.value),
            ref: (el) => {
              itemRefs.current[idx] = el;
            },
            type: "button",
            role: "menuitemradio",
            "aria-checked": selected,
            className: "dsh-pui-menu-item",
            onKeyDown: (e) => handleItemKeyDown(e, idx),
            onClick: () => {
              setOpen(false);
              onChange(opt.value);
              triggerRef.current?.focus();
            }
          },
          /* @__PURE__ */ import_react7.default.createElement("span", null, opt.label),
          selected ? /* @__PURE__ */ import_react7.default.createElement("svg", { className: "dsh-pui-menu-check", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ import_react7.default.createElement(
            "path",
            {
              d: "M3.5 8.5L6.5 11.5L12.5 4.5",
              stroke: "currentColor",
              strokeWidth: "1.6",
              strokeLinecap: "round",
              strokeLinejoin: "round"
            }
          )) : null
        );
      })
    ),
    document.body
  ) : null;
  return /* @__PURE__ */ import_react7.default.createElement(import_react7.default.Fragment, null, /* @__PURE__ */ import_react7.default.createElement(
    "button",
    {
      ref: triggerRef,
      type: "button",
      className: "dsh-pui-select",
      "aria-label": ariaLabel,
      "aria-haspopup": "menu",
      "aria-expanded": open,
      "data-testid": testId,
      onClick: () => setOpen((prev) => !prev)
    },
    /* @__PURE__ */ import_react7.default.createElement("span", null, selectedOption?.label ?? ""),
    /* @__PURE__ */ import_react7.default.createElement("svg", { className: "dsh-pui-select-chevron", width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ import_react7.default.createElement(
      "path",
      {
        d: "M4.5 6.25L8 9.75L11.5 6.25",
        stroke: "currentColor",
        strokeWidth: "1.5",
        strokeLinecap: "round",
        strokeLinejoin: "round"
      }
    ))
  ), menuEl);
}
function Segmented({
  value,
  options,
  onChange,
  ariaLabel,
  testId
}) {
  const tabRefs = (0, import_react7.useRef)([]);
  const activeIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value)
  );
  const styleVars = {
    "--dsh-segment-count": String(Math.max(1, options.length)),
    "--dsh-segment-index": String(activeIndex)
  };
  const onTabKeyDown = (event, idx) => {
    let nextIdx;
    if (event.key === "ArrowRight") nextIdx = (idx + 1) % options.length;
    else if (event.key === "ArrowLeft") nextIdx = (idx - 1 + options.length) % options.length;
    if (nextIdx === void 0) return;
    event.preventDefault();
    const target = options[nextIdx];
    if (target) {
      onChange(target.value);
      tabRefs.current[nextIdx]?.focus();
    }
  };
  return /* @__PURE__ */ import_react7.default.createElement(
    "div",
    {
      role: "tablist",
      "aria-label": ariaLabel,
      className: "dsh-pui-segmented",
      style: styleVars,
      "data-testid": testId
    },
    /* @__PURE__ */ import_react7.default.createElement("div", { className: "dsh-pui-segmented-indicator", "aria-hidden": "true" }),
    options.map((opt, idx) => /* @__PURE__ */ import_react7.default.createElement(
      "button",
      {
        key: opt.value,
        ref: (el) => {
          tabRefs.current[idx] = el;
        },
        type: "button",
        role: "tab",
        "aria-selected": opt.value === value,
        className: "dsh-pui-segmented-tab",
        onKeyDown: (e) => onTabKeyDown(e, idx),
        onClick: () => onChange(opt.value)
      },
      opt.label
    ))
  );
}
function SliderRow({
  label,
  value,
  displayValue,
  onChange,
  min = 25,
  max = 200,
  step = 5,
  testId
}) {
  const pct = Math.max(0, Math.min(100, Math.round((value - min) / (max - min) * 100)));
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "dsh-pui-slider-row", "data-testid": testId }, /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-slider-label" }, label), /* @__PURE__ */ import_react7.default.createElement(
    "input",
    {
      type: "range",
      min,
      max,
      step,
      value,
      className: "dsh-pui-range",
      "aria-label": label,
      style: {
        background: `linear-gradient(to right, var(--dsw-alias-brand-primary) ${pct}%, var(--dsw-alias-border-l3) ${pct}%)`
      },
      onChange: (e) => {
        const next = Number(e.target.value);
        if (Number.isFinite(next)) onChange(next);
      }
    }
  ), /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-slider-val" }, displayValue));
}
function PalettePills({
  value,
  items,
  onChange,
  ariaLabel
}) {
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "dsh-pui-pills", role: "group", "aria-label": ariaLabel }, items.map((item) => /* @__PURE__ */ import_react7.default.createElement(
    "button",
    {
      key: item.value,
      type: "button",
      className: "dsh-pui-pill",
      "aria-pressed": item.value === value,
      onClick: () => onChange(item.value)
    },
    /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-dot", style: { background: item.swatch }, "aria-hidden": "true" }),
    /* @__PURE__ */ import_react7.default.createElement("span", null, item.label)
  )));
}
function BeamStagePreview({
  palette,
  style,
  speedPercent,
  sampleText,
  badgeText,
  state = "active"
}) {
  const stops = state === "waiting" ? ["#D97706", "#F59E0B", "#FCD34D", "#FCD34D", "#F59E0B", "#D97706"] : getPaletteCssStops(palette);
  const speedScale = Math.max(0.25, Math.min(2, speedPercent / 100));
  const styleVars = {
    "--dsh-pui-sb-speed": String(speedScale)
  };
  stops.forEach((stop, idx) => {
    styleVars[`--dsh-pui-stop-${idx}`] = stop;
  });
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "dsh-pui-beam-stage", "data-style": style }, /* @__PURE__ */ import_react7.default.createElement(
    "div",
    {
      className: "dsh-pui-beam-sample",
      "data-style": style,
      "data-palette": palette,
      "data-state": state,
      style: styleVars
    },
    /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-layer", "aria-hidden": "true" }, /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-glow" }, /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-fade" }, /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-slide" }, /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-plume" }, /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-p1" }), /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-p2" }), /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-p3" }))))), /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-border" }, /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-fade" }, /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-slide" }, /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-edge" }, /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-p1" }), /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-p2" }), /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-p3" })))))),
    /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-sample-label" }, sampleText),
    /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-stage-sample-tag" }, badgeText)
  ));
}
function ComposerStagePreview({
  palette,
  speedPercent,
  thicknessPercent
}) {
  const stops = getPaletteCssStops(palette);
  const speedScale = Math.max(0.25, Math.min(2, speedPercent / 100));
  const thicknessScale = Math.max(0.25, Math.min(2, thicknessPercent / 100));
  const styleVars = {
    "--dsh-pui-cwp-speed": String(speedScale),
    "--dsh-pui-cwp-thickness": String(thicknessScale)
  };
  stops.forEach((stop, idx) => {
    styleVars[`--dsh-pui-stop-${idx}`] = stop;
  });
  return /* @__PURE__ */ import_react7.default.createElement(
    "div",
    {
      className: "dsh-pui-composer-stage",
      "data-palette": palette,
      style: styleVars,
      "aria-hidden": "true"
    },
    /* @__PURE__ */ import_react7.default.createElement("div", { className: "dsh-pui-composer-stage-inner" }, /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-composer-stage-line" }), /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-composer-stage-line dsh-pui-composer-stage-line-short" }), /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-composer-stage-send" }), /* @__PURE__ */ import_react7.default.createElement("span", { className: "dsh-pui-composer-stage-beam" }))
  );
}

// src/client/components/EffortSliderSettings.tsx
var effortApi = effortSliderInternals;
function previewPalette(settings) {
  if (!settings.effortCustomPalette && settings.effortStartColor === "#4d93f8" && settings.effortMidColor === "#9333ea" && settings.effortEndColor === "#4c1d95") {
    return null;
  }
  const channels = (hex) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16)
  ];
  return {
    start: channels(settings.effortStartColor),
    mid: channels(settings.effortMidColor),
    end: channels(settings.effortEndColor)
  };
}
function previewGlowChannels(pct, palette) {
  if (palette === null) return "168,85,247";
  const channels = effortApi.fillColorFor(pct, palette).match(/\d+/g);
  return channels && channels.length >= 3 ? channels.slice(0, 3).join(",") : "168,85,247";
}
function runElementAnimation(el, keyframes, duration) {
  if (!el || typeof el.animate !== "function") return;
  try {
    el.getAnimations?.().forEach((anim) => anim.cancel());
    el.animate(keyframes, { duration, easing: "linear" });
  } catch {
  }
}
function triggerDemoMeteor(meteorEl, turn) {
  if (!meteorEl) return;
  meteorEl.style.top = `${30 + 40 * effortApi.starHash01(turn, 45)}%`;
  runElementAnimation(
    meteorEl,
    [
      { transform: "translateX(0%)", opacity: 0 },
      { transform: "translateX(-12%)", opacity: 1, offset: 0.12 },
      { transform: "translateX(-85%)", opacity: 1, offset: 0.85 },
      { transform: "translateX(-100%)", opacity: 0 }
    ],
    780
  );
}
function EffortSliderDemo({
  settings,
  store
}) {
  const t = store.t;
  const levelDefs = settings.effortShowOff ? [
    { id: "off", name: t("effort.preview.levels.off") },
    { id: "low", name: t("effort.preview.levels.low") },
    { id: "medium", name: t("effort.preview.levels.medium") },
    { id: "high", name: t("effort.preview.levels.high") }
  ] : [
    { id: "low", name: t("effort.preview.levels.low") },
    { id: "medium", name: t("effort.preview.levels.medium") },
    { id: "high", name: t("effort.preview.levels.high") }
  ];
  const [rawIndex, setRawIndex] = (0, import_react8.useState)(1);
  const index = Math.min(rawIndex, levelDefs.length - 1);
  const count = levelDefs.length;
  const trackRef = (0, import_react8.useRef)(null);
  const draggingRef = (0, import_react8.useRef)(false);
  const wheelGestureRef = (0, import_react8.useRef)({});
  (0, import_react8.useEffect)(() => {
    setRawIndex((prev) => Math.min(prev, Math.max(0, count - 1)));
  }, [count]);
  const indexAtClientX = (clientX) => {
    const track = trackRef.current;
    if (!track || count < 2) return index;
    const rect = track.getBoundingClientRect();
    const usable = rect.width - 16;
    if (usable <= 0) return index;
    const pct2 = clamp012((clientX - rect.left - 8) / usable);
    const pos = pct2 * Math.max(1, count - 1);
    if (settings.effortMotion === "fast") {
      return detentTargetIndex2(pos, index, count, DETENT_THIRD2);
    }
    return indexFromPct2(pct2, count);
  };
  const onDemoPointerDown = (event) => {
    if (event.button !== 0 || count < 2) return;
    draggingRef.current = true;
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
    }
    setRawIndex(indexAtClientX(event.clientX));
  };
  const onDemoPointerMove = (event) => {
    if (!draggingRef.current) return;
    setRawIndex(indexAtClientX(event.clientX));
  };
  const endDemoDrag = (event) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
    }
    setRawIndex(indexAtClientX(event.clientX));
  };
  (0, import_react8.useEffect)(() => {
    const track = trackRef.current;
    if (!track || !settings.effortWheelTrack || count < 2) return;
    const onWheel = (event) => {
      const step = wheelStep2(event, wheelGestureRef.current, Date.now());
      if (!step) return;
      setRawIndex((prev) => Math.max(0, Math.min(count - 1, Math.min(prev, count - 1) + step)));
    };
    track.addEventListener("wheel", onWheel, { passive: false });
    return () => track.removeEventListener("wheel", onWheel);
  }, [settings.effortWheelTrack, count]);
  const pct = pctFromIndex2(index, count);
  const palette = previewPalette(settings);
  const energy = effortApi.energyFor(pct);
  const fillEdge = effortApi.knobOffsetOf(pct);
  const anchor = count > 1 ? pctFromIndex2(1, count) : 0;
  const progress = anchor < 1 ? clamp012((pct - anchor) / (1 - anchor)) : pct;
  const glow = 0.45 + 0.55 * progress;
  const rate = Math.max(0.55, effortApi.speedFor(pct));
  const motion = settings.effortMotion === "smooth" ? "smooth" : settings.effortMotion === "quick" ? "concise" : "full";
  const shape = settings.effortParticleShape;
  const valueColor = effortApi.valueColorFor(pct, levelDefs[index] ?? null, palette);
  const meteorRef = (0, import_react8.useRef)(null);
  const burstRef = (0, import_react8.useRef)(null);
  const meteorLapRef = (0, import_react8.useRef)(0);
  const prevIndexRef = (0, import_react8.useRef)(index);
  const prevBurstEnabledRef = (0, import_react8.useRef)(settings.effortEffectBurst);
  (0, import_react8.useEffect)(() => {
    if (settings.effortEffectMeteor && energy > 0) {
      meteorLapRef.current += 1;
      triggerDemoMeteor(meteorRef.current, meteorLapRef.current * effortApi.PARTICLES.length);
    }
  }, [settings.effortEffectMeteor, energy > 0]);
  (0, import_react8.useEffect)(() => {
    const prevIdx = prevIndexRef.current;
    const prevEnabled = prevBurstEnabledRef.current;
    prevIndexRef.current = index;
    prevBurstEnabledRef.current = settings.effortEffectBurst;
    const reachedTop = count >= 2 && index === count - 1;
    const enteredTop = prevIdx !== index && reachedTop;
    const toggledOnAtTop = !prevEnabled && settings.effortEffectBurst && reachedTop;
    if (!settings.effortEffectBurst || !enteredTop && !toggledOnAtTop) return;
    const burstEl = burstRef.current;
    if (!burstEl) return;
    const sparks = burstEl.children;
    for (let i = 0; i < sparks.length; i++) {
      const y = (i - 2) * 5;
      const x = -42 + Math.abs(i - 2) * 12;
      runElementAnimation(
        sparks[i],
        [
          { transform: "translate(0,0) scale(.55)", opacity: 0 },
          { transform: `translate(${x * 0.22}px,${y * 0.22}px) scale(1)`, opacity: 1, offset: 0.1 },
          { transform: `translate(${x * 0.76}px,${y * 0.76}px) scale(.88)`, opacity: 0.95, offset: 0.48 },
          { transform: `translate(${x}px,${y}px) scale(.38)`, opacity: 0 }
        ],
        520 - 16 * Math.abs(i - 2)
      );
    }
  }, [index, count, settings.effortEffectBurst]);
  const rootStyle = {
    "--dsh-pui-ces-energy": String(energy),
    "--dsh-pui-ces-glow": previewGlowChannels(pct, palette)
  };
  const visualsStyle = { "--dsh-pui-ces-fill-edge": fillEdge };
  const energyAttr = energy > 0 ? "1" : "0";
  const twinkleAttr = settings.effortEffectTwinkle ? "1" : "0";
  const starNodes = effortApi.PARTICLES.map((particle, i) => {
    const duration = effortApi.starDurationFor(i);
    const visibility = clamp012((progress - i / effortApi.PARTICLES.length) / 0.22);
    const brightness = effortApi.starBrightnessFor(i);
    const b = (brightness * glow).toFixed(3);
    return /* @__PURE__ */ import_react8.default.createElement(
      "span",
      {
        key: i,
        className: i % 3 === 0 ? "dsh-pui-ces-star dsh-pui-ces-glint" : "dsh-pui-ces-star",
        "data-dsh-pui-ces-part": "star",
        style: {
          top: `${particle.y}%`,
          animationDuration: `${(duration / rate).toFixed(3)}s`,
          animationDelay: `${(effortApi.starDelayFor(i, duration) / rate).toFixed(3)}s`,
          "--dsh-pui-ces-b": b,
          "--dsh-pui-ces-glint-period": `${(1.7 + 1.4 * effortApi.starHash01(i, 47)).toFixed(3)}s`,
          "--dsh-pui-ces-glint-delay": `${(-3 * effortApi.starHash01(i, 79)).toFixed(3)}s`
        }
      },
      /* @__PURE__ */ import_react8.default.createElement(
        "span",
        {
          className: "dsh-pui-ces-star__dot",
          "data-dsh-pui-ces-part": "particle",
          "data-brightness": b,
          "data-symbol": shape === "glyph" ? settings.effortParticleGlyph : void 0,
          style: { opacity: (visibility * (0.7 + 0.3 * brightness)).toFixed(3) }
        }
      )
    );
  });
  const farStars = Array.from({ length: 8 }, (_, i) => {
    const duration = effortApi.starDurationFor(i);
    return /* @__PURE__ */ import_react8.default.createElement(
      "span",
      {
        key: i,
        className: "dsh-pui-ces-far-star",
        "data-dsh-pui-ces-part": "far-star",
        style: {
          top: `${8 + 83 * effortApi.starHash01(i, 113)}%`,
          animationDuration: `${duration}s`,
          animationDelay: `${effortApi.starDelayFor(i, duration)}s`
        }
      }
    );
  });
  return /* @__PURE__ */ import_react8.default.createElement(
    "div",
    {
      className: "dsh-pui-effort-demo",
      "data-testid": "dsh-pui-effort-demo",
      "data-motion": motion,
      "data-shape": shape,
      "data-reached-ticks": settings.effortReachedTicks,
      "data-energy": energyAttr,
      "data-twinkle": twinkleAttr,
      style: rootStyle
    },
    /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-pui-effort-demo-head" }, /* @__PURE__ */ import_react8.default.createElement("span", { className: "dsh-pui-effort-demo-label" }, t("effort.preview.label")), /* @__PURE__ */ import_react8.default.createElement(
      "span",
      {
        className: "dsh-pui-effort-demo-value",
        "data-testid": "dsh-pui-effort-demo-value",
        style: valueColor ? { color: valueColor } : void 0
      },
      levelDefs[index]?.name
    )),
    /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-pui-effort-demo-stage" }, /* @__PURE__ */ import_react8.default.createElement(
      "div",
      {
        className: "dsh-pui-ces-slider-root",
        "data-dsh-pui-ces-part": "root",
        "data-testid": "dsh-pui-effort-demo-root",
        "data-motion": motion,
        "data-reached-ticks": settings.effortReachedTicks,
        "data-shape": shape,
        "data-energy": energyAttr,
        "data-twinkle": twinkleAttr,
        "data-busy": "0",
        style: rootStyle
      },
      /* @__PURE__ */ import_react8.default.createElement(
        "div",
        {
          className: "dsh-pui-ces-track",
          "data-dsh-pui-ces-part": "track",
          ref: trackRef,
          role: "slider",
          "aria-label": t("effort.preview.aria"),
          "aria-valuemin": 0,
          "aria-valuemax": Math.max(0, count - 1),
          "aria-valuenow": index,
          "aria-valuetext": levelDefs[index]?.name,
          tabIndex: 0,
          "data-testid": "dsh-pui-effort-demo-track",
          onPointerDown: onDemoPointerDown,
          onPointerMove: onDemoPointerMove,
          onPointerUp: endDemoDrag,
          onPointerCancel: endDemoDrag
        },
        /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-pui-ces-visuals", "data-dsh-pui-ces-part": "visuals", style: visualsStyle }, /* @__PURE__ */ import_react8.default.createElement(
          "div",
          {
            className: "dsh-pui-ces-fill",
            "data-dsh-pui-ces-part": "fill",
            style: { backgroundImage: effortApi.fillBackgroundFor(pct, palette) }
          }
        ), /* @__PURE__ */ import_react8.default.createElement(
          "div",
          {
            className: "dsh-pui-ces-energy",
            "data-dsh-pui-ces-part": "energy",
            style: palette ? {
              backgroundImage: `linear-gradient(90deg,${settings.effortStartColor},${settings.effortMidColor},${settings.effortEndColor})`
            } : void 0
          },
          /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-pui-ces-energy__sweep", "data-dsh-pui-ces-part": "sweep" })
        ), /* @__PURE__ */ import_react8.default.createElement(
          "div",
          {
            className: "dsh-pui-ces-stars",
            "data-dsh-pui-ces-part": "stars",
            style: { opacity: effortApi.starLayerOpacityFor(pct).toFixed(3) },
            onAnimationIteration: () => {
              if (!settings.effortEffectMeteor || energy <= 0) return;
              meteorLapRef.current += 1;
              if (meteorLapRef.current % 3 === 1) {
                triggerDemoMeteor(meteorRef.current, meteorLapRef.current);
              }
            }
          },
          /* @__PURE__ */ import_react8.default.createElement("span", { className: "dsh-pui-ces-effects", "data-dsh-pui-ces-part": "effects", "aria-hidden": "true" }, settings.effortEffectDepth ? /* @__PURE__ */ import_react8.default.createElement("span", { className: "dsh-pui-ces-far-field", "data-dsh-pui-ces-part": "far-field" }, farStars) : null, settings.effortEffectMeteor ? /* @__PURE__ */ import_react8.default.createElement("span", { ref: meteorRef, className: "dsh-pui-ces-meteor", "data-dsh-pui-ces-part": "meteor" }) : null),
          starNodes
        )),
        levelDefs.map((level, tickIndex) => /* @__PURE__ */ import_react8.default.createElement(
          "span",
          {
            key: level.id,
            className: "dsh-pui-ces-tick",
            "data-dsh-pui-ces-part": "tick",
            "data-on": tickIndex <= index ? "1" : "0",
            style: { left: effortApi.knobOffsetOf(pctFromIndex2(tickIndex, count)) }
          }
        )),
        /* @__PURE__ */ import_react8.default.createElement(
          "span",
          {
            className: "dsh-pui-ces-burst-plane",
            "data-dsh-pui-ces-part": "burst-plane",
            "aria-hidden": "true",
            style: { "--dsh-pui-ces-live-knob": fillEdge }
          },
          settings.effortEffectBurst ? /* @__PURE__ */ import_react8.default.createElement("span", { ref: burstRef, className: "dsh-pui-ces-burst", "data-dsh-pui-ces-part": "burst" }, Array.from({ length: 5 }, (_, i) => /* @__PURE__ */ import_react8.default.createElement("i", { key: i }))) : null
        ),
        /* @__PURE__ */ import_react8.default.createElement(
          "div",
          {
            className: "dsh-pui-ces-knob-motion",
            "data-dsh-pui-ces-part": "knob-motion",
            style: { transform: `translateX(${pct * 100}%)` }
          },
          /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-pui-ces-knob", "data-dsh-pui-ces-part": "knob" })
        )
      )
    ), /* @__PURE__ */ import_react8.default.createElement(
      "input",
      {
        type: "range",
        className: "dsh-pui-effort-demo-range",
        "aria-label": t("effort.preview.aria"),
        "aria-valuetext": levelDefs[index]?.name,
        min: 0,
        max: Math.max(0, count - 1),
        step: 1,
        value: index,
        "data-testid": "dsh-pui-effort-demo-range",
        onChange: (event) => setRawIndex(Number(event.target.value))
      }
    ))
  );
}
function EffortSliderSettings({ store }) {
  const snapshot = (0, import_react8.useSyncExternalStore)(store.subscribe, store.getSnapshot, store.getSnapshot);
  const { settings } = snapshot;
  const t = store.t;
  const [glyphDraft, setGlyphDraft] = (0, import_react8.useState)(settings.effortParticleGlyph);
  (0, import_react8.useEffect)(() => {
    setGlyphDraft(settings.effortParticleGlyph);
  }, [settings.effortParticleGlyph]);
  const motionOptions = EFFORT_MOTION_OPTIONS.map((value) => ({
    value,
    label: t(`effort.motion.${value}`)
  }));
  const tickOptions = EFFORT_REACHED_TICKS_OPTIONS.map((value) => ({
    value,
    label: t(`effort.reachedTicks.${value}`)
  }));
  const shapeOptions = EFFORT_PARTICLE_SHAPES.map((value) => ({
    value,
    label: t(`effort.particleShape.${value}`)
  }));
  const updateColor = (key, value) => {
    void store.update({
      [key]: value,
      effortCustomPalette: true
    });
  };
  return /* @__PURE__ */ import_react8.default.createElement(
    SectionGroup,
    {
      title: t("effort.group"),
      action: /* @__PURE__ */ import_react8.default.createElement(
        Button,
        {
          variant: "ghost",
          size: "sm",
          testId: "dsh-pui-effort-reset-all",
          onClick: () => void store.resetGroup("effort")
        },
        t("effort.resetDefaults")
      )
    },
    /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-pui-effort-settings" }, /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-pui-effort-settings-note", "data-testid": "dsh-pui-effort-settings" }, t("effort.note")), /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.motion.title"),
        description: t("effort.motion.desc"),
        testId: "dsh-pui-effort-row-motion",
        control: /* @__PURE__ */ import_react8.default.createElement(
          Segmented,
          {
            value: settings.effortMotion,
            options: motionOptions,
            ariaLabel: t("effort.motion.title"),
            testId: "dsh-pui-effort-motion",
            onChange: (effortMotion) => void store.update({ effortMotion })
          }
        )
      }
    ), /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-pui-effort-subtitle" }, t("effort.section.behavior")), /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.carryEffort.title"),
        description: t("effort.carryEffort.desc"),
        testId: "dsh-pui-effort-row-carryEffort",
        control: /* @__PURE__ */ import_react8.default.createElement(
          Switch,
          {
            checked: settings.effortCarryEffort,
            ariaLabel: t("effort.carryEffort.title"),
            testId: "dsh-pui-effort-carryEffort",
            onChange: (effortCarryEffort) => void store.update({ effortCarryEffort })
          }
        )
      }
    ), /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.showOff.title"),
        description: t("effort.showOff.desc"),
        testId: "dsh-pui-effort-row-showOff",
        control: /* @__PURE__ */ import_react8.default.createElement(
          Switch,
          {
            checked: settings.effortShowOff,
            ariaLabel: t("effort.showOff.title"),
            testId: "dsh-pui-effort-showOff",
            onChange: (effortShowOff) => void store.update({ effortShowOff })
          }
        )
      }
    ), /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.wheelTrack.title"),
        description: t("effort.wheelTrack.desc"),
        testId: "dsh-pui-effort-row-wheelTrack",
        control: /* @__PURE__ */ import_react8.default.createElement(
          Switch,
          {
            checked: settings.effortWheelTrack,
            ariaLabel: t("effort.wheelTrack.title"),
            testId: "dsh-pui-effort-wheelTrack",
            onChange: (effortWheelTrack) => void store.update({ effortWheelTrack })
          }
        )
      }
    ), /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-pui-effort-subtitle" }, t("effort.section.appearance")), /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.reachedTicks.title"),
        description: t("effort.reachedTicks.desc"),
        testId: "dsh-pui-effort-row-reachedTicks",
        control: /* @__PURE__ */ import_react8.default.createElement(
          Segmented,
          {
            value: settings.effortReachedTicks,
            options: tickOptions,
            ariaLabel: t("effort.reachedTicks.title"),
            testId: "dsh-pui-effort-reachedTicks",
            onChange: (effortReachedTicks) => void store.update({ effortReachedTicks })
          }
        )
      }
    ), /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.composerBar.title"),
        description: t("effort.composerBar.desc"),
        testId: "dsh-pui-effort-row-composerBar",
        control: /* @__PURE__ */ import_react8.default.createElement(
          Switch,
          {
            checked: settings.effortComposerBar,
            ariaLabel: t("effort.composerBar.title"),
            testId: "dsh-pui-effort-composerBar",
            onChange: (effortComposerBar) => void store.update({ effortComposerBar })
          }
        )
      }
    ), /* @__PURE__ */ import_react8.default.createElement(SubDrawer, { testId: "dsh-pui-effort-appearance" }, /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.startColor.title"),
        description: t("effort.startColor.desc"),
        testId: "dsh-pui-effort-row-startColor",
        control: /* @__PURE__ */ import_react8.default.createElement("span", { className: "dsh-pui-effort-color-wrap" }, /* @__PURE__ */ import_react8.default.createElement(
          "input",
          {
            className: "dsh-pui-effort-color",
            type: "color",
            "aria-label": t("effort.startColor.title"),
            "data-testid": "dsh-pui-effort-startColor",
            value: settings.effortStartColor,
            onChange: (event) => updateColor("effortStartColor", event.target.value)
          }
        ), /* @__PURE__ */ import_react8.default.createElement("span", { className: "dsh-pui-effort-hex" }, settings.effortStartColor))
      }
    ), /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.midColor.title"),
        description: t("effort.midColor.desc"),
        testId: "dsh-pui-effort-row-midColor",
        control: /* @__PURE__ */ import_react8.default.createElement("span", { className: "dsh-pui-effort-color-wrap" }, /* @__PURE__ */ import_react8.default.createElement(
          "input",
          {
            className: "dsh-pui-effort-color",
            type: "color",
            "aria-label": t("effort.midColor.title"),
            "data-testid": "dsh-pui-effort-midColor",
            value: settings.effortMidColor,
            onChange: (event) => updateColor("effortMidColor", event.target.value)
          }
        ), /* @__PURE__ */ import_react8.default.createElement("span", { className: "dsh-pui-effort-hex" }, settings.effortMidColor))
      }
    ), /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.endColor.title"),
        description: t("effort.endColor.desc"),
        testId: "dsh-pui-effort-row-endColor",
        control: /* @__PURE__ */ import_react8.default.createElement("span", { className: "dsh-pui-effort-color-wrap" }, /* @__PURE__ */ import_react8.default.createElement(
          "input",
          {
            className: "dsh-pui-effort-color",
            type: "color",
            "aria-label": t("effort.endColor.title"),
            "data-testid": "dsh-pui-effort-endColor",
            value: settings.effortEndColor,
            onChange: (event) => updateColor("effortEndColor", event.target.value)
          }
        ), /* @__PURE__ */ import_react8.default.createElement("span", { className: "dsh-pui-effort-hex" }, settings.effortEndColor))
      }
    ), /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.particleShape.title"),
        description: t("effort.particleShape.desc"),
        testId: "dsh-pui-effort-row-particleShape",
        control: /* @__PURE__ */ import_react8.default.createElement(
          Segmented,
          {
            value: settings.effortParticleShape,
            options: shapeOptions,
            ariaLabel: t("effort.particleShape.title"),
            testId: "dsh-pui-effort-particleShape",
            onChange: (effortParticleShape) => void store.update({ effortParticleShape })
          }
        )
      }
    ), settings.effortParticleShape === "glyph" ? /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.particleGlyph.title"),
        description: t("effort.particleGlyph.desc"),
        testId: "dsh-pui-effort-row-particleGlyph",
        control: /* @__PURE__ */ import_react8.default.createElement(
          "input",
          {
            className: "dsh-pui-effort-glyph",
            type: "text",
            maxLength: 32,
            "aria-label": t("effort.particleGlyph.title"),
            "data-testid": "dsh-pui-effort-particleGlyph",
            value: glyphDraft,
            onChange: (event) => {
              const next = event.target.value;
              setGlyphDraft(next);
              if (next.trim()) {
                void store.update({ effortParticleGlyph: next });
              }
            },
            onBlur: () => {
              if (!glyphDraft.trim()) {
                setGlyphDraft(settings.effortParticleGlyph);
              }
            }
          }
        )
      }
    ) : null, /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-pui-effort-actions" }, /* @__PURE__ */ import_react8.default.createElement(
      Button,
      {
        variant: "ghost",
        size: "sm",
        testId: "dsh-pui-effort-reset-appearance",
        onClick: () => void store.resetGroup("effortAppearance")
      },
      t("effort.resetAppearance")
    ))), /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-pui-effort-subtitle" }, t("effort.section.effects")), /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.effectMeteor.title"),
        description: t("effort.effectMeteor.desc"),
        testId: "dsh-pui-effort-row-effectMeteor",
        control: /* @__PURE__ */ import_react8.default.createElement(
          Switch,
          {
            checked: settings.effortEffectMeteor,
            ariaLabel: t("effort.effectMeteor.title"),
            testId: "dsh-pui-effort-effectMeteor",
            onChange: (effortEffectMeteor) => void store.update({ effortEffectMeteor })
          }
        )
      }
    ), /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.effectDepth.title"),
        description: t("effort.effectDepth.desc"),
        testId: "dsh-pui-effort-row-effectDepth",
        control: /* @__PURE__ */ import_react8.default.createElement(
          Switch,
          {
            checked: settings.effortEffectDepth,
            ariaLabel: t("effort.effectDepth.title"),
            testId: "dsh-pui-effort-effectDepth",
            onChange: (effortEffectDepth) => void store.update({ effortEffectDepth })
          }
        )
      }
    ), /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.effectTwinkle.title"),
        description: t("effort.effectTwinkle.desc"),
        testId: "dsh-pui-effort-row-effectTwinkle",
        control: /* @__PURE__ */ import_react8.default.createElement(
          Switch,
          {
            checked: settings.effortEffectTwinkle,
            ariaLabel: t("effort.effectTwinkle.title"),
            testId: "dsh-pui-effort-effectTwinkle",
            onChange: (effortEffectTwinkle) => void store.update({ effortEffectTwinkle })
          }
        )
      }
    ), /* @__PURE__ */ import_react8.default.createElement(
      SettingRow,
      {
        title: t("effort.effectBurst.title"),
        description: t("effort.effectBurst.desc"),
        testId: "dsh-pui-effort-row-effectBurst",
        control: /* @__PURE__ */ import_react8.default.createElement(
          Switch,
          {
            checked: settings.effortEffectBurst,
            ariaLabel: t("effort.effectBurst.title"),
            testId: "dsh-pui-effort-effectBurst",
            onChange: (effortEffectBurst) => void store.update({ effortEffectBurst })
          }
        )
      }
    ), /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-pui-effort-preview", "data-testid": "dsh-pui-effort-preview" }, /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-pui-effort-preview-title" }, t("effort.preview.title")), /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-pui-effort-preview-caption" }, t("effort.preview.caption")), /* @__PURE__ */ import_react8.default.createElement(EffortSliderDemo, { settings, store })))
  );
}

// src/client/components/SettingsSection.tsx
function formatBeamSpeed(value) {
  return `${(value / 100).toFixed(2).replace(/0$/, "")}x`;
}
function PlayIcon() {
  return /* @__PURE__ */ import_react9.default.createElement("svg", { width: "12", height: "12", viewBox: "0 0 12 12", fill: "currentColor", "aria-hidden": "true" }, /* @__PURE__ */ import_react9.default.createElement("path", { d: "M3 2.3L9.8 6L3 9.7V2.3Z" }));
}
function StopIcon() {
  return /* @__PURE__ */ import_react9.default.createElement("svg", { width: "12", height: "12", viewBox: "0 0 12 12", fill: "currentColor", "aria-hidden": "true" }, /* @__PURE__ */ import_react9.default.createElement("rect", { x: "2.5", y: "2.5", width: "7", height: "7", rx: "1.2" }));
}
function SettingsSection({
  store
}) {
  const snapshot = (0, import_react9.useSyncExternalStore)(store.subscribe, store.getSnapshot, store.getSnapshot);
  const { settings, error, beamPreview, sidebarBeamPreview, version, schemaVersion, checkingUpdate, updateCheck } = snapshot;
  const [copiedUpgrade, setCopiedUpgrade] = (0, import_react9.useState)(false);
  const [copiedTarball, setCopiedTarball] = (0, import_react9.useState)(false);
  const t = store.t;
  (0, import_react9.useEffect)(() => {
    return () => {
      store.clearPreviews();
    };
  }, [store]);
  (0, import_react9.useEffect)(() => {
    if (!copiedUpgrade) return;
    const timer = window.setTimeout(() => setCopiedUpgrade(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedUpgrade]);
  (0, import_react9.useEffect)(() => {
    if (!copiedTarball) return;
    const timer = window.setTimeout(() => setCopiedTarball(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedTarball]);
  const composerPaletteItems = COMPOSER_BEAM_PALETTES.map((key) => ({
    value: key,
    label: t(`palette.${key}`),
    swatch: getPaletteSwatch(key)
  }));
  const sidebarPaletteItems = SIDEBAR_BEAM_PALETTES.map((key) => ({
    value: key,
    label: t(`palette.${key}`),
    swatch: getPaletteSwatch(
      key === "sync" ? settings.composerWorkingBeamPalette : key
    )
  }));
  const effectiveSidebarPalette = resolveEffectiveSidebarPalette(
    settings.sidebarRunningBeamPalette,
    settings.composerWorkingBeamPalette
  );
  const fpsOptions = ANIMATION_FPS_OPTIONS.map((fps) => ({
    value: fps,
    label: fps === 0 ? t("effects.animationFps.matchDisplay") : t("effects.animationFps.fps", { fps })
  }));
  const projectLimitOptions = SIDEBAR_PROJECT_LIMIT_OPTIONS.map((limit) => ({
    value: limit,
    label: limit === 0 ? t("sidebar.projectLimit.default") : limit === -1 ? t("sidebar.projectLimit.all") : t("sidebar.projectLimit.count", { count: limit })
  }));
  const sidebarStyleOptions = [
    { value: "sweep", label: t("effects.sidebarStyle.sweep") },
    { value: "pulse-inner", label: t("effects.sidebarStyle.pulseInner") },
    { value: "pulse-outside", label: t("effects.sidebarStyle.pulseOutside") }
  ];
  return /* @__PURE__ */ import_react9.default.createElement(SettingsPage, null, /* @__PURE__ */ import_react9.default.createElement("h2", { className: "dsh-pui-page-title" }, t("page.title")), error ? /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-alert dsh-pui-alert-with-actions", role: "alert" }, /* @__PURE__ */ import_react9.default.createElement("span", { className: "dsh-pui-alert-text" }, error), /* @__PURE__ */ import_react9.default.createElement("span", { className: "dsh-pui-alert-actions" }, /* @__PURE__ */ import_react9.default.createElement(
    Button,
    {
      variant: "ghost",
      size: "sm",
      testId: "dsh-pui-btn-retry-sync",
      onClick: () => void store.retrySync()
    },
    t("common.retry")
  ), /* @__PURE__ */ import_react9.default.createElement(
    Button,
    {
      variant: "ghost",
      size: "sm",
      testId: "dsh-pui-btn-dismiss-error",
      onClick: () => store.dismissError()
    },
    t("common.dismiss")
  ))) : null, /* @__PURE__ */ import_react9.default.createElement(SectionGroup, { title: t("base.group") }, /* @__PURE__ */ import_react9.default.createElement(
    SettingRow,
    {
      title: t("base.enabled.title"),
      description: t("base.enabled.desc"),
      testId: "dsh-pui-row-enabled",
      control: /* @__PURE__ */ import_react9.default.createElement(
        Switch,
        {
          checked: settings.enabled,
          ariaLabel: t("base.enabled.title"),
          testId: "dsh-pui-switch-enabled",
          onChange: (enabled) => void store.update({ enabled })
        }
      )
    }
  )), settings.enabled ? /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, /* @__PURE__ */ import_react9.default.createElement(
    SectionGroup,
    {
      title: t("effects.group"),
      action: /* @__PURE__ */ import_react9.default.createElement(
        Button,
        {
          variant: "ghost",
          size: "sm",
          testId: "dsh-pui-reset-effects",
          onClick: () => void store.resetGroup("effects")
        },
        t("common.resetDefaults")
      )
    },
    /* @__PURE__ */ import_react9.default.createElement(
      SettingRow,
      {
        title: t("effects.animationFps.title"),
        description: t("effects.animationFps.desc"),
        testId: "dsh-pui-row-animationFps",
        control: /* @__PURE__ */ import_react9.default.createElement(
          SelectMenu,
          {
            value: settings.animationFps,
            ariaLabel: t("effects.animationFps.title"),
            testId: "dsh-pui-select-animationFps",
            options: fpsOptions,
            onChange: (animationFps) => void store.update({ animationFps })
          }
        )
      }
    ),
    /* @__PURE__ */ import_react9.default.createElement(
      SettingRow,
      {
        title: t("effects.composerWorkingBeam.title"),
        description: t("effects.composerWorkingBeam.desc"),
        testId: "dsh-pui-row-composerWorkingBeam",
        control: /* @__PURE__ */ import_react9.default.createElement(
          Switch,
          {
            checked: settings.composerWorkingBeam,
            ariaLabel: t("effects.composerWorkingBeam.title"),
            testId: "dsh-pui-switch-composerWorkingBeam",
            onChange: (composerWorkingBeam) => void store.update({ composerWorkingBeam })
          }
        )
      },
      settings.composerWorkingBeam ? /* @__PURE__ */ import_react9.default.createElement(SubDrawer, { testId: "dsh-pui-drawer-composerWorkingBeam" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subrow" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-submeta" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subtitle" }, t("effects.composerPalette.title")), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subdesc" }, t("effects.composerPalette.desc"))), /* @__PURE__ */ import_react9.default.createElement(
        PalettePills,
        {
          value: settings.composerWorkingBeamPalette,
          items: composerPaletteItems,
          ariaLabel: t("effects.composerPalette.title"),
          onChange: (composerWorkingBeamPalette) => void store.update({ composerWorkingBeamPalette })
        }
      )), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subrow-divided" }, /* @__PURE__ */ import_react9.default.createElement(
        SliderRow,
        {
          label: t("effects.composerSpeed.title"),
          value: settings.composerWorkingBeamSpeed,
          displayValue: formatBeamSpeed(settings.composerWorkingBeamSpeed),
          testId: "dsh-pui-slider-composerWorkingBeamSpeed",
          onChange: (composerWorkingBeamSpeed) => void store.update({ composerWorkingBeamSpeed })
        }
      )), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subrow-divided" }, /* @__PURE__ */ import_react9.default.createElement(
        SliderRow,
        {
          label: t("effects.composerThickness.title"),
          value: settings.composerWorkingBeamThickness,
          displayValue: `${settings.composerWorkingBeamThickness}%`,
          testId: "dsh-pui-slider-composerWorkingBeamThickness",
          onChange: (composerWorkingBeamThickness) => void store.update({ composerWorkingBeamThickness })
        }
      )), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subrow dsh-pui-subrow-divided" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-submeta" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subtitle" }, t("effects.composerStage.title")), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subdesc" }, t("effects.composerStage.desc")))), /* @__PURE__ */ import_react9.default.createElement(
        ComposerStagePreview,
        {
          palette: settings.composerWorkingBeamPalette,
          speedPercent: settings.composerWorkingBeamSpeed,
          thicknessPercent: settings.composerWorkingBeamThickness
        }
      ), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subrow dsh-pui-subrow-divided" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-submeta" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subtitle" }, t("effects.preview.title")), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subdesc" }, beamPreview ? t("effects.composerPreview.activeDesc") : t("effects.composerPreview.idleDesc"))), /* @__PURE__ */ import_react9.default.createElement(
        Button,
        {
          variant: beamPreview ? "primary" : "outline",
          size: "sm",
          pressed: beamPreview,
          testId: "dsh-pui-btn-composerPreview",
          onClick: () => store.setBeamPreview(!beamPreview)
        },
        beamPreview ? /* @__PURE__ */ import_react9.default.createElement(StopIcon, null) : /* @__PURE__ */ import_react9.default.createElement(PlayIcon, null),
        /* @__PURE__ */ import_react9.default.createElement("span", null, beamPreview ? t("effects.preview.stop") : t("effects.preview.start"))
      ))) : null
    ),
    /* @__PURE__ */ import_react9.default.createElement(
      SettingRow,
      {
        title: t("effects.sidebarRunningBeam.title"),
        description: t("effects.sidebarRunningBeam.desc"),
        testId: "dsh-pui-row-sidebarRunningBeam",
        control: /* @__PURE__ */ import_react9.default.createElement(
          Switch,
          {
            checked: settings.sidebarRunningBeam,
            ariaLabel: t("effects.sidebarRunningBeam.title"),
            testId: "dsh-pui-switch-sidebarRunningBeam",
            onChange: (sidebarRunningBeam) => void store.update({ sidebarRunningBeam })
          }
        )
      },
      settings.sidebarRunningBeam ? /* @__PURE__ */ import_react9.default.createElement(SubDrawer, { testId: "dsh-pui-drawer-sidebarRunningBeam" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subrow" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-submeta" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subtitle" }, t("effects.sidebarStyle.title")), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subdesc" }, t("effects.sidebarStyle.desc"))), /* @__PURE__ */ import_react9.default.createElement(
        Segmented,
        {
          value: settings.sidebarRunningBeamStyle,
          options: sidebarStyleOptions,
          ariaLabel: t("effects.sidebarStyle.title"),
          testId: "dsh-pui-segmented-sidebarRunningBeamStyle",
          onChange: (sidebarRunningBeamStyle) => void store.update({ sidebarRunningBeamStyle })
        }
      )), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subrow dsh-pui-subrow-divided" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-submeta" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subtitle" }, t("effects.sidebarPalette.title")), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subdesc" }, t("effects.sidebarPalette.desc"))), /* @__PURE__ */ import_react9.default.createElement(
        PalettePills,
        {
          value: settings.sidebarRunningBeamPalette,
          items: sidebarPaletteItems,
          ariaLabel: t("effects.sidebarPalette.title"),
          onChange: (sidebarRunningBeamPalette) => void store.update({ sidebarRunningBeamPalette })
        }
      )), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subrow-divided" }, /* @__PURE__ */ import_react9.default.createElement(
        SliderRow,
        {
          label: t("effects.sidebarSpeed.title"),
          value: settings.sidebarRunningBeamSpeed,
          displayValue: formatBeamSpeed(settings.sidebarRunningBeamSpeed),
          testId: "dsh-pui-slider-sidebarRunningBeamSpeed",
          onChange: (sidebarRunningBeamSpeed) => void store.update({ sidebarRunningBeamSpeed })
        }
      )), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-stage-pair" }, /* @__PURE__ */ import_react9.default.createElement(
        BeamStagePreview,
        {
          palette: effectiveSidebarPalette,
          style: settings.sidebarRunningBeamStyle,
          speedPercent: settings.sidebarRunningBeamSpeed,
          sampleText: t("effects.sidebarStage.sample"),
          badgeText: t("effects.sidebarStage.badge")
        }
      ), /* @__PURE__ */ import_react9.default.createElement(
        BeamStagePreview,
        {
          palette: effectiveSidebarPalette,
          style: settings.sidebarRunningBeamStyle,
          speedPercent: settings.sidebarRunningBeamSpeed,
          sampleText: t("effects.sidebarStage.waitingSample"),
          badgeText: t("effects.sidebarStage.waitingBadge"),
          state: "waiting"
        }
      )), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subrow dsh-pui-subrow-divided" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-submeta" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subtitle" }, t("effects.preview.title")), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-subdesc" }, sidebarBeamPreview ? t("effects.sidebarPreview.activeDesc") : t("effects.sidebarPreview.idleDesc"))), /* @__PURE__ */ import_react9.default.createElement(
        Button,
        {
          variant: sidebarBeamPreview ? "primary" : "outline",
          size: "sm",
          pressed: sidebarBeamPreview,
          testId: "dsh-pui-btn-sidebarPreview",
          onClick: () => store.setSidebarBeamPreview(!sidebarBeamPreview)
        },
        sidebarBeamPreview ? /* @__PURE__ */ import_react9.default.createElement(StopIcon, null) : /* @__PURE__ */ import_react9.default.createElement(PlayIcon, null),
        /* @__PURE__ */ import_react9.default.createElement("span", null, sidebarBeamPreview ? t("effects.preview.stop") : t("effects.preview.start"))
      )), /* @__PURE__ */ import_react9.default.createElement(
        SubToggleRow,
        {
          title: t("effects.sidebarHideNativeSpinner.title"),
          description: t("effects.sidebarHideNativeSpinner.desc"),
          checked: settings.sidebarHideNativeSpinner,
          divided: true,
          testId: "dsh-pui-row-sidebarHideNativeSpinner",
          onChange: (sidebarHideNativeSpinner) => void store.update({ sidebarHideNativeSpinner })
        }
      )) : null
    )
  ), /* @__PURE__ */ import_react9.default.createElement(
    SectionGroup,
    {
      title: t("sidebar.group"),
      action: /* @__PURE__ */ import_react9.default.createElement(
        Button,
        {
          variant: "ghost",
          size: "sm",
          testId: "dsh-pui-reset-sidebar",
          onClick: () => void store.resetGroup("sidebar")
        },
        t("common.resetDefaults")
      )
    },
    /* @__PURE__ */ import_react9.default.createElement(
      SettingRow,
      {
        title: t("sidebar.titleContext.title"),
        description: t("sidebar.titleContext.desc"),
        testId: "dsh-pui-row-sidebarTitleContext",
        control: /* @__PURE__ */ import_react9.default.createElement(
          Switch,
          {
            checked: settings.sidebarTitleContext,
            ariaLabel: t("sidebar.titleContext.title"),
            onChange: (sidebarTitleContext) => void store.update({ sidebarTitleContext })
          }
        )
      }
    ),
    /* @__PURE__ */ import_react9.default.createElement(
      SettingRow,
      {
        title: t("sidebar.runningGroup.title"),
        description: t("sidebar.runningGroup.desc"),
        testId: "dsh-pui-row-sidebarRunningGroup",
        control: /* @__PURE__ */ import_react9.default.createElement(
          Switch,
          {
            checked: settings.sidebarRunningGroup,
            ariaLabel: t("sidebar.runningGroup.title"),
            testId: "dsh-pui-switch-sidebarRunningGroup",
            onChange: (sidebarRunningGroup) => void store.update({ sidebarRunningGroup })
          }
        )
      },
      settings.sidebarRunningGroup ? /* @__PURE__ */ import_react9.default.createElement(SubDrawer, { testId: "dsh-pui-drawer-sidebarRunningGroup" }, /* @__PURE__ */ import_react9.default.createElement(
        SubToggleRow,
        {
          title: t("sidebar.runningGroupKeepUnread.title"),
          description: t("sidebar.runningGroupKeepUnread.desc"),
          checked: settings.sidebarRunningGroupKeepUnread,
          onChange: (sidebarRunningGroupKeepUnread) => void store.update({ sidebarRunningGroupKeepUnread })
        }
      ), /* @__PURE__ */ import_react9.default.createElement(
        SubToggleRow,
        {
          title: t("sidebar.runningGroupKeepRead.title"),
          description: t("sidebar.runningGroupKeepRead.desc"),
          checked: settings.sidebarRunningGroupKeepRead,
          divided: true,
          onChange: (sidebarRunningGroupKeepRead) => void store.update({ sidebarRunningGroupKeepRead })
        }
      )) : null
    ),
    /* @__PURE__ */ import_react9.default.createElement(
      SettingRow,
      {
        title: t("sidebar.projectLimit.title"),
        description: t("sidebar.projectLimit.desc"),
        testId: "dsh-pui-row-sidebarProjectLimit",
        control: /* @__PURE__ */ import_react9.default.createElement(
          SelectMenu,
          {
            value: settings.sidebarProjectLimit,
            ariaLabel: t("sidebar.projectLimit.title"),
            testId: "dsh-pui-select-sidebarProjectLimit",
            options: projectLimitOptions,
            onChange: (sidebarProjectLimit) => void store.update({ sidebarProjectLimit })
          }
        )
      }
    ),
    /* @__PURE__ */ import_react9.default.createElement(
      SettingRow,
      {
        title: t("sidebar.taskbarBadge.title"),
        description: t("sidebar.taskbarBadge.desc"),
        testId: "dsh-pui-row-taskbarBadge",
        control: /* @__PURE__ */ import_react9.default.createElement(
          Switch,
          {
            checked: settings.taskbarBadge,
            ariaLabel: t("sidebar.taskbarBadge.title"),
            onChange: (taskbarBadge) => void store.update({ taskbarBadge })
          }
        )
      }
    ),
    /* @__PURE__ */ import_react9.default.createElement(
      SettingRow,
      {
        title: t("sidebar.keepTurnOutline.title"),
        description: t("sidebar.keepTurnOutline.desc"),
        testId: "dsh-pui-row-keepTurnOutline",
        control: /* @__PURE__ */ import_react9.default.createElement(
          Switch,
          {
            checked: settings.keepTurnOutline,
            ariaLabel: t("sidebar.keepTurnOutline.title"),
            onChange: (keepTurnOutline) => void store.update({ keepTurnOutline })
          }
        )
      }
    ),
    /* @__PURE__ */ import_react9.default.createElement(
      SettingRow,
      {
        title: t("sidebar.keepOverviewOpen.title"),
        description: t("sidebar.keepOverviewOpen.desc"),
        testId: "dsh-pui-row-keepOverviewOpen",
        control: /* @__PURE__ */ import_react9.default.createElement(
          Switch,
          {
            checked: settings.keepOverviewOpen,
            ariaLabel: t("sidebar.keepOverviewOpen.title"),
            onChange: (keepOverviewOpen) => void store.update({ keepOverviewOpen })
          }
        )
      }
    ),
    /* @__PURE__ */ import_react9.default.createElement(
      SettingRow,
      {
        title: t("sidebar.pinOverview.title"),
        description: t("sidebar.pinOverview.desc"),
        testId: "dsh-pui-row-pinOverview",
        control: /* @__PURE__ */ import_react9.default.createElement(
          Switch,
          {
            checked: settings.pinOverview,
            ariaLabel: t("sidebar.pinOverview.title"),
            onChange: (pinOverview) => void store.update({ pinOverview })
          }
        )
      }
    ),
    /* @__PURE__ */ import_react9.default.createElement(
      SettingRow,
      {
        title: t("sidebar.composerGitBar.title"),
        description: t("sidebar.composerGitBar.desc"),
        testId: "dsh-pui-row-composerGitBar",
        control: /* @__PURE__ */ import_react9.default.createElement(
          Switch,
          {
            checked: settings.composerGitBar,
            ariaLabel: t("sidebar.composerGitBar.title"),
            onChange: (composerGitBar) => void store.update({ composerGitBar })
          }
        )
      }
    )
  ), /* @__PURE__ */ import_react9.default.createElement(EffortSliderSettings, { store })) : null, /* @__PURE__ */ import_react9.default.createElement(SectionGroup, { title: t("version.group") }, /* @__PURE__ */ import_react9.default.createElement(
    SettingRow,
    {
      title: t("version.current.title", { version }),
      description: t("version.current.desc", {
        engine: DSH_ENGINE_RANGE,
        schema: schemaVersion
      }),
      testId: "dsh-pui-row-version",
      control: /* @__PURE__ */ import_react9.default.createElement(
        Button,
        {
          variant: "outline",
          size: "sm",
          disabled: checkingUpdate,
          testId: "dsh-pui-btn-check-updates",
          onClick: () => void store.checkForUpdates()
        },
        checkingUpdate ? t("version.check.checking") : t("version.check.button")
      )
    },
    updateCheck ? /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-version-status", "data-testid": "dsh-pui-version-status", role: "status" }, updateCheck.ok && !updateCheck.updateAvailable ? /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-version-status-row" }, /* @__PURE__ */ import_react9.default.createElement("span", null, t("version.check.upToDate", { version: updateCheck.currentVersion })), /* @__PURE__ */ import_react9.default.createElement(
      "a",
      {
        className: "dsh-pui-version-link",
        href: sanitizeHttpsUrl(updateCheck.releaseUrl),
        target: "_blank",
        rel: "noopener noreferrer"
      },
      t("version.check.openRelease")
    )) : updateCheck.ok && updateCheck.updateAvailable && updateCheck.latestVersion ? /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-version-status-row" }, /* @__PURE__ */ import_react9.default.createElement("span", null, t("version.check.available", {
      latest: updateCheck.latestVersion,
      version: updateCheck.currentVersion
    })), /* @__PURE__ */ import_react9.default.createElement(
      "a",
      {
        className: "dsh-pui-version-link",
        href: sanitizeHttpsUrl(updateCheck.releaseUrl),
        target: "_blank",
        rel: "noopener noreferrer"
      },
      t("version.check.openRelease")
    )), /* @__PURE__ */ import_react9.default.createElement("div", null, t("version.check.upgradeHint", { latest: updateCheck.latestVersion })), updateCheck.publishedAt ? /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-version-published", "data-testid": "dsh-pui-version-published" }, t("version.check.publishedAt", { date: updateCheck.publishedAt.slice(0, 10) })) : null, updateCheck.cliUpgradeCommand ? /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, /* @__PURE__ */ import_react9.default.createElement("code", { className: "dsh-pui-version-code" }, updateCheck.cliUpgradeCommand), /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-version-status-row" }, /* @__PURE__ */ import_react9.default.createElement(
      Button,
      {
        variant: "ghost",
        size: "sm",
        testId: "dsh-pui-btn-copy-upgrade",
        onClick: () => {
          try {
            void window.navigator?.clipboard?.writeText(updateCheck.cliUpgradeCommand ?? "");
            setCopiedUpgrade(true);
          } catch {
          }
        }
      },
      copiedUpgrade ? t("version.check.copied") : t("version.check.copyCli")
    ), updateCheck.tarballUrl ? /* @__PURE__ */ import_react9.default.createElement(
      Button,
      {
        variant: "ghost",
        size: "sm",
        testId: "dsh-pui-btn-copy-tarball",
        onClick: () => {
          try {
            void window.navigator?.clipboard?.writeText(updateCheck.tarballUrl ?? "");
            setCopiedTarball(true);
          } catch {
          }
        }
      },
      copiedTarball ? t("version.check.copied") : t("version.check.copyTarball")
    ) : null)) : null) : /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-pui-version-status-row" }, /* @__PURE__ */ import_react9.default.createElement("span", null, t("version.check.error", {
      detail: updateCheck.error ?? updateCheck.code
    })), /* @__PURE__ */ import_react9.default.createElement(
      "a",
      {
        className: "dsh-pui-version-link",
        href: sanitizeHttpsUrl(updateCheck.releaseUrl),
        target: "_blank",
        rel: "noopener noreferrer"
      },
      t("version.check.releasesLink")
    ))) : null
  )));
}

// src/client/enhancers/global-styles.ts
var RUNTIME_STYLE_NAME = "runtime";
var RUNTIME_CSS = (
  /* css */
  `
/* --- Composer Beam (WebGL canvas + SVG fallback) --- */
[data-composer-card][data-dsh-pui-beam-host='true'] {
  position: relative;
}

.dsh-pui-composer-beam-canvas,
.dsh-pui-composer-beam-svg {
  position: absolute;
  top: -6px;
  left: -6px;
  margin: 0;
  pointer-events: none;
  z-index: 3;
  display: block;
}

@keyframes dsh-pui-beam-dash {
  to {
    stroke-dashoffset: -100;
  }
}

.dsh-pui-composer-beam-svg {
  opacity: 0;
  transition: opacity 0.38s ease;
}

.dsh-pui-composer-beam-svg[data-active='true'] {
  opacity: 0.94;
}

.dsh-pui-composer-beam-svg path {
  animation: dsh-pui-beam-dash calc(2.8s / var(--dsh-pui-beam-speed, 1)) linear infinite;
}

/* --- Sidebar Running Beam (sweep / pulse-inner / pulse-outside) --- */
@keyframes dsh-pui-sb-sweep {
  0% { transform: translate3d(-56%, 0, 0); opacity: 0; }
  10% { opacity: 1; }
  90% { opacity: 1; }
  100% { transform: translate3d(104%, 0, 0); opacity: 0; }
}

@keyframes dsh-pui-sb-hue {
  0% { filter: hue-rotate(0deg); }
  100% { filter: hue-rotate(360deg); }
}

@keyframes dsh-pui-sb-p1 {
  0% { transform: translate3d(-36%, -44%, 0) scale(0.78, 0.86); opacity: 0.08; }
  24% { transform: translate3d(-8%, -46%, 0) scale(1.2, 1.1); opacity: 0.94; }
  52% { transform: translate3d(26%, -40%, 0) scale(0.96, 0.94); opacity: 0.44; }
  74% { transform: translate3d(12%, 42%, 0) scale(0.76, 0.85); opacity: 0.06; }
  100% { transform: translate3d(-36%, -44%, 0) scale(0.78, 0.86); opacity: 0.08; }
}

@keyframes dsh-pui-sb-p2 {
  0% { transform: translate3d(38%, 44%, 0) scale(0.76, 0.86); opacity: 0.07; }
  28% { transform: translate3d(12%, 46%, 0) scale(1.22, 1.12); opacity: 0.96; }
  58% { transform: translate3d(-28%, 42%, 0) scale(1.02, 0.96); opacity: 0.48; }
  80% { transform: translate3d(-12%, -42%, 0) scale(0.75, 0.85); opacity: 0.06; }
  100% { transform: translate3d(38%, 44%, 0) scale(0.76, 0.86); opacity: 0.07; }
}

@keyframes dsh-pui-sb-p3 {
  0% { transform: translate3d(44%, -26%, 0) scale(0.78, 0.88); opacity: 0.06; }
  22% { transform: translate3d(32%, -44%, 0) scale(1.16, 1.08); opacity: 0.92; }
  46% { transform: translate3d(42%, 32%, 0) scale(0.88, 0.94); opacity: 0.22; }
  68% { transform: translate3d(-34%, 44%, 0) scale(1.18, 1.1); opacity: 0.88; }
  88% { transform: translate3d(-44%, -22%, 0) scale(0.8, 0.86); opacity: 0.12; }
  100% { transform: translate3d(44%, -26%, 0) scale(0.78, 0.88); opacity: 0.06; }
}

[data-dsh-pui-sb-running='true'] {
  position: relative !important;
  isolation: isolate;
}

.dsh-pui-sb-layer {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  overflow: hidden;
  z-index: 2;
}

.dsh-pui-sb-glow,
.dsh-pui-sb-fade {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}

.dsh-pui-sb-glow {
  overflow: hidden;
}

.dsh-pui-sb-fade {
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.42) 5%, #000 13%, #000 87%, rgba(0, 0, 0, 0.42) 95%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0%, rgba(0, 0, 0, 0.42) 5%, #000 13%, #000 87%, rgba(0, 0, 0, 0.42) 95%, transparent 100%);
}

.dsh-pui-sb-border {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  pointer-events: none;
  overflow: hidden;
  background: transparent;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
}

.dsh-pui-sb-slide {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transform: translate3d(-56%, 0, 0);
  opacity: 0;
  will-change: transform, opacity;
  animation: dsh-pui-sb-sweep calc(2.8s / var(--dsh-pui-sb-speed, 1)) linear infinite;
}

.dsh-pui-sb-plume,
.dsh-pui-sb-edge {
  position: absolute;
  left: 0;
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--dsh-pui-stop-0) 12%,
    var(--dsh-pui-stop-1) 28%,
    var(--dsh-pui-stop-2) 44%,
    var(--dsh-pui-stop-3) 60%,
    var(--dsh-pui-stop-4) 76%,
    var(--dsh-pui-stop-5) 88%,
    transparent 100%
  );
}

.dsh-pui-sb-plume {
  bottom: -9px;
  width: 54%;
  height: 19px;
  filter: blur(9px);
  opacity: 0.32;
}

.dsh-pui-sb-edge {
  bottom: -1.5px;
  width: 58%;
  height: 4px;
  filter: blur(0.4px);
  opacity: 0.94;
}

body[data-ds-dark-theme] .dsh-pui-sb-plume {
  opacity: 0.5;
}

body[data-ds-dark-theme] .dsh-pui-sb-edge {
  opacity: 0.98;
}

.dsh-pui-sb-p1,
.dsh-pui-sb-p2,
.dsh-pui-sb-p3 {
  display: none;
}

/* Waiting-for-approval amber override */
[data-dsh-pui-sb-running='true'][data-dsh-pui-sb-state='waiting'] {
  --dsh-pui-stop-0: #D97706;
  --dsh-pui-stop-1: #F59E0B;
  --dsh-pui-stop-2: #FCD34D;
  --dsh-pui-stop-3: #FCD34D;
  --dsh-pui-stop-4: #F59E0B;
  --dsh-pui-stop-5: #D97706;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-layer,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-layer {
  inset: -1px;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-border,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-border {
  padding: 1px;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-slide,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-slide {
  transform: none;
  opacity: 1;
  animation: dsh-pui-sb-hue calc(10s / var(--dsh-pui-sb-speed, 1)) linear infinite;
  will-change: filter;
}

html[data-dsh-pui-sb-style='pulse-inner'][data-dsh-pui-sb-palette='accent'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-slide,
html[data-dsh-pui-sb-style='pulse-outside'][data-dsh-pui-sb-palette='accent'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-slide,
html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'][data-dsh-pui-sb-state='waiting'] .dsh-pui-sb-slide,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'][data-dsh-pui-sb-state='waiting'] .dsh-pui-sb-slide {
  animation: none;
  filter: none;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-border .dsh-pui-sb-fade,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-border .dsh-pui-sb-fade {
  -webkit-mask-image: none;
  mask-image: none;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-edge,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-edge {
  inset: 0;
  width: auto;
  height: auto;
  background: none;
  filter: saturate(1.4) brightness(0.9);
  opacity: 0.96;
}

html[data-dsh-pui-sb-style='pulse-inner'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-edge,
html[data-dsh-pui-sb-style='pulse-outside'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-edge {
  filter: saturate(1.25) brightness(1.12);
  opacity: 0.98;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3),
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3) {
  display: block;
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: var(--dsh-pui-spot-bg);
  will-change: transform, opacity;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-p1,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-p1 {
  --dsh-pui-spot-bg: radial-gradient(ellipse 32% 64% at 50% 50%, var(--dsh-pui-stop-0) 0%, color-mix(in srgb, var(--dsh-pui-stop-1) 46%, transparent) 42%, transparent 74%);
  animation: dsh-pui-sb-p1 calc(4.1s / var(--dsh-pui-sb-speed, 1)) ease-in-out infinite;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-p2,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-p2 {
  --dsh-pui-spot-bg: radial-gradient(ellipse 34% 64% at 50% 50%, var(--dsh-pui-stop-2) 0%, color-mix(in srgb, var(--dsh-pui-stop-3) 46%, transparent) 42%, transparent 74%);
  animation: dsh-pui-sb-p2 calc(5.7s / var(--dsh-pui-sb-speed, 1)) ease-in-out calc(-1.9s / var(--dsh-pui-sb-speed, 1)) infinite;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-p3,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-p3 {
  --dsh-pui-spot-bg: radial-gradient(ellipse 30% 66% at 50% 50%, var(--dsh-pui-stop-4) 0%, color-mix(in srgb, var(--dsh-pui-stop-5) 46%, transparent) 42%, transparent 74%);
  animation: dsh-pui-sb-p3 calc(7.3s / var(--dsh-pui-sb-speed, 1)) ease-in-out calc(-3.8s / var(--dsh-pui-sb-speed, 1)) infinite;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-glow .dsh-pui-sb-fade {
  -webkit-mask-image: linear-gradient(to bottom, #fff 0%, transparent 10px, transparent calc(100% - 10px), #fff 100%), linear-gradient(to right, #fff 0%, transparent 16px, transparent calc(100% - 16px), #fff 100%);
  -webkit-mask-composite: source-over;
  mask-image: linear-gradient(to bottom, #fff 0%, transparent 10px, transparent calc(100% - 10px), #fff 100%), linear-gradient(to right, #fff 0%, transparent 16px, transparent calc(100% - 16px), #fff 100%);
  mask-composite: add;
}

html[data-dsh-pui-sb-style='pulse-inner'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-plume {
  inset: 0;
  width: auto;
  height: auto;
  background: none;
  filter: blur(7px) saturate(1.3);
  opacity: 0.3;
}

html[data-dsh-pui-sb-style='pulse-inner'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-plume {
  filter: blur(7px) saturate(1.2);
  opacity: 0.38;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] {
  overflow: visible !important;
  z-index: 1;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-layer {
  overflow: visible;
  z-index: auto;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-border {
  z-index: 2;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-glow {
  inset: -4px -3px;
  padding: 4px 3px;
  border-radius: calc(var(--dsw-radius-md, 8px) + 4px);
  overflow: visible;
  z-index: -1;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-glow .dsh-pui-sb-fade {
  -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 4px, #000 calc(100% - 4px), transparent 100%), linear-gradient(to right, transparent 0%, #000 4px, #000 calc(100% - 4px), transparent 100%);
  -webkit-mask-composite: source-in;
  mask-image: linear-gradient(to bottom, transparent 0%, #000 4px, #000 calc(100% - 4px), transparent 100%), linear-gradient(to right, transparent 0%, #000 4px, #000 calc(100% - 4px), transparent 100%);
  mask-composite: intersect;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-plume {
  inset: 4px 3px;
  width: auto;
  height: auto;
  background: none;
  overflow: visible;
  filter: blur(5px) saturate(1.3);
  opacity: 0.56;
}

/* Reference-parity double-layer outer bloom: before = 4px, after = 6px. */
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3) {
  background: transparent;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3)::before,
html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3)::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--dsh-pui-spot-bg);
  pointer-events: none;
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3)::before {
  filter: blur(4px);
}

html[data-dsh-pui-sb-style='pulse-outside'] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3)::after {
  filter: blur(6px);
}

html[data-dsh-pui-sb-style='pulse-outside'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true'] .dsh-pui-sb-plume {
  filter: blur(5px) saturate(1.45);
  opacity: 0.7;
}

html[data-dsh-pui-sb-style='pulse-outside'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3)::before {
  opacity: 0.88;
}

html[data-dsh-pui-sb-style='pulse-outside'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true'] :is(.dsh-pui-sb-p1, .dsh-pui-sb-p2, .dsh-pui-sb-p3)::after {
  opacity: 0.72;
}

/* Hide only native running ongoing spinner while preserving warning/error/done dots */
html[data-dsh-pui-sb-hide-spinner='true'] [data-dsh-pui-sb-running='true'][data-dsh-pui-sb-state='running'] [data-dsh-pui-native-spinner='true'] {
  display: none !important;
}

/* --- Sidebar Running Group (top monitor section + resizable list + body hover card) --- */
[data-dsh-pui-running-group-mount='true'] {
  flex: 0 0 auto;
  min-width: 0;
  padding: 6px 8px 4px;
}

.dsh-pui-run-group {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.14));
  padding-bottom: 4px;
}

.dsh-pui-run-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
  margin-bottom: 2px;
}

.dsh-pui-run-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: 1 1 auto;
  min-width: 0;
  padding: 4px 8px;
  border: 0;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  cursor: pointer;
  text-align: left;
  transition: background 0.15s ease, color 0.15s ease;
}

.dsh-pui-run-toggle:hover {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsh-pui-run-toggle:focus-visible,
.dsh-pui-run-clear-read:focus-visible,
.dsh-pui-run-item:focus-visible,
.dsh-pui-run-dismiss:focus-visible,
.dsh-pui-run-resize:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4D6BFE);
  outline-offset: -2px;
}

.dsh-pui-run-chev {
  flex: none;
  opacity: 0.7;
  transition: transform 0.15s ease, opacity 0.15s ease;
}

.dsh-pui-run-toggle[aria-expanded='true'] .dsh-pui-run-chev {
  transform: rotate(90deg);
}

.dsh-pui-run-count {
  margin-left: auto;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.12));
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 500;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}

.dsh-pui-run-clear-read {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 46%;
  padding: 3px 6px;
  border: 0;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-size: 11px;
  line-height: 16px;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dsh-pui-run-clear-read:hover {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsh-pui-run-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 1px 0;
  transition: max-height 0.18s ease, opacity 0.18s ease, padding 0.18s ease;
}

.dsh-pui-run-list[data-collapsed='true'] {
  max-height: 0 !important;
  opacity: 0;
  visibility: hidden;
  overflow: hidden;
  padding-top: 0;
  padding-bottom: 0;
}

html[data-dsh-pui-sb-style='pulse-outside'] .dsh-pui-run-list {
  overflow-x: visible;
  padding: 5px 4px;
  gap: 4px;
}

.dsh-pui-run-row {
  position: relative;
  min-width: 0;
}

.dsh-pui-run-item {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  min-width: 0;
  padding: 6px 8px;
  border: 0;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.14s ease;
}

.dsh-pui-run-row .dsh-pui-run-item {
  padding-inline-end: 28px;
}

.dsh-pui-run-item:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsh-pui-run-item[aria-current='page'] {
  background: var(--dsw-alias-interactive-bg-selected, var(--dsw-alias-interactive-bg-hover));
}

.dsh-pui-run-item[data-status='read']:not([aria-current='page']) {
  opacity: 0.72;
}

.dsh-pui-run-item[data-status='read']:not([aria-current='page']):hover {
  opacity: 1;
}

.dsh-pui-run-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}

.dsh-pui-run-title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  line-height: 18px;
}

.dsh-pui-run-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 15px;
}

.dsh-pui-run-proj {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsh-pui-run-status-wrap {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
}

.dsh-pui-run-badge {
  display: inline-flex;
  align-items: center;
  height: 16px;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 500;
  line-height: 16px;
  white-space: nowrap;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
}

.dsh-pui-run-badge[data-tone='waiting'] {
  background: color-mix(in srgb, #F59E0B 16%, transparent);
  color: #B45309;
}

body[data-ds-dark-theme] .dsh-pui-run-badge[data-tone='waiting'] {
  background: color-mix(in srgb, #F59E0B 22%, transparent);
  color: #FCD34D;
}

.dsh-pui-run-badge[data-tone='subagent'] {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4D6BFE) 14%, transparent);
  color: var(--dsw-alias-brand-primary, #4D6BFE);
}

.dsh-pui-run-unread-dot {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4D6BFE));
  flex: none;
}

.dsh-pui-run-spinner {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex: none;
}

@keyframes dsh-pui-run-dot-pulse {
  0%, 80%, 100% { opacity: 0.25; transform: scale(0.75); }
  40% { opacity: 1; transform: scale(1); }
}

.dsh-pui-run-spinner-dot {
  width: 3.5px;
  height: 3.5px;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary, #4D6BFE);
  animation: dsh-pui-run-dot-pulse 1.2s ease-in-out infinite;
}

.dsh-pui-run-spinner-dot:nth-child(2) { animation-delay: 0.3s; }
.dsh-pui-run-spinner-dot:nth-child(3) { animation-delay: 0.6s; }

html[data-dsh-pui-sb-hide-spinner='true'] .dsh-pui-run-item[data-dsh-pui-sb-running='true'] .dsh-pui-run-spinner {
  display: none;
}

.dsh-pui-run-dismiss {
  position: absolute;
  inset-block-start: 5px;
  inset-inline-end: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: 0;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font-size: 14px;
  line-height: 1;
  opacity: 0;
  cursor: pointer;
}

.dsh-pui-run-row:hover .dsh-pui-run-dismiss,
.dsh-pui-run-row:focus-within .dsh-pui-run-dismiss {
  opacity: 1;
}

@media (hover: none) {
  .dsh-pui-run-dismiss {
    opacity: 1;
  }
}

.dsh-pui-run-dismiss:hover {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsh-pui-run-resize {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 9px;
  margin-top: 2px;
  cursor: ns-resize;
  border-radius: 4px;
}

.dsh-pui-run-resize-bar {
  width: 28px;
  height: 2px;
  border-radius: 999px;
  background: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.28));
  transition: background 0.15s ease, width 0.15s ease;
}

.dsh-pui-run-resize:hover .dsh-pui-run-resize-bar,
.dsh-pui-run-resize[data-resizing='true'] .dsh-pui-run-resize-bar {
  width: 44px;
  background: var(--dsw-alias-brand-primary, #4D6BFE);
}

.dsh-pui-run-hc {
  position: fixed;
  z-index: 9999;
  width: 260px;
  max-width: calc(100vw - 24px);
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-layer-1));
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  box-shadow: var(--dsw-elevation-panel, 0 8px 24px rgba(0, 0, 0, 0.16));
  color: var(--dsw-alias-label-primary);
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.dsh-pui-run-hc-title {
  font-size: 13px;
  font-weight: 500;
  line-height: 18px;
  word-break: break-word;
}

.dsh-pui-run-hc-path {
  font-size: 11px;
  line-height: 15px;
  color: var(--dsw-alias-label-tertiary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsh-pui-run-hc-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  line-height: 15px;
  color: var(--dsw-alias-label-secondary);
}

/* --- Sidebar Title Context (MM-DD prefix) --- */
[data-dsh-pui-title-prefix]::before {
  content: attr(data-dsh-pui-title-prefix);
  display: inline-block;
  flex-shrink: 0;
  margin-right: 6px;
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-caption);
  vertical-align: baseline;
  pointer-events: none;
}

/* MarqueeText's default mask fades the first 12px — hide the date prefix.
   Keep a right-edge fade only so the anchored prefix stays fully legible. */
[data-dsh-pui-title-prefix][data-marquee] {
  -webkit-mask-image: linear-gradient(90deg, #000 0, #000 calc(100% - 12px), transparent 100%) !important;
  mask-image: linear-gradient(90deg, #000 0, #000 calc(100% - 12px), transparent 100%) !important;
  animation: none !important;
}

/* --- Sidebar Project Limit --- */
[data-dsh-pui-limit-hidden='true'] {
  display: none !important;
}

.dsh-pui-limit-more {
  display: flex;
  align-items: center;
  width: 100%;
  height: 28px;
  padding: 0 8px 0 calc(var(--dsh-sidebar-row-padding, 12px) + var(--dsh-workspace-indent, 0px));
  border: 0;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  text-align: left;
}

@media (hover: hover) {
  .dsh-pui-limit-more:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

/* --- Layout Overrides (Turn outline, Pin overview) --- */
/* DSH 0.3.0-rc.3 TurnNavigator has no data-* anchor: its DOM is div.slot > nav >
   div.scroller > div.marks > button[data-index][aria-describedby].  The old
   data-turn-navigator / three-hop selectors matched nothing. */
html[data-dsh-pui-keep-outline='true'] [data-conversation-content] nav:has(> div > div > button[data-index][aria-describedby]) {
  display: block !important;
  visibility: visible !important;
  pointer-events: auto !important;
}

@media (min-width: 768px) {
  html[data-dsh-pui-pin-overview='true'] [data-conversation-content]:not([data-conversation-variant='embedded']) {
    --panel-clear: 24px !important;
    --panel-edge: 8px !important;
    --panel-min-width: 220px !important;
    --dsh-chat-end-reserve: clamp(248px, 30vw, 352px) !important;
  }

  html[data-dsh-pui-pin-overview='true'] [data-conversation-content]:not([data-conversation-variant='embedded']) [data-session-panel='docked'] {
    width: clamp(220px, 28vw, 320px) !important;
  }

  /* The rc.3 panel defines these three variables directly on its probe and
     panel elements, so inheriting overridden values from the ancestor does
     not reach the calculations.  Both elements expose stable data attrs. */
  html[data-dsh-pui-pin-overview='true'] [data-conversation-content]:not([data-conversation-variant='embedded']) [data-session-panel-probe],
  html[data-dsh-pui-pin-overview='true'] [data-conversation-content]:not([data-conversation-variant='embedded']) [data-session-panel] {
    --panel-clear: 24px !important;
    --panel-edge: 8px !important;
    --panel-min-width: 220px !important;
  }
}

/* --- Overview Header Pin Button --- */
.dsh-pui-pin-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.dsh-pui-pin-btn svg {
  transform: rotate(35deg);
  transition: transform 160ms ease;
}

.dsh-pui-pin-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dsh-pui-pin-btn[aria-pressed='true'] {
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4D6BFE));
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4D6BFE)) 12%, transparent);
}

.dsh-pui-pin-btn[aria-pressed='true'] svg {
  transform: rotate(0deg);
}

.dsh-pui-pin-btn:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4D6BFE);
  outline-offset: -2px;
}

/* --- Composer Git & Worktree Pill + Body Popover --- */
[data-dsh-pui-git-bar-mount='true'] {
  display: flex;
  justify-content: flex-start;
  width: 100%;
  margin-bottom: 6px;
}

.dsh-pui-git-pill {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  max-width: 100%;
  padding: 2px 4px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.2));
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1, transparent)) 82%, transparent);
  backdrop-filter: blur(10px) saturate(1.15);
  box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 20%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 16px;
}

.dsh-pui-git-trigger:not(:first-child) {
  position: relative;
}

.dsh-pui-git-trigger:not(:first-child)::before {
  content: '';
  position: absolute;
  left: -1px;
  top: 4px;
  bottom: 4px;
  width: 1px;
  background: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.2));
  opacity: 0.65;
  pointer-events: none;
}

.dsh-pui-git-item,
.dsh-pui-git-trigger {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 240px;
  height: 22px;
  padding: 0 7px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 12px;
  line-height: 16px;
}

.dsh-pui-git-item-btn,
.dsh-pui-git-trigger {
  cursor: pointer;
  transition: background 0.14s ease, color 0.14s ease;
}

.dsh-pui-git-item-btn:hover:not(:disabled),
.dsh-pui-git-trigger:hover:not(:disabled),
.dsh-pui-git-trigger[aria-expanded='true'] {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dsh-pui-git-item:disabled,
.dsh-pui-git-trigger:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.dsh-pui-git-item:focus-visible,
.dsh-pui-git-trigger:focus-visible,
.dsh-pui-git-branch-row:focus-visible,
.dsh-pui-git-pop-search input:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4D6BFE);
  outline-offset: -1px;
}

.dsh-pui-git-name,
.dsh-pui-git-branch {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsh-pui-git-tag {
  display: inline-flex;
  align-items: center;
  height: 15px;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 500;
  line-height: 15px;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
}

.dsh-pui-git-tag[data-tone='warn'] {
  background: color-mix(in srgb, #F59E0B 16%, transparent);
  color: #B45309;
}

body[data-ds-dark-theme] .dsh-pui-git-tag[data-tone='warn'] {
  background: color-mix(in srgb, #F59E0B 24%, transparent);
  color: #FCD34D;
}

.dsh-pui-git-tag[data-tone='error'] {
  background: color-mix(in srgb, #EF4444 16%, transparent);
  color: #DC2626;
}

.dsh-pui-git-dirty-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: #F59E0B;
  flex: none;
}

.dsh-pui-git-pop {
  position: fixed;
  z-index: 9999;
  width: min(340px, calc(100vw - 24px));
  max-width: calc(100vw - 24px);
  max-height: 320px;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--dsw-alias-border-l1, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-layer-1));
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  box-shadow: var(--dsw-elevation-prominent, var(--dsw-elevation-panel, 0 10px 28px rgba(0, 0, 0, 0.2)));
  color: var(--dsw-alias-label-primary);
  overflow: hidden;
}

.dsh-pui-git-pop-search {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-tertiary);
}

.dsh-pui-git-pop-search input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
}

.dsh-pui-git-pop-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dsh-pui-git-pop-repo {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 15px;
}

.dsh-pui-git-pop-notice {
  margin: 2px 4px;
  padding: 6px 8px;
  border-radius: var(--dsw-radius-sm, 6px);
  font-size: 11px;
  line-height: 15px;
  background: color-mix(in srgb, #F59E0B 14%, transparent);
  color: #B45309;
}

body[data-ds-dark-theme] .dsh-pui-git-pop-notice {
  color: #FCD34D;
}

.dsh-pui-git-pop-notice[data-tone='error'] {
  background: color-mix(in srgb, #EF4444 14%, transparent);
  color: #DC2626;
}

.dsh-pui-git-pop-empty {
  padding: 12px 8px;
  text-align: center;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary);
}

.dsh-pui-git-branch-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  text-align: left;
  cursor: pointer;
}

.dsh-pui-git-branch-row:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsh-pui-git-branch-row:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.dsh-pui-git-branch-main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.dsh-pui-git-branch-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsh-pui-git-branch-sub {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}

.dsh-pui-git-branch-right {
  flex: none;
  font-size: 11px;
  color: var(--dsw-alias-brand-primary, #4D6BFE);
}

.dsh-pui-git-pop-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
}

.dsh-pui-git-pop-count {
  flex: 1 1 auto;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
}

.dsh-pui-git-dirty-summary {
  color: #B45309;
  white-space: nowrap;
}

body[data-ds-dark-theme] .dsh-pui-git-dirty-summary {
  color: #FCD34D;
}

.dsh-pui-git-refresh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  flex: none;
  border: 0;
  border-radius: 6px;
  padding: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

.dsh-pui-git-refresh:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dsh-pui-git-refresh:disabled {
  opacity: 0.5;
  cursor: default;
}

.dsh-pui-git-refresh:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4D6BFE);
  outline-offset: -1px;
}

.dsh-pui-git-branch-row[data-active='true']:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l2);
}

.dsh-pui-effort-settings-note {
  margin: 4px 0 8px;
  padding: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 17px;
}

.dsh-pui-effort-settings .dsh-pui-row {
  align-items: center;
  gap: 12px;
  padding: 7px 0;
}

.dsh-pui-effort-settings .dsh-pui-row-text {
  gap: 2px;
  padding-right: 8px;
}

.dsh-pui-effort-settings .dsh-pui-row-title {
  font-size: 13px;
  line-height: 20px;
}

.dsh-pui-effort-settings .dsh-pui-row-desc {
  font-size: 12px;
  line-height: 17px;
}

.dsh-pui-effort-settings .dsh-pui-subdrawer {
  gap: 8px;
  padding: 6px 0 10px 0;
}

.dsh-pui-effort-settings .dsh-pui-subrow {
  gap: 4px 10px;
}

.dsh-pui-effort-settings .dsh-pui-submeta {
  flex-basis: 180px;
  gap: 0;
}

.dsh-pui-effort-settings .dsh-pui-subtitle {
  font-size: 12px;
  line-height: 18px;
}

.dsh-pui-effort-settings .dsh-pui-subdesc {
  font-size: 11px;
  line-height: 16px;
}

.dsh-pui-effort-subtitle {
  margin: 10px 0 2px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
}

.dsh-pui-effort-color {
  width: 44px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  cursor: pointer;
}

.dsh-pui-effort-color::-webkit-color-swatch-wrapper {
  padding: 2px;
}

.dsh-pui-effort-color::-webkit-color-swatch {
  border: none;
  border-radius: 4px;
}

.dsh-pui-effort-color-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.dsh-pui-effort-hex {
  min-width: 56px;
  color: var(--dsw-alias-label-tertiary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  line-height: 16px;
  text-transform: lowercase;
}

.dsh-pui-effort-glyph {
  width: 72px;
  height: 28px;
  padding: 2px 6px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: center;
}

.dsh-pui-effort-glyph:disabled {
  opacity: 0.45;
}

.dsh-pui-effort-actions {
  display: flex;
  justify-content: flex-end;
  padding: 2px 0 8px;
}

.dsh-pui-effort-preview {
  margin: 14px 0 16px;
  padding: 14px 16px 16px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.2));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-module-platform, var(--dsw-alias-settings-card-fill, transparent));
}

.dsh-pui-effort-preview-title {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
}

.dsh-pui-effort-preview-caption {
  margin: 2px 0 10px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

/* The demo reuses the real .dsh-pui-ces-* slider DOM and animation CSS. */
.dsh-pui-effort-demo {
  position: relative;
  padding: 12px 16px 16px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.2));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-settings-card-fill));
}

.dsh-pui-effort-demo-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}

.dsh-pui-effort-demo-value {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
}

.dsh-pui-effort-demo-stage {
  position: relative;
  padding: 8px 0 4px;
}

.dsh-pui-effort-demo-stage .dsh-pui-ces-slider-root {
  pointer-events: none;
}

.dsh-pui-effort-demo-range {
  position: absolute;
  z-index: 5;
  left: 0;
  top: 8px;
  width: 100%;
  height: 36px;
  margin: 0;
  opacity: 0;
  cursor: pointer;
  touch-action: none;
}

.dsh-pui-effort-demo-range:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .dsh-pui-composer-beam-svg path,
  .dsh-pui-sb-slide,
  .dsh-pui-sb-p1,
  .dsh-pui-sb-p2,
  .dsh-pui-sb-p3,
  .dsh-pui-run-spinner-dot,
  .dsh-pui-run-list,
  .dsh-pui-run-chev {
    animation: none !important;
    transition: none !important;
  }
}
`
);
function createGlobalStylesEnhancer({
  store,
  doc = typeof document !== "undefined" ? document : void 0
}) {
  let styleEl = null;
  if (doc?.head) {
    const selector = `style[data-dsh-pui-style="${RUNTIME_STYLE_NAME}"]`;
    styleEl = doc.head.querySelector(selector) ?? doc.createElement("style");
    styleEl.setAttribute("data-dsh-pui-style", RUNTIME_STYLE_NAME);
    styleEl.textContent = RUNTIME_CSS;
    if (!styleEl.isConnected) {
      doc.head.appendChild(styleEl);
    }
  }
  function sync() {
    const root = doc?.documentElement;
    if (!root) return;
    const { settings } = store.getSnapshot();
    const active = settings.enabled;
    if (active) {
      root.setAttribute("data-dsh-pui-enabled", "true");
    } else {
      root.removeAttribute("data-dsh-pui-enabled");
    }
  }
  const unsub = store.subscribe(sync);
  sync();
  return {
    sync,
    dispose() {
      unsub();
      try {
        doc?.documentElement?.removeAttribute("data-dsh-pui-enabled");
      } catch {
      }
      try {
        styleEl?.remove();
      } catch {
      }
      styleEl = null;
    }
  };
}

// src/client/enhancers/layout-overrides.ts
var OUTLINE_ATTR = "data-dsh-pui-keep-outline";
var PIN_OVERVIEW_ATTR = "data-dsh-pui-pin-overview";
function toggleRootAttr(root, attr, active) {
  if (!root) return;
  if (active) {
    if (root.getAttribute(attr) !== "true") {
      root.setAttribute(attr, "true");
    }
  } else {
    root.removeAttribute(attr);
  }
}
function getToggleButtonForSession(doc, sessionId) {
  if (!sessionId) return null;
  const byId = doc.getElementById(`dsh-session-panel-toggle-${sessionId}`);
  if (byId && byId.tagName === "BUTTON") return byId;
  return null;
}
function isPanelCurrentlyOpen(doc, sessionId) {
  const toggle = getToggleButtonForSession(doc, sessionId);
  if (toggle) {
    return toggle.getAttribute("aria-expanded") === "true";
  }
  const panel = doc.querySelector("[data-session-panel]");
  if (!panel) return false;
  const mode = panel.getAttribute("data-session-panel");
  return mode === "docked" || mode === "overlay";
}
function createLayoutOverridesEnhancer({
  store,
  bridge,
  doc = typeof document !== "undefined" ? document : void 0
}) {
  let disposed = false;
  let lastSessionId = "";
  let lastOpenState = false;
  let pendingRestoreSessionId = "";
  let followScheduled = false;
  let unsubscribeObserver = null;
  const appliedForSession = /* @__PURE__ */ new Set();
  const MAX_APPLIED_SESSIONS = 64;
  function markApplied(sessionId) {
    appliedForSession.delete(sessionId);
    appliedForSession.add(sessionId);
    while (appliedForSession.size > MAX_APPLIED_SESSIONS) {
      const oldest = appliedForSession.values().next().value;
      if (oldest === void 0) break;
      appliedForSession.delete(oldest);
    }
  }
  function clearRootAttrs() {
    const root = doc?.documentElement ?? null;
    toggleRootAttr(root, OUTLINE_ATTR, false);
    toggleRootAttr(root, PIN_OVERVIEW_ATTR, false);
  }
  function tryRestorePanelForSession(sessionId) {
    if (disposed || !doc || !sessionId) {
      pendingRestoreSessionId = "";
      return;
    }
    const { settings } = store.getSnapshot();
    if (!settings.enabled || !settings.keepOverviewOpen || !lastOpenState || appliedForSession.has(sessionId)) {
      pendingRestoreSessionId = "";
      return;
    }
    const toggle = getToggleButtonForSession(doc, sessionId);
    if (!toggle) {
      pendingRestoreSessionId = sessionId;
      return;
    }
    pendingRestoreSessionId = "";
    markApplied(sessionId);
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    const visiblePanel = doc.querySelector("[data-session-panel]");
    const mode = visiblePanel?.getAttribute("data-session-panel");
    const isAlreadyShown = expanded || mode === "docked" || mode === "overlay";
    if (!isAlreadyShown && !toggle.disabled) {
      toggle.click();
    }
  }
  function sync() {
    followScheduled = false;
    if (disposed || !doc) return;
    const { settings } = store.getSnapshot();
    const root = doc.documentElement;
    const active = settings.enabled;
    toggleRootAttr(root, OUTLINE_ATTR, Boolean(active && settings.keepTurnOutline));
    toggleRootAttr(root, PIN_OVERVIEW_ATTR, Boolean(active && settings.pinOverview));
    if (!active || !settings.keepOverviewOpen) {
      lastSessionId = bridge.getSnapshot().mainSessionId ?? "";
      lastOpenState = lastSessionId ? isPanelCurrentlyOpen(doc, lastSessionId) : false;
      pendingRestoreSessionId = "";
      appliedForSession.clear();
      return;
    }
    const currentSessionId = bridge.getSnapshot().mainSessionId ?? "";
    if (!currentSessionId) return;
    if (currentSessionId !== lastSessionId) {
      if (lastSessionId) {
        appliedForSession.delete(currentSessionId);
      }
      lastSessionId = currentSessionId;
      pendingRestoreSessionId = lastOpenState ? currentSessionId : "";
      tryRestorePanelForSession(currentSessionId);
    } else if (pendingRestoreSessionId === currentSessionId) {
      tryRestorePanelForSession(currentSessionId);
    } else {
      const currentOpen = isPanelCurrentlyOpen(doc, currentSessionId);
      if (currentOpen || getToggleButtonForSession(doc, currentSessionId)) {
        lastOpenState = currentOpen;
      }
    }
  }
  function scheduleSync() {
    if (disposed || followScheduled) return;
    followScheduled = true;
    const run = () => {
      if (!disposed) sync();
    };
    if (typeof queueMicrotask === "function") queueMicrotask(run);
    else void Promise.resolve().then(run);
  }
  const onDocumentClick = (event) => {
    if (disposed || !doc) return;
    const target = event.target;
    const btn = target?.closest?.('[id^="dsh-session-panel-toggle-"]');
    if (!btn) return;
    const toggleId = btn.id;
    const sid = toggleId.slice("dsh-session-panel-toggle-".length);
    const prevExpanded = btn.getAttribute("aria-expanded") === "true";
    lastSessionId = sid;
    lastOpenState = !prevExpanded;
    pendingRestoreSessionId = "";
    markApplied(sid);
  };
  doc?.addEventListener?.("click", onDocumentClick, true);
  const unsubStore = store.subscribe(scheduleSync);
  const unsubBridge = bridge.subscribe(scheduleSync);
  unsubscribeObserver = subscribeDomObserver(doc, () => {
    const { settings } = store.getSnapshot();
    if (!settings.enabled || !settings.keepOverviewOpen) return;
    scheduleSync();
  });
  sync();
  return {
    sync,
    dispose() {
      if (disposed) return;
      disposed = true;
      doc?.removeEventListener?.("click", onDocumentClick, true);
      unsubStore();
      unsubBridge();
      unsubscribeObserver?.();
      unsubscribeObserver = null;
      pendingRestoreSessionId = "";
      appliedForSession.clear();
      clearRootAttrs();
    }
  };
}

// src/client/enhancers/project-limit.ts
var HIDDEN_ATTR = "data-dsh-pui-limit-hidden";
var MORE_BTN_ATTR = "data-dsh-pui-limit-more";
function isExemptFromLimit(row, bridge) {
  if (row.getAttribute("aria-current") === "page" || row.getAttribute("aria-selected") === "true") {
    return true;
  }
  if (row.getAttribute("data-dsh-pui-sb-running") === "true") {
    return true;
  }
  if (row.querySelector('[data-state="ongoing"], [data-state="warning"]')) {
    return true;
  }
  const key = row.getAttribute("data-row-key");
  if (bridge && key && key.startsWith("session:")) {
    const rec = bridge.getSnapshot().sessionsById.get(key.slice("session:".length));
    if (rec) {
      if (rec.isMainView || rec.status.running || rec.status.waiting || rec.status.completionUnread || rec.status.activeSubagentCount > 0) {
        return true;
      }
    }
  }
  return false;
}
function createProjectLimitEnhancer({
  store,
  bridge,
  doc = typeof document !== "undefined" ? document : void 0
}) {
  let disposed = false;
  let scheduled = false;
  let unsubscribeObserver = null;
  const userExpandedGroups = /* @__PURE__ */ new Set();
  const autoExpandedGroups = /* @__PURE__ */ new Set();
  const suppressedNativeOverflows = /* @__PURE__ */ new Set();
  function clearAll() {
    if (!doc) return;
    for (const row of doc.querySelectorAll(`[${HIDDEN_ATTR}]`)) {
      row.removeAttribute(HIDDEN_ATTR);
    }
    for (const btn of doc.querySelectorAll(`[${MORE_BTN_ATTR}]`)) {
      btn.remove();
    }
    for (const nativeBtn of [...suppressedNativeOverflows]) {
      nativeBtn.removeAttribute(HIDDEN_ATTR);
      suppressedNativeOverflows.delete(nativeBtn);
    }
  }
  function restoreNativeOverflow(overflowBtn) {
    if (!overflowBtn) return;
    overflowBtn.removeAttribute(HIDDEN_ATTR);
    suppressedNativeOverflows.delete(overflowBtn);
  }
  function sync() {
    scheduled = false;
    if (disposed || !doc) return;
    for (const nativeBtn of [...suppressedNativeOverflows]) {
      if (!nativeBtn.isConnected) suppressedNativeOverflows.delete(nativeBtn);
    }
    const { settings } = store.getSnapshot();
    const limit = settings.enabled ? settings.sidebarProjectLimit : 0;
    if (limit === 0) {
      userExpandedGroups.clear();
      clearAll();
      return;
    }
    const wsHeaders = doc.querySelectorAll('[data-row-key^="workspace:"]');
    const seenButtons = /* @__PURE__ */ new Set();
    for (const wsRow of wsHeaders) {
      const groupKey = wsRow.getAttribute("data-row-key") ?? "";
      const container = wsRow.parentElement;
      if (!groupKey || !container) continue;
      const sessionRows = [...container.children].filter(
        (el) => el.matches?.('[data-row-key^="session:"]')
      );
      const nativeOverflowBtn = [...container.children].find(
        (el) => el.matches?.('button[data-row-key^="overflow:"]')
      ) ?? null;
      if (limit === -1) {
        for (const r of sessionRows) r.removeAttribute(HIDDEN_ATTR);
        container.querySelector(`:scope > [${MORE_BTN_ATTR}]`)?.remove();
        restoreNativeOverflow(nativeOverflowBtn);
        if (nativeOverflowBtn && nativeOverflowBtn.getAttribute("aria-expanded") === "false" && !autoExpandedGroups.has(groupKey)) {
          autoExpandedGroups.add(groupKey);
          nativeOverflowBtn.click();
        }
        continue;
      }
      if (limit === 10 && nativeOverflowBtn) {
        const isCollapsed = nativeOverflowBtn.getAttribute("aria-expanded") === "false";
        if (isCollapsed && !autoExpandedGroups.has(groupKey) && sessionRows.length < 10) {
          autoExpandedGroups.add(groupKey);
          nativeOverflowBtn.click();
        }
      }
      if (sessionRows.length <= limit) {
        for (const r of sessionRows) r.removeAttribute(HIDDEN_ATTR);
        container.querySelector(`:scope > [${MORE_BTN_ATTR}]`)?.remove();
        restoreNativeOverflow(nativeOverflowBtn);
        continue;
      }
      const expanded = userExpandedGroups.has(groupKey);
      let hiddenCount = 0;
      sessionRows.forEach((row, index) => {
        if (!expanded && index >= limit && !isExemptFromLimit(row, bridge)) {
          row.setAttribute(HIDDEN_ATTR, "true");
          hiddenCount += 1;
        } else {
          row.removeAttribute(HIDDEN_ATTR);
        }
      });
      if (limit >= 1 && limit <= 4 && nativeOverflowBtn && !expanded) {
        const workspaceId = groupKey.startsWith("workspace:") ? groupKey.slice("workspace:".length) : groupKey;
        const totalWorkspaceSessions = bridge?.getSnapshot().workspaceSessionCounts?.get(workspaceId);
        if (totalWorkspaceSessions !== void 0 && totalWorkspaceSessions > sessionRows.length) {
          hiddenCount += totalWorkspaceSessions - sessionRows.length;
        }
      }
      if (hiddenCount === 0 && !expanded) {
        container.querySelector(`:scope > [${MORE_BTN_ATTR}]`)?.remove();
        restoreNativeOverflow(nativeOverflowBtn);
        continue;
      }
      if (nativeOverflowBtn && !expanded) {
        nativeOverflowBtn.setAttribute(HIDDEN_ATTR, "true");
        suppressedNativeOverflows.add(nativeOverflowBtn);
      } else {
        restoreNativeOverflow(nativeOverflowBtn);
      }
      let moreBtn = container.querySelector(`:scope > [${MORE_BTN_ATTR}]`);
      if (!moreBtn) {
        moreBtn = doc.createElement("button");
        moreBtn.type = "button";
        moreBtn.className = "dsh-pui-limit-more";
        moreBtn.setAttribute(MORE_BTN_ATTR, "true");
        moreBtn.setAttribute("data-testid", "dsh-pui-limit-more");
        moreBtn.addEventListener("click", () => {
          if (userExpandedGroups.has(groupKey)) {
            userExpandedGroups.delete(groupKey);
          } else {
            userExpandedGroups.add(groupKey);
            const liveNativeBtn = [...container.children].find(
              (el) => el.matches?.('button[data-row-key^="overflow:"]')
            );
            if (liveNativeBtn && liveNativeBtn.getAttribute("aria-expanded") === "false") {
              liveNativeBtn.click();
            }
          }
          sync();
        });
        if (nativeOverflowBtn && nativeOverflowBtn.parentElement === container) {
          container.insertBefore(moreBtn, nativeOverflowBtn);
        } else {
          container.appendChild(moreBtn);
        }
      }
      const nextExpandedAttr = expanded ? "true" : "false";
      if (moreBtn.getAttribute("aria-expanded") !== nextExpandedAttr) {
        moreBtn.setAttribute("aria-expanded", nextExpandedAttr);
      }
      const nextLabel = expanded ? store.t("limit.collapse") : store.t("limit.showMore", { count: hiddenCount });
      if (moreBtn.textContent !== nextLabel) {
        moreBtn.textContent = nextLabel;
      }
      seenButtons.add(moreBtn);
    }
    for (const staleBtn of doc.querySelectorAll(`[${MORE_BTN_ATTR}]`)) {
      if (!seenButtons.has(staleBtn)) {
        staleBtn.remove();
      }
    }
  }
  function scheduleSync() {
    if (disposed || scheduled) return;
    scheduled = true;
    const run = () => {
      if (!disposed) sync();
    };
    if (typeof queueMicrotask === "function") queueMicrotask(run);
    else void Promise.resolve().then(run);
  }
  const unsub = store.subscribe(scheduleSync);
  const unsubBridge = bridge?.subscribe(scheduleSync);
  unsubscribeObserver = subscribeDomObserver(doc, (records) => {
    for (const rec of records) {
      const target = rec.target;
      if (target?.hasAttribute?.(MORE_BTN_ATTR)) continue;
      if (rec.type === "attributes") {
        const attr = rec.attributeName ?? "";
        if (attr.startsWith("data-dsh-pui-")) continue;
      }
      if (rec.type === "childList") {
        const onlyOwn = [...rec.addedNodes].every((n) => n.hasAttribute?.(MORE_BTN_ATTR)) && [...rec.removedNodes].every((n) => n.hasAttribute?.(MORE_BTN_ATTR));
        if (onlyOwn) continue;
      }
      scheduleSync();
      return;
    }
  });
  sync();
  return {
    sync,
    dispose() {
      if (disposed) return;
      disposed = true;
      unsub();
      unsubBridge?.();
      unsubscribeObserver?.();
      unsubscribeObserver = null;
      userExpandedGroups.clear();
      autoExpandedGroups.clear();
      clearAll();
    }
  };
}

// src/client/enhancers/sidebar-beam.ts
var LAYER_ATTR = "data-dsh-pui-sb-layer";
var RUNNING_ATTR = "data-dsh-pui-sb-running";
var STATE_ATTR = "data-dsh-pui-sb-state";
var PREVIEW_ATTR = "data-dsh-pui-sb-preview";
var NATIVE_SPINNER_ATTR = "data-dsh-pui-native-spinner";
function buildBeamLayer(doc) {
  const mk = (cls) => {
    const el = doc.createElement("span");
    el.className = cls;
    return el;
  };
  const layer = mk("dsh-pui-sb-layer");
  layer.setAttribute(LAYER_ATTR, "true");
  layer.setAttribute("aria-hidden", "true");
  const glow = mk("dsh-pui-sb-glow");
  const glowFade = mk("dsh-pui-sb-fade");
  const glowSlide = mk("dsh-pui-sb-slide");
  glowSlide.append(
    mk("dsh-pui-sb-plume"),
    mk("dsh-pui-sb-p1"),
    mk("dsh-pui-sb-p2"),
    mk("dsh-pui-sb-p3")
  );
  glowFade.appendChild(glowSlide);
  glow.appendChild(glowFade);
  const border = mk("dsh-pui-sb-border");
  const borderFade = mk("dsh-pui-sb-fade");
  const borderSlide = mk("dsh-pui-sb-slide");
  borderSlide.append(
    mk("dsh-pui-sb-edge"),
    mk("dsh-pui-sb-p1"),
    mk("dsh-pui-sb-p2"),
    mk("dsh-pui-sb-p3")
  );
  borderFade.appendChild(borderSlide);
  border.appendChild(borderFade);
  layer.append(glow, border);
  return layer;
}
function getRowSessionId(row) {
  const direct = row.getAttribute("data-dsh-pui-session-id");
  if (direct) return direct;
  const rowKey = row.getAttribute("data-row-key");
  if (rowKey && rowKey.startsWith("session:")) {
    return rowKey.slice("session:".length);
  }
  return null;
}
function resolveRowState(row, sessionRecord) {
  if (sessionRecord) {
    if (sessionRecord.status.waiting) return "waiting";
    if (sessionRecord.status.running || sessionRecord.status.activeSubagentCount > 0) {
      return "running";
    }
    return null;
  }
  if (row.querySelector('[data-state="ongoing"]')) {
    return "running";
  }
  return null;
}
function createSidebarBeamEnhancer({
  store,
  bridge,
  doc = typeof document !== "undefined" ? document : void 0
}) {
  let disposed = false;
  let scheduled = false;
  let unsubscribeObserver = null;
  const decoratedRows = /* @__PURE__ */ new Set();
  const taggedSpinners = /* @__PURE__ */ new Set();
  function clearRootProperties() {
    const root = doc?.documentElement;
    if (!root) return;
    root.removeAttribute("data-dsh-pui-sb-style");
    root.removeAttribute("data-dsh-pui-sb-palette");
    root.removeAttribute("data-dsh-pui-sb-hide-spinner");
    root.style.removeProperty("--dsh-pui-sb-speed");
    for (let i = 0; i < 6; i++) {
      root.style.removeProperty(`--dsh-pui-stop-${i}`);
    }
  }
  function clearRowDecoration(row) {
    row.removeAttribute(RUNNING_ATTR);
    row.removeAttribute(STATE_ATTR);
    row.removeAttribute(PREVIEW_ATTR);
    const layer = row.querySelector(`:scope > [${LAYER_ATTR}="true"]`);
    if (layer) {
      layer.remove();
    }
    decoratedRows.delete(row);
  }
  function clearSpinnerTagsForRow(row) {
    for (const spinner of [...taggedSpinners]) {
      if (!spinner.isConnected || row.contains(spinner)) {
        try {
          spinner.removeAttribute(NATIVE_SPINNER_ATTR);
        } catch {
        }
        taggedSpinners.delete(spinner);
      }
    }
  }
  function clearAllDecorations() {
    for (const spinner of taggedSpinners) {
      try {
        spinner.removeAttribute(NATIVE_SPINNER_ATTR);
      } catch {
      }
    }
    taggedSpinners.clear();
    for (const row of [...decoratedRows]) {
      clearRowDecoration(row);
    }
    decoratedRows.clear();
    if (doc) {
      for (const stale of doc.querySelectorAll(`[${LAYER_ATTR}="true"]`)) {
        stale.remove();
      }
      for (const staleRow of doc.querySelectorAll(`[${RUNNING_ATTR}]`)) {
        staleRow.removeAttribute(RUNNING_ATTR);
        staleRow.removeAttribute(STATE_ATTR);
        staleRow.removeAttribute(PREVIEW_ATTR);
      }
      for (const staleSpinner of doc.querySelectorAll(`[${NATIVE_SPINNER_ATTR}]`)) {
        staleSpinner.removeAttribute(NATIVE_SPINNER_ATTR);
      }
    }
  }
  function sync() {
    scheduled = false;
    if (disposed || !doc) return;
    const { settings, sidebarBeamPreview } = store.getSnapshot();
    const active = settings.enabled && settings.sidebarRunningBeam;
    if (!active) {
      clearRootProperties();
      clearAllDecorations();
      return;
    }
    const root = doc.documentElement;
    const effectivePalette = resolveEffectiveSidebarPalette(
      settings.sidebarRunningBeamPalette,
      settings.composerWorkingBeamPalette
    );
    const stops = getPaletteCssStops(effectivePalette);
    const speedRatio = Math.max(0.25, Math.min(2, settings.sidebarRunningBeamSpeed / 100));
    if (root) {
      if (root.getAttribute("data-dsh-pui-sb-style") !== settings.sidebarRunningBeamStyle) {
        root.setAttribute("data-dsh-pui-sb-style", settings.sidebarRunningBeamStyle);
      }
      if (root.getAttribute("data-dsh-pui-sb-palette") !== effectivePalette) {
        root.setAttribute("data-dsh-pui-sb-palette", effectivePalette);
      }
      if (settings.sidebarHideNativeSpinner) {
        if (root.getAttribute("data-dsh-pui-sb-hide-spinner") !== "true") {
          root.setAttribute("data-dsh-pui-sb-hide-spinner", "true");
        }
      } else {
        root.removeAttribute("data-dsh-pui-sb-hide-spinner");
      }
      const speedValue = String(speedRatio);
      if (root.style.getPropertyValue("--dsh-pui-sb-speed") !== speedValue) {
        root.style.setProperty("--dsh-pui-sb-speed", speedValue);
      }
      for (let i = 0; i < 6; i++) {
        const stopValue = stops[i] ?? stops[0] ?? "#4D6BFE";
        if (root.style.getPropertyValue(`--dsh-pui-stop-${i}`) !== stopValue) {
          root.style.setProperty(`--dsh-pui-stop-${i}`, stopValue);
        }
      }
    }
    const bridgeSnap = bridge.getSnapshot();
    const candidates = [
      ...doc.querySelectorAll('[data-row-key^="session:"], .dsh-pui-run-item[data-dsh-pui-session-id]')
    ];
    const nextActiveRows = /* @__PURE__ */ new Map();
    let hasRealRunning = false;
    for (const row of candidates) {
      const sessionId = getRowSessionId(row);
      const record = sessionId ? bridgeSnap.sessionsById.get(sessionId) : void 0;
      const rowState = resolveRowState(row, record);
      if (rowState) {
        hasRealRunning = true;
        nextActiveRows.set(row, { state: rowState, preview: false });
      }
    }
    if (sidebarBeamPreview && !hasRealRunning && candidates.length > 0) {
      const previewRow = candidates[0];
      nextActiveRows.set(previewRow, { state: "running", preview: true });
    }
    for (const existingRow of [...decoratedRows]) {
      if (!existingRow.isConnected || !nextActiveRows.has(existingRow)) {
        clearSpinnerTagsForRow(existingRow);
        clearRowDecoration(existingRow);
      }
    }
    for (const [row, meta] of nextActiveRows) {
      if (row.getAttribute(RUNNING_ATTR) !== "true") {
        row.setAttribute(RUNNING_ATTR, "true");
      }
      if (row.getAttribute(STATE_ATTR) !== meta.state) {
        row.setAttribute(STATE_ATTR, meta.state);
      }
      if (meta.preview) {
        row.setAttribute(PREVIEW_ATTR, "true");
      } else {
        row.removeAttribute(PREVIEW_ATTR);
      }
      if (!row.querySelector(`:scope > [${LAYER_ATTR}="true"]`)) {
        row.appendChild(buildBeamLayer(doc));
      }
      if (meta.state === "running" && !meta.preview) {
        const spinners = row.querySelectorAll('[data-state="ongoing"]');
        for (const spinner of spinners) {
          if (spinner.getAttribute(NATIVE_SPINNER_ATTR) !== "true") {
            spinner.setAttribute(NATIVE_SPINNER_ATTR, "true");
          }
          taggedSpinners.add(spinner);
        }
      } else {
        clearSpinnerTagsForRow(row);
      }
      decoratedRows.add(row);
    }
  }
  function scheduleSync() {
    if (disposed || scheduled) return;
    scheduled = true;
    const run = () => {
      if (!disposed) sync();
    };
    if (typeof queueMicrotask === "function") queueMicrotask(run);
    else void Promise.resolve().then(run);
  }
  const unsubStore = store.subscribe(scheduleSync);
  const unsubBridge = bridge.subscribe(scheduleSync);
  unsubscribeObserver = subscribeDomObserver(doc, (records) => {
    for (const record of records) {
      const target = record.target;
      if (target?.hasAttribute?.(LAYER_ATTR) || target?.closest?.(`[${LAYER_ATTR}="true"]`)) {
        continue;
      }
      if (record.type === "attributes") {
        const attr = record.attributeName ?? "";
        if (attr.startsWith("data-dsh-pui-")) continue;
      }
      if (record.type === "childList") {
        const addedOnlySelf = [...record.addedNodes].every((n) => n.hasAttribute?.(LAYER_ATTR)) && [...record.removedNodes].every((n) => n.hasAttribute?.(LAYER_ATTR));
        if (addedOnlySelf) continue;
      }
      scheduleSync();
      return;
    }
  });
  sync();
  return {
    sync,
    dispose() {
      if (disposed) return;
      disposed = true;
      unsubStore();
      unsubBridge();
      unsubscribeObserver?.();
      unsubscribeObserver = null;
      clearRootProperties();
      clearAllDecorations();
    }
  };
}

// src/client/enhancers/taskbar-badge.ts
var BADGE_PREFIX_RE = /^\(\d+\)\s+/;
function stripTitleBadge(title) {
  return String(title || "").replace(BADGE_PREFIX_RE, "");
}
function createTaskbarBadgeEnhancer({
  store,
  bridge,
  doc = typeof document !== "undefined" ? document : void 0,
  win = typeof window !== "undefined" ? window : globalThis
}) {
  let disposed = false;
  let titleSyncing = false;
  let lastAppliedTitle = null;
  let titleObserver = null;
  let lastActiveRunningId = "";
  const unfocusedFinishedIds = /* @__PURE__ */ new Set();
  const isWindowFocused = () => {
    try {
      if (doc?.hidden) return false;
      if (typeof doc?.hasFocus === "function") {
        return doc.hasFocus();
      }
    } catch {
    }
    return true;
  };
  function writeDocumentTitle(nextTitle) {
    if (!doc || typeof doc.title !== "string") return;
    if (doc.title === nextTitle) return;
    titleSyncing = true;
    lastAppliedTitle = nextTitle;
    try {
      doc.title = nextTitle;
    } finally {
      const clearFlag = () => {
        titleSyncing = false;
      };
      if (typeof queueMicrotask === "function") queueMicrotask(clearFlag);
      else void Promise.resolve().then(clearFlag);
    }
  }
  function sync() {
    if (disposed || !doc) return;
    const { settings } = store.getSnapshot();
    const snap = bridge.getSnapshot();
    const mainId = snap.mainSessionId ?? "";
    const focused = isWindowFocused();
    if (focused && mainId) {
      unfocusedFinishedIds.delete(mainId);
    }
    if (mainId) {
      const mainRecord = snap.sessionsById.get(mainId);
      const isRunningNow = Boolean(
        mainRecord && (mainRecord.status.running || mainRecord.status.waiting || mainRecord.status.activeSubagentCount > 0)
      );
      if (isRunningNow) {
        lastActiveRunningId = mainId;
      } else if (lastActiveRunningId === mainId) {
        lastActiveRunningId = "";
        if (!focused && mainRecord && !mainRecord.archived) {
          unfocusedFinishedIds.add(mainId);
        }
      }
    }
    for (const sid of [...unfocusedFinishedIds]) {
      const rec = snap.sessionsById.get(sid);
      if (!rec || rec.archived || rec.status.running || rec.status.activeSubagentCount > 0) {
        unfocusedFinishedIds.delete(sid);
      }
    }
    let badgeCount = 0;
    if (settings.enabled && settings.taskbarBadge) {
      const unreadOrWaitingIds = new Set(unfocusedFinishedIds);
      for (const rec of snap.sessionsById.values()) {
        if (rec.archived || rec.blank) continue;
        if (rec.status.completionUnread || rec.status.waiting) {
          if (focused && rec.id === mainId) continue;
          unreadOrWaitingIds.add(rec.id);
        }
      }
      badgeCount = unreadOrWaitingIds.size;
    }
    if (typeof doc.title === "string" && doc.title.length > 0) {
      const clean = stripTitleBadge(doc.title);
      const nextTitle = badgeCount > 0 ? `(${badgeCount}) ${clean}` : clean;
      writeDocumentTitle(nextTitle);
    }
  }
  const onFocusOrVisibility = () => {
    sync();
  };
  const unsubStore = store.subscribe(sync);
  const unsubBridge = bridge.subscribe(sync);
  const MutationObserverCtor = doc?.defaultView?.MutationObserver ?? (typeof MutationObserver === "function" ? MutationObserver : void 0);
  const titleHost = doc?.head ?? null;
  if (MutationObserverCtor && titleHost) {
    titleObserver = new MutationObserverCtor(() => {
      if (titleSyncing && doc?.title === lastAppliedTitle) return;
      sync();
    });
    titleObserver.observe(titleHost, {
      childList: true,
      characterData: true,
      subtree: true
    });
  }
  win?.addEventListener?.("focus", onFocusOrVisibility);
  win?.addEventListener?.("blur", onFocusOrVisibility);
  doc?.addEventListener?.("visibilitychange", onFocusOrVisibility);
  sync();
  return {
    sync,
    dispose() {
      if (disposed) return;
      disposed = true;
      unsubStore();
      unsubBridge();
      titleObserver?.disconnect();
      titleObserver = null;
      win?.removeEventListener?.("focus", onFocusOrVisibility);
      win?.removeEventListener?.("blur", onFocusOrVisibility);
      doc?.removeEventListener?.("visibilitychange", onFocusOrVisibility);
      unfocusedFinishedIds.clear();
      if (doc && typeof doc.title === "string" && doc.title.length > 0) {
        writeDocumentTitle(stripTitleBadge(doc.title));
      }
    }
  };
}

// src/client/enhancers/title-context.ts
var PREFIX_ATTR = "data-dsh-pui-title-prefix";
function formatDatePrefix(createdAtMs) {
  if (!Number.isFinite(createdAtMs) || createdAtMs <= 0) return "";
  const d = new Date(createdAtMs);
  if (Number.isNaN(d.getTime())) return "";
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${mm}-${dd}`;
}
function findTitleAnchorElement(row) {
  if (row.querySelector("input, textarea")) return null;
  for (const child of [...row.children]) {
    const el = child;
    if (el.hasAttribute("data-dsh-pui-sb-layer")) continue;
    if (el.querySelector("[data-state]")) continue;
    const cls = typeof el.className === "string" ? el.className : "";
    if (/rowResting|rowActions|slot|time/i.test(cls)) continue;
    if (el.querySelector("button[aria-haspopup]")) continue;
    const text = (el.textContent ?? "").trim();
    if (!text) continue;
    return el;
  }
  return null;
}
function createTitleContextEnhancer({
  store,
  bridge,
  doc = typeof document !== "undefined" ? document : void 0
}) {
  let disposed = false;
  let scheduled = false;
  let unsubscribeObserver = null;
  let activeTargets = /* @__PURE__ */ new Set();
  function clearAll() {
    for (const el of activeTargets) {
      try {
        el.removeAttribute(PREFIX_ATTR);
      } catch {
      }
    }
    activeTargets.clear();
    if (doc) {
      for (const stale of doc.querySelectorAll(`[${PREFIX_ATTR}]`)) {
        stale.removeAttribute(PREFIX_ATTR);
      }
    }
  }
  function sync() {
    scheduled = false;
    if (disposed || !doc) return;
    const { settings } = store.getSnapshot();
    if (!settings.enabled || !settings.sidebarTitleContext) {
      clearAll();
      return;
    }
    const snap = bridge.getSnapshot();
    const rows = doc.querySelectorAll('[data-row-key^="session:"]');
    const nextTargets = /* @__PURE__ */ new Set();
    for (const row of rows) {
      const rowKey = row.getAttribute("data-row-key");
      if (!rowKey || !rowKey.startsWith("session:")) continue;
      const sessionId = rowKey.slice("session:".length);
      const rec = snap.sessionsById.get(sessionId);
      if (!rec) continue;
      const dateStr = formatDatePrefix(rec.createdAtMs || rec.updatedAtMs);
      if (!dateStr) continue;
      const titleEl = findTitleAnchorElement(row);
      if (!titleEl) continue;
      const prefix = dateStr;
      if (titleEl.getAttribute(PREFIX_ATTR) !== prefix) {
        titleEl.setAttribute(PREFIX_ATTR, prefix);
      }
      nextTargets.add(titleEl);
    }
    for (const prevEl of activeTargets) {
      if (!nextTargets.has(prevEl) || !prevEl.isConnected) {
        try {
          prevEl.removeAttribute(PREFIX_ATTR);
        } catch {
        }
      }
    }
    if (doc) {
      for (const stale of doc.querySelectorAll(`[${PREFIX_ATTR}]`)) {
        if (!nextTargets.has(stale)) {
          stale.removeAttribute(PREFIX_ATTR);
        }
      }
    }
    activeTargets = nextTargets;
  }
  function scheduleSync() {
    if (disposed || scheduled) return;
    scheduled = true;
    const run = () => {
      if (!disposed) sync();
    };
    if (typeof queueMicrotask === "function") queueMicrotask(run);
    else void Promise.resolve().then(run);
  }
  const unsubStore = store.subscribe(scheduleSync);
  const unsubBridge = bridge.subscribe(scheduleSync);
  unsubscribeObserver = subscribeDomObserver(doc, (records) => {
    for (const rec of records) {
      if (rec.type === "attributes" && rec.attributeName === PREFIX_ATTR) continue;
      scheduleSync();
      return;
    }
  });
  sync();
  return {
    sync,
    dispose() {
      if (disposed) return;
      disposed = true;
      unsubStore();
      unsubBridge();
      unsubscribeObserver?.();
      unsubscribeObserver = null;
      clearAll();
    }
  };
}

// src/client/motion.ts
var FRAME_REQUEST_LEAD_MS = 4;
var PLUGIN_ANIMATION_PREFIX = "dsh-pui-";
function isManagedPluginAnimation(animation) {
  const animName = animation.animationName ?? "";
  if (!animName.startsWith(PLUGIN_ANIMATION_PREFIX)) return false;
  try {
    const timing = animation.effect?.getTiming?.();
    if (!timing || timing.iterations !== Infinity) return false;
  } catch {
    return false;
  }
  return typeof animation.currentTime === "number" && Number.isFinite(animation.currentTime) && Number.isFinite(animation.playbackRate) && animation.playbackRate > 0;
}
function createMotionController(doc = typeof document !== "undefined" ? document : void 0, win = typeof window !== "undefined" ? window : globalThis) {
  const animations = /* @__PURE__ */ new Map();
  const frameCallbacks = /* @__PURE__ */ new Set();
  let active = false;
  let frameInterval = 0;
  let frameId = null;
  let wakeTimer = null;
  let nextFrameAt = null;
  let disposed = false;
  const nowMs2 = () => {
    try {
      return win?.performance?.now?.() ?? Date.now();
    } catch {
      return Date.now();
    }
  };
  const raf = (cb) => {
    const fn = win?.requestAnimationFrame ?? globalThis.requestAnimationFrame;
    if (typeof fn !== "function") return null;
    return fn.call(win ?? globalThis, cb);
  };
  const cancelRaf = (id) => {
    const fn = win?.cancelAnimationFrame ?? globalThis.cancelAnimationFrame;
    if (typeof fn === "function") fn.call(win ?? globalThis, id);
  };
  function cancelFrame2() {
    if (wakeTimer !== null) {
      clearTimeout(wakeTimer);
      wakeTimer = null;
    }
    if (frameId !== null) {
      cancelRaf(frameId);
      frameId = null;
    }
    nextFrameAt = null;
  }
  function scheduleFrame2() {
    if (disposed || frameId !== null || wakeTimer !== null) return;
    if (doc?.hidden) return;
    if (!animations.size && !frameCallbacks.size) return;
    const remaining = active && nextFrameAt !== null ? nextFrameAt - nowMs2() : 0;
    if (remaining > FRAME_REQUEST_LEAD_MS) {
      wakeTimer = setTimeout(() => {
        wakeTimer = null;
        scheduleFrame2();
      }, Math.ceil(remaining - FRAME_REQUEST_LEAD_MS));
    } else {
      const id = raf(onFrame);
      if (id !== null) {
        frameId = id;
      } else {
        wakeTimer = setTimeout(() => {
          wakeTimer = null;
          onFrame(nowMs2());
        }, active && frameInterval > 0 ? Math.max(1, Math.round(frameInterval)) : 16);
      }
    }
  }
  function onFrame(now) {
    frameId = null;
    if (disposed || doc?.hidden) {
      nextFrameAt = null;
      return;
    }
    if (active && nextFrameAt !== null && now + 0.5 < nextFrameAt) {
      scheduleFrame2();
      return;
    }
    nextFrameAt = !active || nextFrameAt === null || now - nextFrameAt >= frameInterval ? now + frameInterval : nextFrameAt + frameInterval;
    const ready = [];
    for (const [animation, timing] of animations) {
      const target = animation.effect?.target;
      const playState = animation.playState;
      if (!target || !target.isConnected || playState === "idle") {
        animations.delete(animation);
      } else if (!animation.pending) {
        if (playState === "paused") {
          let cssPaused = false;
          try {
            cssPaused = doc?.defaultView?.getComputedStyle?.(target).animationPlayState === "paused";
          } catch {
          }
          if (!cssPaused) ready.push([animation, timing]);
        } else if (playState === "running") {
          animation.pause();
        }
      }
    }
    for (const [animation, timing] of ready) {
      try {
        const liveRate = Number(animation.playbackRate);
        if (Number.isFinite(liveRate) && liveRate >= 0) timing.rate = liveRate;
        const delta = Math.max(0, now - timing.lastFrame);
        timing.lastFrame = now;
        animation.currentTime = Number(animation.currentTime) + delta * timing.rate;
      } catch {
        animations.delete(animation);
      }
    }
    const callbacks = [...frameCallbacks];
    for (const cb of callbacks) {
      if (frameCallbacks.delete(cb)) {
        try {
          cb(now);
        } catch {
        }
      }
    }
    if (!animations.size && !frameCallbacks.size) {
      nextFrameAt = null;
    }
    scheduleFrame2();
  }
  function track(animation) {
    if (!active || animations.has(animation) || animation.playState !== "running") return;
    if (!isManagedPluginAnimation(animation)) return;
    const playbackRate = animation.playbackRate;
    try {
      animation.pause();
    } catch {
      return;
    }
    animations.set(animation, {
      lastFrame: nowMs2(),
      rate: playbackRate
    });
    scheduleFrame2();
  }
  function onAnimationStart(event) {
    const animEvent = event;
    if (!animEvent.animationName?.startsWith(PLUGIN_ANIMATION_PREFIX)) return;
    const target = event.target;
    target?.getAnimations?.().forEach(track);
  }
  function onVisibilityChange() {
    if (doc?.hidden) {
      cancelFrame2();
    } else {
      const now = nowMs2();
      for (const timing of animations.values()) timing.lastFrame = now;
      scheduleFrame2();
    }
  }
  function sync(enabled, fps = 0) {
    if (disposed) return;
    const rate = ANIMATION_FPS_OPTIONS.includes(fps) ? fps : 0;
    const interval = rate > 0 ? 1e3 / rate : null;
    const shouldRun = Boolean(enabled && interval !== null);
    if (shouldRun === active) {
      if (active && interval !== null && frameInterval !== interval) {
        frameInterval = interval;
        cancelFrame2();
        scheduleFrame2();
      }
      return;
    }
    if (shouldRun && interval !== null) {
      frameInterval = interval;
    }
    active = shouldRun;
    if (active) {
      doc?.addEventListener?.("animationstart", onAnimationStart, true);
      doc?.addEventListener?.("visibilitychange", onVisibilityChange);
      if (typeof doc?.getAnimations === "function") {
        try {
          doc.getAnimations().forEach(track);
        } catch {
        }
      }
      scheduleFrame2();
    } else {
      doc?.removeEventListener?.("animationstart", onAnimationStart, true);
      doc?.removeEventListener?.("visibilitychange", onVisibilityChange);
      for (const animation of animations.keys()) {
        try {
          const target = animation.effect?.target;
          if (target?.isConnected && animation.playState === "paused") {
            animation.play();
          }
        } catch {
        }
      }
      animations.clear();
      cancelFrame2();
      scheduleFrame2();
    }
  }
  return {
    get active() {
      return active;
    },
    fpsOptions: ANIMATION_FPS_OPTIONS,
    sync,
    requestFrame(callback) {
      if (disposed) return () => {
      };
      frameCallbacks.add(callback);
      scheduleFrame2();
      return () => {
        frameCallbacks.delete(callback);
        if (!animations.size && !frameCallbacks.size) {
          cancelFrame2();
        }
      };
    },
    dispose() {
      if (disposed) return;
      frameCallbacks.clear();
      sync(false);
      cancelFrame2();
      disposed = true;
    }
  };
}

// src/client/store.ts
var SETTINGS_STORAGE_KEY = "dsh.power-ui.settings";
var LEGACY_EFFORT_STORAGE_KEY = "dsh-power-ui.settings";
var LEGACY_EFFORT_HINT_KEY = "dsh-power-ui.settings.right-click-hint";
function readBootVersion() {
  try {
    if (typeof window === "undefined") return PLUGIN_VERSION;
    const raw = window.__DSH_POWER_UI_BOOT__?.version;
    const parsed = parseSemver(raw);
    return parsed ? parsed.raw : PLUGIN_VERSION;
  } catch {
    return PLUGIN_VERSION;
  }
}
function readBootSettings() {
  try {
    if (typeof window === "undefined") return null;
    const boot = window.__DSH_POWER_UI_BOOT__;
    if (boot && typeof boot.settings === "object" && boot.settings !== null) {
      return normalizeSettings(boot.settings);
    }
  } catch {
  }
  return null;
}
function readCachedSettings() {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return null;
    return parseSettingsJson(raw);
  } catch {
    return null;
  }
}
function writeCachedSettings(settings) {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
  }
}
function consumeLegacyEffortPatch() {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LEGACY_EFFORT_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_EFFORT_HINT_KEY);
    if (!raw) return null;
    window.localStorage.removeItem(LEGACY_EFFORT_STORAGE_KEY);
    const parsed = JSON.parse(raw);
    return extractLegacyEffortPatch(parsed);
  } catch {
    return null;
  }
}
function readDshLocaleTag(localeService) {
  try {
    const active = localeService?.getSnapshot?.()?.active;
    if (typeof active === "string" && active.length > 0) return active;
  } catch {
  }
  try {
    if (typeof document !== "undefined" && document.documentElement?.lang) {
      return document.documentElement.lang;
    }
  } catch {
  }
  try {
    if (typeof navigator !== "undefined" && navigator.language) {
      return navigator.language;
    }
  } catch {
  }
  return "en";
}
function safeGetService(ctx, key) {
  if (!ctx) return void 0;
  try {
    if (typeof ctx.get === "function") {
      const val = ctx.get(key);
      if (val !== void 0) return val;
    }
  } catch {
  }
  try {
    return ctx[key];
  } catch {
    return void 0;
  }
}
function createClientStore(ctx, options = {}) {
  const fetchFn = options.fetchImpl ?? (typeof globalThis.fetch === "function" ? globalThis.fetch.bind(globalThis) : void 0);
  let localeService = safeGetService(ctx, "locale");
  let pendingLegacyPatch = consumeLegacyEffortPatch();
  const baseInitialSettings = readBootSettings() ?? readCachedSettings() ?? { ...DEFAULT_SETTINGS };
  const initialSettings = pendingLegacyPatch ? mergeSettingsPatch(baseInitialSettings, pendingLegacyPatch) : baseInitialSettings;
  if (pendingLegacyPatch) {
    writeCachedSettings(initialSettings);
  }
  let dshLocaleTag = readDshLocaleTag(localeService);
  let state = Object.freeze({
    version: readBootVersion(),
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    settings: initialSettings,
    resolvedLanguage: resolveLanguage(dshLocaleTag),
    syncing: false,
    error: null,
    beamPreview: false,
    sidebarBeamPreview: false,
    checkingUpdate: false,
    updateCheck: null
  });
  const listeners = /* @__PURE__ */ new Set();
  const abortController = new AbortController();
  let disposed = false;
  let localMutationSeq = 0;
  let writeChain = Promise.resolve();
  let translator = createTranslator(state.resolvedLanguage);
  const emit = () => {
    for (const listener of [...listeners]) {
      try {
        listener();
      } catch {
      }
    }
  };
  const setState = (updater) => {
    if (disposed) return;
    const next = updater(state);
    if (next === state) return;
    if (next.resolvedLanguage !== state.resolvedLanguage) {
      translator = createTranslator(next.resolvedLanguage);
    }
    state = Object.freeze(next);
    emit();
  };
  const refreshLocale = () => {
    const nextTag = readDshLocaleTag(localeService);
    if (nextTag === dshLocaleTag) return;
    dshLocaleTag = nextTag;
    const nextResolved = resolveLanguage(dshLocaleTag);
    if (nextResolved !== state.resolvedLanguage) {
      setState((prev) => ({
        ...prev,
        resolvedLanguage: nextResolved
      }));
    }
  };
  const cleanupCallbacks = [];
  if (localeService?.subscribe) {
    try {
      cleanupCallbacks.push(localeService.subscribe(refreshLocale));
    } catch {
    }
  } else if (ctx?.inject) {
    try {
      const offLocaleInject = ctx.inject(["locale"], (sub) => {
        localeService = safeGetService(sub, "locale");
        refreshLocale();
        return localeService?.subscribe?.(refreshLocale);
      });
      if (typeof offLocaleInject === "function") {
        cleanupCallbacks.push(offLocaleInject);
      }
    } catch {
    }
  }
  if (typeof MutationObserver !== "undefined" && typeof document !== "undefined" && document.documentElement) {
    const langObserver = new MutationObserver((records) => {
      for (const rec of records) {
        if (rec.attributeName === "lang") {
          refreshLocale();
          break;
        }
      }
    });
    langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    cleanupCallbacks.push(() => langObserver.disconnect());
  }
  const onStorage = (event) => {
    if (disposed) return;
    const storageEvent = event;
    if (storageEvent.key !== SETTINGS_STORAGE_KEY || typeof storageEvent.newValue !== "string") return;
    const incoming = parseSettingsJson(storageEvent.newValue);
    if (!incoming) return;
    localMutationSeq += 1;
    setState((prev) => ({
      ...prev,
      settings: incoming,
      resolvedLanguage: resolveLanguage(dshLocaleTag),
      error: null,
      ...incoming.enabled ? {} : { beamPreview: false, sidebarBeamPreview: false },
      ...incoming.composerWorkingBeam ? {} : { beamPreview: false },
      ...incoming.sidebarRunningBeam ? {} : { sidebarBeamPreview: false }
    }));
  };
  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("storage", onStorage);
    cleanupCallbacks.push(() => window.removeEventListener("storage", onStorage));
  }
  const enqueueSync = (task) => {
    const run = writeChain.then(task);
    writeChain = run.then(
      () => void 0,
      () => void 0
    );
    return run;
  };
  const syncFromHost = async () => {
    if (!fetchFn || disposed || abortController.signal.aborted) return;
    const seqBefore = localMutationSeq;
    try {
      const response = await fetchFn("/__pui/settings", {
        method: "GET",
        credentials: "same-origin",
        signal: abortController.signal
      });
      if (!response.ok) return;
      const payload = await response.json();
      if (!payload?.ok || !payload.settings || disposed || localMutationSeq !== seqBefore) return;
      const legacyPatch = pendingLegacyPatch;
      pendingLegacyPatch = null;
      const normalized = normalizeSettings(payload.settings);
      const reconciled = legacyPatch ? mergeSettingsPatch(normalized, legacyPatch) : normalized;
      writeCachedSettings(reconciled);
      setState((prev) => ({
        ...prev,
        settings: reconciled,
        resolvedLanguage: resolveLanguage(dshLocaleTag),
        error: null
      }));
      if (legacyPatch) {
        void update(legacyPatch);
      }
    } catch {
    }
  };
  const update = (patch) => {
    localMutationSeq += 1;
    const optimistic = mergeSettingsPatch(state.settings, patch);
    writeCachedSettings(optimistic);
    setState((prev) => ({
      ...prev,
      settings: optimistic,
      resolvedLanguage: resolveLanguage(dshLocaleTag),
      error: null,
      ...optimistic.enabled ? {} : { beamPreview: false, sidebarBeamPreview: false },
      ...optimistic.composerWorkingBeam ? {} : { beamPreview: false },
      ...optimistic.sidebarRunningBeam ? {} : { sidebarBeamPreview: false }
    }));
    if (!fetchFn) return Promise.resolve();
    return enqueueSync(async () => {
      if (disposed || abortController.signal.aborted) return;
      setState((prev) => ({ ...prev, syncing: true }));
      try {
        const response = await fetchFn("/__pui/settings", {
          method: "PATCH",
          credentials: "same-origin",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ patch }),
          signal: abortController.signal
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const payload = await response.json();
        if (payload?.ok && payload.settings && !disposed) {
          const synced = normalizeSettings(payload.settings);
          writeCachedSettings(synced);
          setState((prev) => ({
            ...prev,
            settings: synced,
            resolvedLanguage: resolveLanguage(dshLocaleTag),
            syncing: false,
            error: null
          }));
          return;
        }
        throw new Error("Invalid host response");
      } catch (err) {
        if (disposed || err instanceof Error && err.name === "AbortError") return;
        setState((prev) => ({
          ...prev,
          syncing: false,
          error: translator("common.syncError")
        }));
      }
    });
  };
  const resetGroup = (group) => {
    localMutationSeq += 1;
    const optimistic = resetSettingsGroup(state.settings, group);
    writeCachedSettings(optimistic);
    setState((prev) => ({
      ...prev,
      settings: optimistic,
      resolvedLanguage: resolveLanguage(dshLocaleTag),
      error: null,
      ...group === "effects" || group === "all" ? { beamPreview: false, sidebarBeamPreview: false } : {}
    }));
    if (!fetchFn) return Promise.resolve();
    return enqueueSync(async () => {
      if (disposed || abortController.signal.aborted) return;
      setState((prev) => ({ ...prev, syncing: true }));
      try {
        const response = await fetchFn("/__pui/settings/reset", {
          method: "POST",
          credentials: "same-origin",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ group }),
          signal: abortController.signal
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const payload = await response.json();
        if (payload?.ok && payload.settings && !disposed) {
          const synced = normalizeSettings(payload.settings);
          writeCachedSettings(synced);
          setState((prev) => ({
            ...prev,
            settings: synced,
            resolvedLanguage: resolveLanguage(dshLocaleTag),
            syncing: false,
            error: null
          }));
          return;
        }
        throw new Error("Invalid host response");
      } catch (err) {
        if (disposed || err instanceof Error && err.name === "AbortError") return;
        setState((prev) => ({
          ...prev,
          syncing: false,
          error: translator("common.syncError")
        }));
      }
    });
  };
  if (!options.skipInitialFetch) {
    void syncFromHost();
  }
  return {
    getSnapshot() {
      return state;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    t(key, params) {
      return translator(key, params);
    },
    update,
    resetGroup,
    setBeamPreview(active) {
      const next = Boolean(active);
      if (state.beamPreview === next) return;
      setState((prev) => ({ ...prev, beamPreview: next }));
    },
    setSidebarBeamPreview(active) {
      const next = Boolean(active);
      if (state.sidebarBeamPreview === next) return;
      setState((prev) => ({ ...prev, sidebarBeamPreview: next }));
    },
    clearPreviews() {
      if (!state.beamPreview && !state.sidebarBeamPreview) return;
      setState((prev) => ({ ...prev, beamPreview: false, sidebarBeamPreview: false }));
    },
    dismissError() {
      if (state.error === null) return;
      setState((prev) => ({ ...prev, error: null }));
    },
    retrySync() {
      return update(state.settings);
    },
    syncFromHost,
    async checkForUpdates() {
      if (disposed || state.checkingUpdate) return;
      if (!fetchFn) {
        setState((prev) => ({
          ...prev,
          checkingUpdate: false,
          updateCheck: {
            ok: false,
            currentVersion: state.version,
            updateAvailable: false,
            releaseUrl: GITHUB_RELEASES_URL,
            code: "UPDATE_CHECK_FAILED",
            error: "Fetch API unavailable",
            checkedAt: (/* @__PURE__ */ new Date()).toISOString()
          }
        }));
        return;
      }
      setState((prev) => ({ ...prev, checkingUpdate: true }));
      try {
        const response = await fetchFn("/__pui/version/check", {
          method: "GET",
          credentials: "same-origin",
          signal: abortController.signal
        });
        const payload = await response.json();
        if (disposed || !payload || typeof payload !== "object") return;
        const normalizedResult = {
          ok: Boolean(payload.ok),
          currentVersion: typeof payload.currentVersion === "string" ? payload.currentVersion : state.version,
          ...typeof payload.latestVersion === "string" ? { latestVersion: payload.latestVersion } : {},
          updateAvailable: Boolean(payload.updateAvailable),
          releaseUrl: sanitizeHttpsUrl(payload.releaseUrl, GITHUB_RELEASES_URL),
          ...typeof payload.tarballUrl === "string" ? { tarballUrl: sanitizeHttpsUrl(payload.tarballUrl, GITHUB_RELEASES_URL) } : {},
          ...typeof payload.cliUpgradeCommand === "string" ? { cliUpgradeCommand: payload.cliUpgradeCommand } : {},
          ...typeof payload.publishedAt === "string" || payload.publishedAt === null ? { publishedAt: payload.publishedAt } : {},
          code: payload.code ?? (payload.ok ? "UP_TO_DATE" : "UPDATE_CHECK_FAILED"),
          ...typeof payload.error === "string" ? { error: payload.error } : {},
          checkedAt: typeof payload.checkedAt === "string" ? payload.checkedAt : (/* @__PURE__ */ new Date()).toISOString()
        };
        setState((prev) => ({
          ...prev,
          checkingUpdate: false,
          updateCheck: normalizedResult
        }));
      } catch (err) {
        if (disposed || err instanceof Error && err.name === "AbortError") return;
        setState((prev) => ({
          ...prev,
          checkingUpdate: false,
          updateCheck: {
            ok: false,
            currentVersion: state.version,
            updateAvailable: false,
            releaseUrl: GITHUB_RELEASES_URL,
            code: "UPDATE_CHECK_FAILED",
            error: err instanceof Error ? err.message : String(err),
            checkedAt: (/* @__PURE__ */ new Date()).toISOString()
          }
        }));
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      abortController.abort();
      listeners.clear();
      for (const cleanup of cleanupCallbacks) {
        try {
          cleanup();
        } catch {
        }
      }
    }
  };
}

// src/client/ui/sidebar-beam-preview-css.ts
function toPreviewCss(runtimeCss) {
  const start = runtimeCss.indexOf("/* --- Sidebar Running Beam");
  const end = runtimeCss.indexOf("/* Hide only native running ongoing spinner");
  if (start < 0 || end < 0) return "";
  let css = runtimeCss.slice(start, end);
  css = css.replaceAll(
    "html[data-dsh-pui-sb-style='pulse-inner'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true']",
    "body[data-ds-dark-theme] .dsh-pui-beam-sample[data-style='pulse-inner']"
  ).replaceAll(
    "html[data-dsh-pui-sb-style='pulse-outside'] body[data-ds-dark-theme] [data-dsh-pui-sb-running='true']",
    "body[data-ds-dark-theme] .dsh-pui-beam-sample[data-style='pulse-outside']"
  ).replaceAll("html[data-dsh-pui-sb-style='pulse-inner']", ".dsh-pui-beam-sample[data-style='pulse-inner']").replaceAll("html[data-dsh-pui-sb-style='pulse-outside']", ".dsh-pui-beam-sample[data-style='pulse-outside']").replaceAll("[data-dsh-pui-sb-palette='accent']", "[data-palette='accent']").replaceAll("[data-dsh-pui-sb-state='waiting']", "[data-state='waiting']").replaceAll(" [data-dsh-pui-sb-running='true']", "").replaceAll("[data-dsh-pui-sb-running='true']", ".dsh-pui-beam-sample").replace(/(?<!-)dsh-pui-sb-/g, "dsh-pui-stage-");
  return css;
}
var PREVIEW_SHELL_CSS = (
  /* css */
  `
.dsh-pui-beam-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px 18px;
  border-radius: var(--dsw-radius-lg);
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-module-platform);
}

.dsh-pui-beam-sample {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  max-width: 340px;
  padding: 8px 12px;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  border: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 13px;
  line-height: 18px;
  color: var(--dsw-alias-label-primary);
  overflow: hidden;
  box-sizing: border-box;
}

.dsh-pui-beam-sample[data-style='pulse-inner'],
.dsh-pui-beam-sample[data-style='pulse-outside'] {
  border-color: var(--dsw-alias-border-l1);
}
`
);
var SIDEBAR_BEAM_PREVIEW_CSS = `${PREVIEW_SHELL_CSS}
${toPreviewCss(RUNTIME_CSS)}`;

// src/client/ui/primitives-css.ts
var SETTINGS_STYLE_NAME = "settings";
var SETTINGS_CSS = (
  /* css */
  `
.dsh-pui-settings {
  display: flex;
  flex-direction: column;
  gap: 28px;
  width: 100%;
  min-width: 0;
  padding: 8px 0;
  color: var(--dsw-alias-label-primary);
  box-sizing: border-box;
}

.dsh-pui-page-title {
  margin: 0 0 -4px;
  font-size: 18px;
  line-height: 28px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}

.dsh-pui-alert {
  padding: 10px 14px;
  border-radius: var(--dsw-radius-md);
  border: 0.5px solid var(--dsw-alias-state-error-primary);
  background: var(--dsw-alias-state-error-secondary);
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
}

.dsh-pui-alert-with-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.dsh-pui-alert-text {
  min-width: 0;
}

.dsh-pui-alert-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.dsh-pui-version-published {
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

.dsh-pui-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.dsh-pui-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 22px;
}

.dsh-pui-group-title {
  margin: 0;
  font-size: 13px;
  line-height: 22px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}

.dsh-pui-card {
  min-width: 0;
  padding: 0 16px;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke);
  border-radius: var(--dsw-radius-xl);
  background: var(--dsw-alias-settings-card-fill);
}

.dsh-pui-row-block {
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
}

.dsh-pui-row-block:last-child {
  border-bottom: none;
}

.dsh-pui-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 16px 0;
}

.dsh-pui-row-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-right: 48px;
}

@media (max-width: 767px) {
  html:not([data-windows-titlebar]):not([data-platform='darwin']) .dsh-pui-row-text {
    padding-right: 16px;
  }
}

.dsh-pui-row-title {
  font-size: 14px;
  line-height: 22px;
  font-weight: 400;
  color: var(--dsw-alias-label-primary);
}

.dsh-pui-row-desc {
  font-size: 12px;
  line-height: 18px;
  font-weight: 400;
  color: var(--dsw-alias-label-tertiary);
}

.dsh-pui-row-control {
  flex: none;
  display: inline-flex;
  align-items: center;
}

/* Sub-drawer embedded inside the same row block */
.dsh-pui-subdrawer {
  padding: 12px 0 16px 12px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dsh-pui-subrow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px 16px;
  flex-wrap: wrap;
}

.dsh-pui-subrow-divided {
  padding-top: 12px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}

.dsh-pui-submeta {
  flex: 1 1 220px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dsh-pui-subtitle {
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  color: var(--dsw-alias-label-primary);
}

.dsh-pui-subdesc {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}

/* Switch matching DSH Switch.module.css */
.dsh-pui-switch {
  box-sizing: border-box;
  position: relative;
  flex: 0 0 auto;
  width: 36px;
  height: 20px;
  padding: 2px;
  border: 0;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-border-l3);
  cursor: pointer;
  transition: background-color 120ms ease;
}

.dsh-pui-switch[aria-checked='true'] {
  background: var(--dsw-alias-brand-primary);
}

.dsh-pui-switch:disabled {
  cursor: default;
  opacity: 0.5;
}

.dsh-pui-switch:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

.dsh-pui-switch-thumb {
  display: block;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--dsw-alias-label-primary-foreground);
  transition: transform 120ms ease;
}

.dsh-pui-switch[aria-checked='false'] .dsh-pui-switch-thumb {
  background: var(--dsw-alias-switch-thumb);
}

.dsh-pui-switch[aria-checked='true'] .dsh-pui-switch-thumb {
  transform: translateX(16px);
}

/* Button matching DSH Button.module.css */
.dsh-pui-btn {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: none;
  border-radius: var(--dsw-radius-md);
  cursor: pointer;
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
  background: transparent;
  padding: 0 14px;
  height: 36px;
  white-space: nowrap;
  transition: background-color 120ms ease;
}

.dsh-pui-btn.dsh-pui-btn-sm {
  height: 28px;
  font-size: 12px;
  line-height: 18px;
  padding: 0 10px;
  border-radius: var(--dsw-radius-sm);
}

.dsh-pui-btn-primary {
  background: var(--dsw-alias-button-primary-fill);
  color: var(--dsw-alias-label-primary-foreground);
}

.dsh-pui-btn-ghost {
  color: var(--dsw-alias-label-secondary);
}

.dsh-pui-btn-outline {
  border: 0.5px solid transparent;
  background: transparent;
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsw-alias-border-l3);
}

.dsh-pui-btn:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

.dsh-pui-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

@media (hover: hover) {
  .dsh-pui-btn-primary:hover:not(:disabled) {
    background: var(--dsw-alias-button-primary-hover);
  }
  .dsh-pui-btn-ghost:hover:not(:disabled),
  .dsh-pui-btn-outline:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dsh-pui-btn-ghost:active:not(:disabled),
.dsh-pui-btn-outline:active:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-active);
}

/* Select pill trigger matching DesktopChannelRow.module.css */
.dsh-pui-select {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-module-platform);
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 120ms ease;
}

@media (hover: hover) {
  .dsh-pui-select:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}

.dsh-pui-select:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

.dsh-pui-select-chevron {
  flex: none;
  color: var(--dsw-alias-label-secondary);
}

/* Floating select menu matching DSH Menu.module.css + MenuSurface.module.css */
.dsh-pui-menu-surface {
  position: fixed;
  z-index: 1200;
  box-sizing: border-box;
  min-width: 148px;
  max-width: min(320px, calc(100vw - 24px));
  max-height: calc(100vh - 24px);
  overflow-y: auto;
  padding: 4px;
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-layer-1));
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);
  box-shadow: var(--dsw-elevation-prominent, var(--dsw-elevation-panel));
  display: flex;
  flex-direction: column;
}

.dsh-pui-menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: 34px;
  padding: 6px 10px;
  border: none;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
  text-align: left;
}

@media (hover: hover) {
  .dsh-pui-menu-item:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}

.dsh-pui-menu-item:focus-visible {
  background: var(--dsw-alias-interactive-bg-hover);
  outline: none;
}

.dsh-pui-menu-check {
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--dsw-alias-label-primary);
}

/* Segmented control matching SegmentedControl.module.css */
.dsh-pui-segmented {
  position: relative;
  display: inline-grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  gap: 2px;
  padding: 4px;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsh-pui-segmented-indicator {
  position: absolute;
  top: 4px;
  left: 4px;
  width: calc((100% - 8px - 2px * (var(--dsh-segment-count) - 1)) / var(--dsh-segment-count));
  height: calc(100% - 8px);
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: var(--dsw-elevation-soft);
  transform: translateX(calc(var(--dsh-segment-index) * (100% + 2px)));
  transition: transform 160ms ease;
  pointer-events: none;
}

.dsh-pui-segmented-tab {
  box-sizing: border-box;
  position: relative;
  z-index: 1;
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: color 120ms ease;
}

.dsh-pui-segmented-tab[aria-selected='true'] {
  color: var(--dsw-alias-label-primary);
}

@media (hover: hover) {
  .dsh-pui-segmented-tab:hover {
    color: var(--dsw-alias-label-primary);
  }
}

.dsh-pui-segmented-tab:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

/* Palette selector pills */
.dsh-pui-pills {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  flex-wrap: wrap;
}

.dsh-pui-pill {
  position: relative;
  height: 28px;
  padding: 0 10px;
  border-radius: 9999px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  white-space: nowrap;
  box-sizing: border-box;
  transition: border-color 120ms ease, background-color 120ms ease, color 120ms ease, box-shadow 120ms ease;
}

@media (hover: hover) {
  .dsh-pui-pill:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-primary);
  }
}

.dsh-pui-pill[aria-pressed='true'] {
  border-color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-interactive-bg-hover-accent, var(--dsw-alias-interactive-bg-hover));
  color: var(--dsw-alias-label-primary);
  box-shadow: inset 0 0 0 0.5px var(--dsw-alias-brand-primary);
}

.dsh-pui-pill:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

.dsh-pui-dot {
  width: 12px;
  height: 12px;
  border-radius: 9999px;
  flex: none;
  box-shadow: inset 0 0 0 0.5px var(--dsw-alias-border-l3);
}

/* Range slider */
.dsh-pui-slider-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.dsh-pui-slider-label {
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
  white-space: nowrap;
  min-width: 96px;
}

.dsh-pui-range {
  flex: 1;
  min-width: 120px;
  height: 5px;
  appearance: none;
  -webkit-appearance: none;
  border-radius: 9999px;
  outline: none;
  cursor: pointer;
  background: var(--dsw-alias-border-l3);
}

.dsh-pui-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 15px;
  height: 15px;
  border-radius: 9999px;
  background: var(--dsw-alias-bg-layer-1);
  border: 2px solid var(--dsw-alias-brand-primary);
  box-shadow: var(--dsw-elevation-soft);
  cursor: pointer;
  transition: transform 120ms ease;
}

.dsh-pui-range::-webkit-slider-thumb:hover {
  transform: scale(1.12);
}

.dsh-pui-range:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 3px;
}

.dsh-pui-slider-val {
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
  flex: none;
  min-width: 48px;
  text-align: right;
}

${SIDEBAR_BEAM_PREVIEW_CSS}

.dsh-pui-stage-pair {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dsh-pui-stage-sample-label {
  position: relative;
  z-index: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsh-pui-stage-sample-tag {
  position: relative;
  z-index: 1;
  flex: none;
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 7px;
  border-radius: 9999px;
  font-size: 11px;
  line-height: 1;
  font-weight: 500;
  background: var(--dsw-alias-interactive-bg-hover-accent, var(--dsw-alias-interactive-bg-hover));
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
}

.dsh-pui-beam-sample[data-state='waiting'] .dsh-pui-stage-sample-tag {
  color: #92400e;
  background: rgba(245, 158, 11, 0.16);
}

body[data-ds-dark-theme] .dsh-pui-beam-sample[data-state='waiting'] .dsh-pui-stage-sample-tag {
  color: #fcd34d;
  background: rgba(245, 158, 11, 0.2);
}

/* Inline working-composer stage preview (pure CSS conic-gradient) */
@property --dsh-pui-cwp-angle {
  syntax: '<angle>';
  inherits: false;
  initial-value: 0deg;
}

@keyframes dsh-pui-cwp-spin {
  to {
    --dsh-pui-cwp-angle: 360deg;
  }
}

.dsh-pui-composer-stage {
  display: flex;
  justify-content: center;
  padding: 6px 16px 10px;
}

.dsh-pui-composer-stage-inner {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 7px;
  width: 100%;
  max-width: 360px;
  height: 62px;
  padding: 15px 44px 12px 14px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 16px;
  background: var(--dsw-alias-bg-layer-1);
  overflow: hidden;
  box-sizing: border-box;
}

.dsh-pui-composer-stage-line {
  display: block;
  width: 62%;
  height: 6px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 22%, transparent);
}

.dsh-pui-composer-stage-line-short {
  width: 38%;
}

.dsh-pui-composer-stage-send {
  position: absolute;
  right: 11px;
  bottom: 10px;
  width: 18px;
  height: 18px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 7px;
  background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 16%, transparent);
}

.dsh-pui-composer-stage-beam {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: calc(1.5px * var(--dsh-pui-cwp-thickness, 1));
  pointer-events: none;
  background: conic-gradient(
    from var(--dsh-pui-cwp-angle),
    transparent 0deg,
    var(--dsh-pui-stop-0) 30deg,
    var(--dsh-pui-stop-1) 58deg,
    var(--dsh-pui-stop-2) 86deg,
    var(--dsh-pui-stop-3) 114deg,
    var(--dsh-pui-stop-4) 142deg,
    var(--dsh-pui-stop-5) 170deg,
    transparent 215deg 360deg
  );
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
  animation: dsh-pui-cwp-spin calc(3.2s / var(--dsh-pui-cwp-speed, 1)) linear infinite;
}

.dsh-pui-version-status {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 0 14px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}

.dsh-pui-version-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.dsh-pui-version-code {
  display: block;
  padding: 8px 10px;
  border-radius: var(--dsw-radius-sm);
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-module-platform);
  color: var(--dsw-alias-label-primary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  line-height: 16px;
  overflow-x: auto;
  white-space: nowrap;
}

.dsh-pui-version-link {
  color: var(--dsw-alias-brand-primary);
  text-decoration: none;
  font-weight: 500;
}

@media (hover: hover) {
  .dsh-pui-version-link:hover {
    text-decoration: underline;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dsh-pui-segmented-indicator,
  .dsh-pui-segmented-tab,
  .dsh-pui-switch-thumb,
  .dsh-pui-stage-slide,
  .dsh-pui-stage-p1,
  .dsh-pui-stage-p2,
  .dsh-pui-stage-p3,
  .dsh-pui-composer-stage-beam {
    animation: none !important;
    transition: none !important;
  }
}
`
);

// src/client/index.ts
var inject2 = ["slots"];
var SECTION_ID = "dsh-power-ui";
function mountScopedStyle(styleName, cssText) {
  if (typeof document === "undefined" || !document.head) {
    return () => {
    };
  }
  const selector = `style[data-dsh-pui-style="${styleName}"]`;
  const existing = document.head.querySelector(selector);
  const styleEl = existing ?? document.createElement("style");
  styleEl.setAttribute("data-dsh-pui-style", styleName);
  styleEl.textContent = cssText;
  if (!existing) {
    document.head.appendChild(styleEl);
  }
  return () => {
    try {
      styleEl.remove();
    } catch {
    }
  };
}
function apply2(ctx) {
  const disposables = [];
  try {
    let BoundSettingsSection2 = function(props) {
      return import_react10.default.createElement(SettingsSection, { ...props, store });
    }, BoundSettingsIcon2 = function(props) {
      return import_react10.default.createElement(SettingsIcon, props);
    }, BoundComposerOverlay2 = function(props) {
      return import_react10.default.createElement(ComposerOverlaySlot, props);
    }, BoundComposerDockProbe2 = function(props) {
      return import_react10.default.createElement(ComposerDockProbe, props);
    }, BoundOverviewPinButton2 = function(props) {
      return import_react10.default.createElement(OverviewPinButton, props);
    };
    var BoundSettingsSection = BoundSettingsSection2, BoundSettingsIcon = BoundSettingsIcon2, BoundComposerOverlay = BoundComposerOverlay2, BoundComposerDockProbe = BoundComposerDockProbe2, BoundOverviewPinButton = BoundOverviewPinButton2;
    const store = createClientStore(ctx);
    disposables.push(() => store.dispose());
    bindEffortSliderStore(store);
    disposables.push(() => bindEffortSliderStore(null));
    let effortReadyCtx = null;
    let disposeEffortSlider = null;
    const cleanupEffort = () => {
      if (disposeEffortSlider) {
        try {
          disposeEffortSlider();
        } catch {
        }
        disposeEffortSlider = null;
      }
    };
    const syncEffortSlider = () => {
      const { settings } = store.getSnapshot();
      if (settings.enabled) {
        try {
          effortSliderInternals.installStyles();
        } catch {
        }
      }
      if (settings.enabled && effortReadyCtx) {
        if (!disposeEffortSlider) {
          try {
            disposeEffortSlider = applyEffortSlider(effortReadyCtx, store);
          } catch (err) {
            try {
              console.warn("[dsh-power-ui] effort slider apply error (fail-open):", err);
            } catch {
            }
          }
        }
      } else {
        cleanupEffort();
        if (!settings.enabled) {
          try {
            effortSliderInternals.uninstallStyles();
          } catch {
          }
        }
      }
    };
    if (typeof ctx.inject === "function") {
      try {
        const offEffortInject = ctx.inject([...effortSliderInject], (subCtx) => {
          effortReadyCtx = subCtx;
          syncEffortSlider();
          return () => {
            effortReadyCtx = null;
            cleanupEffort();
          };
        });
        if (typeof offEffortInject === "function") {
          disposables.push(offEffortInject);
        }
      } catch (err) {
        try {
          console.warn("[dsh-power-ui] effort slider inject error (fail-open):", err);
        } catch {
        }
      }
    } else if (typeof ctx.modelDirectories?.directoryFor === "function") {
      effortReadyCtx = ctx;
      syncEffortSlider();
    }
    disposables.push(store.subscribe(syncEffortSlider));
    syncEffortSlider();
    disposables.push(() => {
      effortReadyCtx = null;
      cleanupEffort();
      try {
        effortSliderInternals.uninstallStyles();
      } catch {
      }
    });
    const bridge = createDshBridge(ctx);
    disposables.push(() => bridge.dispose());
    const motion = createMotionController();
    disposables.push(() => motion.dispose());
    const syncMotion = () => {
      const { settings } = store.getSnapshot();
      motion.sync(settings.enabled, settings.animationFps);
    };
    const offMotionSync = store.subscribe(syncMotion);
    disposables.push(offMotionSync);
    syncMotion();
    const removeStyle = mountScopedStyle(SETTINGS_STYLE_NAME, SETTINGS_CSS);
    disposables.push(removeStyle);
    const globalStyles = createGlobalStylesEnhancer({ store });
    disposables.push(() => globalStyles.dispose());
    const runningGroup = createRunningGroupEnhancer({ store, bridge });
    disposables.push(() => runningGroup.dispose());
    const sidebarBeam = createSidebarBeamEnhancer({ store, bridge });
    disposables.push(() => sidebarBeam.dispose());
    const titleContext = createTitleContextEnhancer({ store, bridge });
    disposables.push(() => titleContext.dispose());
    const projectLimit = createProjectLimitEnhancer({ store, bridge });
    disposables.push(() => projectLimit.dispose());
    const taskbarBadge = createTaskbarBadgeEnhancer({ store, bridge });
    disposables.push(() => taskbarBadge.dispose());
    const layoutOverrides = createLayoutOverridesEnhancer({ store, bridge });
    disposables.push(() => layoutOverrides.dispose());
    const composerGitBar = createComposerGitBarEnhancer({ store, bridge });
    disposables.push(() => composerGitBar.dispose());
    const composerPreviewFallback = createComposerPreviewFallback({ store, motion });
    disposables.push(() => composerPreviewFallback.dispose());
    const ComposerOverlaySlot = createComposerOverlaySlotComponent({
      store,
      bridge,
      motion,
      onSlotPresenceChange: (mounted) => composerPreviewFallback.setSlotMounted(mounted)
    });
    const ComposerDockProbe = createComposerDockProbeComponent({ bridge });
    const OverviewPinButton = createOverviewPinButtonComponent({ store });
    const offSection = ctx.slots.inject(
      "settings.section",
      () => ctx.slots.register(
        {
          name: "settings.section",
          id: SECTION_ID,
          order: 80,
          label: () => store.t("nav.label")
        },
        BoundSettingsSection2
      )
    );
    if (typeof offSection === "function") {
      disposables.push(offSection);
    }
    const offIcon = ctx.slots.inject(
      "settings.section.icon",
      () => ctx.slots.register(
        {
          name: "settings.section.icon",
          id: SECTION_ID
        },
        BoundSettingsIcon2
      )
    );
    if (typeof offIcon === "function") {
      disposables.push(offIcon);
    }
    const offOverlay = ctx.slots.inject(
      "conversation.input.overlay",
      () => ctx.slots.register(
        {
          name: "conversation.input.overlay",
          id: `${SECTION_ID}-composer-beam`,
          order: 10
        },
        BoundComposerOverlay2
      )
    );
    if (typeof offOverlay === "function") {
      disposables.push(offOverlay);
    }
    const offDock = ctx.slots.inject(
      "conversation.composer.dock",
      () => ctx.slots.register(
        {
          name: "conversation.composer.dock",
          id: `${SECTION_ID}-composer-probe`,
          order: 90
        },
        BoundComposerDockProbe2
      )
    );
    if (typeof offDock === "function") {
      disposables.push(offDock);
    }
    const offOverviewPin = ctx.slots.inject(
      "conversation.session.header.utilities",
      () => ctx.slots.register(
        {
          name: "conversation.session.header.utilities",
          id: `${SECTION_ID}-overview-pin`,
          order: 50
        },
        BoundOverviewPinButton2
      )
    );
    if (typeof offOverviewPin === "function") {
      disposables.push(offOverviewPin);
    }
  } catch (err) {
    try {
      console.warn("[dsh-power-ui] client apply error (fail-open):", err);
    } catch {
    }
  }
  return () => {
    for (let i = disposables.length - 1; i >= 0; i--) {
      try {
        disposables[i]?.();
      } catch {
      }
    }
  };
}

    return module.exports;
  }
});
