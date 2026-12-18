# DSH 内存爆炸 / dsh-power-ui 内存泄漏核查报告

- 核查日期：2026-12-18
- 工作区：`D:\workspace\dsh-power-ui`，HEAD `abcbff2`（源码工作快照 `e8cd867`）
- 范围：全部 33 个 `src/` 源文件 + 构建/规范文档 + DSH 0.3.0-rc.4 运行时代码 + 本机 DSH 进程采样/日志
- 只读审计，未改源代码；本报告为唯一新增文件。

## 结论（先看这里）

**没有找到经典的“对象被永久持有、逐轮无界增长”的 JS 堆泄漏；但找到了一条高置信度的内存爆炸放大链，指向 `dsh-power-ui` 的 `ComposerDockProbe` 全量快照订阅 + `buildSnapshot()` 的 O(N²) 重算。**

这不是引用泄漏，而是**每一次 DSH 会话投影变化 → 全量 `SessionListState`（含所有会话的 `projectionsBySession`）变更 → 全量 bridge 快照重建 → 大量临时对象 + 全量数组遍历**的分配风暴。它可以把一个本来只有几百 MB 的渲染进程推高到 1 GB+ 并造成主线程卡顿；在会话多、投影大时继续放大。运行时采样看到的是明显的**尖峰+GC 回落**（382→878→…→1083→551 MB），不是单调泄漏，这也符合分配放大型问题而不是引用型泄漏。

> 证据边界：未拿到 V8 heap snapshot，也未复现到 10 GB。本结论是静态源码链 + 同进程内存/CPU 时序的高置信推断；10 GB 的最终触发量仍需 heap snapshot 确认。

## 一、主嫌疑链（高置信）

### 1. 插件侧：恒等选择器订阅整个 `SessionListState`

`src/client/components/ComposerGitBar.tsx:699-725`（新增的 `createComposerDockProbeComponent`）：

```ts
const selectSelf = <T,>(snapshot: T): T => snapshot;          // :699
...
const sessionsSnap = props.useSessions?.(selectSelf);          // :708
const workspacesSnap = props.useWorkspaces?.(selectSelf);      // :709
const statusesMap = props.useSessionStatus?.(selectSelf);      // :710

useEffect(() => { if (sessionsSnap) bridge.setSessionsSnapshot(sessionsSnap); }, [sessionsSnap]); // :712-714
useEffect(() => { if (workspacesSnap) bridge.setWorkspacesSnapshot(workspacesSnap); }, [workspacesSnap]); // :716-718
useEffect(() => { if (statusesMap) bridge.setSessionStatuses(statusesMap); }, [statusesMap]); // :720-722
```

它没有用 select 只取所需切片，而是**恒等选择器 = 订阅整个状态**。

- `src/client/index.ts:230-234` 创建 `ComposerDockProbe`，`:284-296` 把它 register 到 `conversation.composer.dock` —— **无条件注册，没有任何 settings 判断**。当前用户设置里 `composerGitBar: false`（该功能自己的 UI 没开）时，这个“探针”仍然常驻。
- `src/client/bridge.ts:407-411`：`setSessionsSnapshot(next)` 只做 `if (next === sessionsState) return; sessionsState = next; publishIfChanged();`。
- `src/client/bridge.ts:289-301`：`publishIfChanged()` **先调用 `buildSnapshot()`** 再比较 signature；即使结果没变化，也已经付了全量构造的成本。
- `src/client/bridge.ts:175-287`：`buildSnapshot()` 每个 publish 都创建全新 `byId` Map / records 数组 / signature 字符串；`:210-275` 对 `allIds` 每个 id 建一条 record。
- `src/client/bridge.ts:89-108` 的 `countSubagentsForSession(id, summary, allSessions)` 在 `:102` 对 `Object.values(allSessions)` 全扫一遍；它在 `:227` 的 per-id 循环里被调用 → **O(N²)**。N = session 总数。
- `src/client/bridge.ts:152` 还把整个 `SessionListState`（不是轻量 DTO）存进 `sessionsState` 闭包，至少常驻一份当前全量 state。

`docs/dsh-plugin-spec.md:166-167` 自己写的硬性规则正好被这条链违反：

> 3. **数据源最小订阅**：— 通过 Slot Props 提供的 Selector Hook (`useSessionStatus`, `useSessions`, `useWorkspaces`, `useSession`) 仅订阅当前需要的最小切片；侧栏或监控组禁止一次性 `bind` 全部历史会话造成内存与后台拉取风暴。

补充：`git log` / `git diff` 确认该 `createComposerDockProbeComponent` 与 `useSessions(selectSelf)` 在快照 `e8cd867^` 就已存在，**不是 e8cd867 新增**——是老问题；该快照只是把 `ComposerBeam` 里的三个 `selectSelf` 订阅改为每会话 slice，并注释“ComposerDockProbe is the one place that mirrors the full sessions/workspaces/status snapshots to the bridge.”（`src/client/components/ComposerBeam.tsx:1058-1061`），把全量订阅集中到了探针。

### 2. DSH 侧：`SessionListState` 自带全会话的 `projectionsBySession`

DSH 0.3.0-rc.4（app.asar 内、解包后读到的源码）：

- `dsh-api-session-controller/src/client/sessions/manager.ts:758-805` `buildListSnapshot()`：
  - 每个 entry 都拿 `projectionStore.values()` 的**全量投影值**；
  - `:800-803` 返回 `projectionsBySession: Object.fromEntries([...this.projectionStores].map(([sessionId, store]) => [sessionId, { values: store.values(), state: 'idle', error: null, ...this.projectionLoads.get(sessionId) }]))`
  - `:116-128` 的 `SessionListState` 注释原文：`Shared projection values and explicit-read state, including unopened Sessions.`；`SessionProjectionSnapshot.values: Readonly<Partial<SessionProjectionViewValues>>` 是完整值（不是 summary-stripped）。
- `dsh-api-session-controller/src/client/sessions/service.ts:656-729` `projectList()` 每次都 `this.list.set({ ids, byId, phase, projectionsBySession })` —— 顶层 state 是新对象，`projectionsBySession` 的引用也会变。
- `manager.ts:318-330`：每个 `ProjectionValueStore.subscribeAny(...)` 都 `this.notifier.markDirty()`；`:627-635` 每个 control frame `store.apply(...)` 后 `this.notifier.markDirty()`。`notifier.ts:31-44` 用 microtask 合并，但对每次真正的投影变化都会 `projectList()`。
- `dsh-client-ui-renderer/src/client/bind.ts:20-25` `bindSnapshotSelector(w)` → `useSyncExternalStoreWithSelector(subscribe, getSnapshot, undefined, sel, eq)`，**eq 默认 Object.is**。所以 `selectSelf` 返回的每次新 state 对象（及其中新的 `projectionsBySession` 引用）都被判定为变化 → React 重新渲染 → 上面三个 `useEffect` → `bridge.set...` → `buildSnapshot()`。
- `dsh-client-ui-session/src/client/index.ts:32`: `export type UseSessions = SnapshotSelectorHook<SessionListState>`。

### 3. 放大系数/为什么是内存爆炸

- 一次 DSH 会话消息/投影更新会新造 `SessionListState` 顶层对象（不是只有受影响的那一条），`selectSelf` 让它等于「全部变化」。
- `buildSnapshot()` 每次：分配 `Object.entries(byId)` 临时数组、逐条 record、全量 `Object.values(allSessions)` 内循环（O(N²)）、`Object.freeze`、signature 字符串。即使签名不变，这些对象都先被分配（`bridge.ts:289-301`）→ 高分配率 → V8 old-space 快速涨 + GC 抖动；GC 未及时回收时表现为尖峰。
- 现有数据：18 个 session 目录、会话文件总 152 MB；最大单会话 `session.v4.jsonl.zstd` 61.3 MB → 解压 236,631,801 字节 / 69,078 行。`projectionsBySession` 持有所有已 attach 会话的解析后全量值，越大/会话越多，每次 `buildListSnapshot()` 新对象的成本越大。若会话数 × 投影值达到 GB 级，10 GB 级爆炸不意外。
- 该链在 `composerGitBar:false` 下仍然运行（见 §1 的无条件注册），所以不存在“没开那个功能就没事”。
- 这是**分配/CPU 放大**，不是 unbounded container：当前没有证据说对象会跨轮被越钉越多。若你要的“泄漏”是严格意义的内存泄漏，答案是没有确认；但“DSH 内存爆炸的机制”高度指向这里。

## 二、运行时证据（同一 PID 31976 process）

| 本地时间 | WorkingSet (MB) | Private (MB) |
|---|---:|---:|
| 16:02 | 382.6 | 260.6 |
| 16:08 | 607.0 | 496.1 |
| 16:14 | 857.8 | 746.2 |
| 16:16 | 878.2 | 767.2 |
| 16:18 | 845.5 | 736.0 |
| 16:31 | 821.7 | 740.3 |
| 16:36 | 579.4 | 499.9 |
| 16:42 | 1083.5 | 1005.1 |
| 16:53 | 551.0 | 474.9 |
| 17:00 | 708.3 | 632.8 |
| 17:01 | 714.8 | 640.9 |

- PID 31976 = DeepSeek Harness renderer（start 15:48:06）；CPU 到 16:53 已累计 1415.91 秒（约 36% 单核）、17:00 1653.50 秒。PID 7916 = gpu-process，长期 230-245 MB 基本不涨 → 不是 GPU 泄漏。
- 曲线是**尖峰+GC 回落、非单调**：382→878→845→821→579→1083→551→708。符合“大对象分配风暴 / GC 压力”而不是简单指针泄漏。
- DSH 日志只有 `Error: Desktop renderer exited: killed`（无堆栈/无 OOM 字样），Windows Application 日志大量旧 WER LiveKernelEvent（与本次无直接因果）；无内存证据。
- 没拿到 heap snapshot：Electron 无 `--remote-debugging-port`、无 `DevToolsActivePort`；DSH UI 未授权浏览器自动化，所以不能直接抓堆对象图。

## 三、已排除（逐文件审计）

- 生命周期：18 处 `subscribeDomObserver` 都有 unsubscribe；`dom-observer-hub.ts:18` 用 `WeakMap<Document, ...>`，`:73-81` 最后一个 listener 解绑时 `observer.disconnect(); hubs.delete(doc)`。没有“每个组件一个永久 observer”的泄漏。
- `useEffect`/`useLayoutEffect`：所有 listener、timer、ResizeObserver、MutationObserver、WebGL context、React root、portal 都成对清理；`ComposerBeam` 的 WebGL `loseContext`/`deleteProgram`/`deleteBuffer` 已做；`motion.ts` animation Map 自清、frameCallbacks 调用前 delete。
- 定时器：`setInterval` 只有 effort-slider 的 fallback（`effort-slider.ts:1690` 一带，subscribeDomObserver 失败时用）、多次 `setTimeout` 都存 handle 并 clear；`requestAnimationFrame` 在 motion 的单一调度器。
- 数组/缓存上限：`traceBuf` 400（`effort-slider.ts:465-470`）、`GIT_CACHE_LIMIT` 128、`MAX_RETAINED`20、`MAX_DISMISSED`64 等有界。
- 没有在 `src/` 找到其他大对象全局持有；`contextPressure`/token 用量投影是标量，不是大对象。

## 四、次要候选（真实的 unbounded 小口子，但量级远不是 10GB）

1. `src/client/running-group-state.ts:358-360` + `:419-421`：`retainedItems` 只在 `if (keepRead)` 才 `pruneOldest(..., MAX_RETAINED)`；当 `keepRead=false` 且 `pointerInGroup=true` 时 `rememberRead(seen.item, keepRead, false)` 的 `capToLimit=false`，**永远不 prune → 可随会话增长无界**。但当前 settings `sidebarRunningGroup:false`，休眠。
2. `src/client/enhancers/layout-overrides.ts:65` `appliedForSession = new Set<string>()` 从不清（只 `clearRootAttrs` 不删 set），`keepOverviewOpen:true` 下长期积累 session id；只是字符串，量小。
3. `src/client/enhancers/project-limit.ts:62,64-76` `suppressedNativeOverflows:Set<HTMLElement>` 保留被挪走的原生 overflow 按钮，DOM 重渲染后 detached 节点可能滞留到 clearAll；当前 `sidebarProjectLimit:0`（功能关）。

建议一并修，但不要把这三条当作 10GB 主因。

## 五、建议修复（按优先级）

- **P0**：`src/client/components/ComposerGitBar.tsx:702-725` 的 `createComposerDockProbeComponent` 不要 `useSessions(selectSelf)` / `useWorkspaces(selectSelf)` / `useSessionStatus(selectSelf)` 传整 state。改为只 select bridge 真正用到的字段（`ids`、每条 summary 的 `id/title/...`、必要的 scalar）；返回新对象时配自定义 equality。理想：把 bridge 输入改成 plain light DTO，不让 `SessionListState` / `projectionsBySession` 进入 bridge 或 React state。
- **P0**：即使保留全量 state，也别让 `useEffect` 对每个新引用 `setSessionsSnapshot`；改为只在 `ids`/关键字段真正变化时才调用。`bridge.buildSnapshot()` 的 `countSubagentsForSession` 每 id 全扫 allSessions（`bridge.ts:89-108` 的 `:102`，在 `:227` 被 per-id 调）改成先一次遍历算 parentId 计数表或 Map。`publishIfChanged` 当前先 build 后比 signature（`:289-301`）→ 先廉价比对输入（如 `sessionsState` 的变更字段）再 build。
- **P1**：修复上面的 retainedItems / appliedForSession / suppressedNativeOverflows unbounded 小口子。
- **验证**：给 bridge 加「N 个 session、1 次 setSessionsSnapshot」的基准/回归：观测 should not allocate O(N²) or at least measures; React profiler 上 DockProbe renders；然后在 DSH 开发模式做 heap snapshot（需要另开 Electron 调试）确认。

## 六、核查方法/证据文件

- 源码：`src/client/**` 全部 33 文件；`scripts/audit-bundle.mjs`、`docs/dsh-plugin-spec.md`、`docs/development-plan.md`（§4.1 零泄漏）。
- DSH 0.3.0-rc.4 解包源码：`...\resources\app.asar\dsh\node_modules\@deepseek-ai\dsh-api-session-controller\src\client\sessions\{manager,service,projection-store,notifier}.ts`、`dsh-client-ui-renderer\src\client\bind.ts`、`dsh-client-ui-session\src\client\index.ts`、`dsh-token-meter\...`。
- 运行时：`Get-Process` 序列（上表）、`Win32_Process` 命令行、`Get-NetTCPConnection`、DSH 日志 `C:\Users\DatagoKindi\AppData\Roaming\@deepseek-ai\dsh-desktop\logs\...`（`Error: Desktop renderer exited: killed`）、Windows Application 事件。
- 设置快照：`C:\Users\DatagoKindi\.dsh\power-ui\settings.json`（composerGitBar:false、sidebarRunningGroup:false、sidebarProjectLimit:0，其余主要功能 true）。

## 七、复核与修复验证（2026-12-18 追加）

### 复核结论

- **核心代码链路属实**：
  - HEAD 中 `createComposerDockProbeComponent` 确实用 `selectSelf` 订阅 `useSessions` / `useWorkspaces` / `useSessionStatus` 全量对象；
  - DSH 0.3.0-rc.4 `manager.ts:800` 确实在 `SessionListState.projectionsBySession` 中放入全部会话的投影值，`service.ts:728` 每次 `projectList()` 生成新的顶层 state；
  - 旧 `bridge.ts` 的 `countSubagentsForSession` 在每个 session 循环内 `Object.values(allSessions)` 全扫（O(N²)），且 `publishIfChanged` 先 `buildSnapshot()` 再比较 signature；
  - 旧 `running-group-state.ts` 仅在 `capToLimit=true` 时 prune；`layout-overrides.ts` 的 `appliedForSession` 无界；`project-limit.ts` 的 `suppressedNativeOverflows` 不清理 detached 节点。
- **“10 GB 内存泄漏”的证据边界仍需保留**：报告本身已注明未取 heap snapshot；复核确认这是**分配/CPU 放大**（O(N²) 重建 + 投影负载驻留）而非已证实的经典引用泄漏；本次未重新采样 DSH 进程内存。
- **实测对比**（Node 26，模拟 N 个 session、每帧仅改变无关投影字段 `hugePayload`，80 帧；`old` 为 `git show HEAD:src/client/bridge.ts`）：

| 路径 | N=80 | N=160 | N=320 |
|---|---:|---:|---:|
| 旧 bridge（setter 原始全量快照） | 48.3 ms | 168.5 ms | 619.3 ms |
| 旧 bridge（直接订阅 `ctx.sessions.list`） | 47.8 ms | 168.7 ms | 579.7 ms |
| 新 bridge（setter / 直接订阅） | 3.9 / 3.3 ms | 4.9 / 8.4 ms | 9.8 / 10.1 ms |

旧实现随 N 呈 ~O(N²) 增长；新实现线性增长，且投影无关帧不触发 bridge 发布/重建。

### 修复状态

- **P0 已完成**：
  - `src/client/bridge-selectors.ts`：只投影 bridge 实际消费的标量字段（丢弃 `projectionsBySession` / `hugePayload` 等），并提供按值 equality、复制数组避免引用原始快照；
  - `ComposerDockProbe` 改用投影 selector + equality，并在组件内复用上次投影 DTO（投影无关帧零分配、零重渲染）；
  - `bridge.ts` 所有输入路径（probe setter 与直接 `ctx.sessions.list` / `workspaces` / `sessionStatus` 订阅）都先按值比较、仅变化时投影后再存储/发布，不再把原始 `SessionListState` 存入 bridge 闭包；删除逐帧 `buildInputKey()` JSON 字符串化；
  - `countSubagentsForSession` 改为一次遍历预建 `parentId -> running subagent count` Map，去除 O(N²)。
- **P1 已完成**：`running-group-state.ts` 的 `rememberRead` 始终按 `MAX_RETAINED=20` prune；`layout-overrides.ts` 的 `appliedForSession` 加 64 条 LRU 上限；`project-limit.ts` 的 `suppressedNativeOverflows` 在 `sync()` 中剔除 detached 节点。
- **回归测试**：`test/memory-hardening.test.mjs` 覆盖 selector 投影/equality、bridge 全路径投影与投影无关帧去重、`byId` 枚举次数不随 N 增长的 O(N²) 防回归断言、`keepRead=false` 指针路径 retained 上限；`npm run check`（typecheck + build + audit + 36 项测试）全部通过。
