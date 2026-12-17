/**
 * Host Cordis entry for `dsh-power-ui`.
 * Note: Never declare optional services (`webServer`, `settings`) in top-level `inject`
 * so CLI and headless profiles never stall in `PENDING`.
 */

import { readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createGitContextService } from './git-context.ts';
import { ROUTE_PREFIX, createRoutesHandler, type HostPeerLike } from './routes.ts';
import { createSettingsStore, resolveStorePath } from './settings-store.ts';
import { createUpdateChecker } from './upgrade.ts';
import { PLUGIN_ID, PLUGIN_VERSION } from '../shared/version.ts';

interface LoggerLike {
  info?(...args: unknown[]): void;
  warn?(...args: unknown[]): void;
}

interface IndexInjectionGlobal {
  kind: 'global';
  name: string;
  value: unknown;
}

interface HostContextLike {
  fiber?: unknown;
  logger?: LoggerLike | ((name: string) => LoggerLike);
  app?: {
    dataDir?: string;
  };
  on?(event: string, listener: (...args: unknown[]) => void): (() => void) | void;
  inject?(services: readonly string[], callback: (sub: HostSubContextLike) => void): (() => void) | void;
}

interface HostSubContextLike {
  effect?(cb: () => (() => void) | void): void;
  webServer?: {
    register(route: {
      kind: 'prefix' | 'exact';
      path: string;
      auth?: 'anonymous' | 'required' | 'deny';
      handler: (req: IncomingMessage, res: ServerResponse, peer?: HostPeerLike) => void | Promise<void>;
    }): () => void;
  };
  settings?: {
    configure?(presentation: { auto?: boolean }, owner?: unknown): () => void;
  };
}

function resolveLogger(candidate: HostContextLike['logger']): LoggerLike {
  try {
    if (typeof candidate === 'function') {
      return candidate(PLUGIN_ID) ?? console;
    }
    if (candidate && typeof candidate === 'object') {
      return candidate;
    }
  } catch {
    // Fall back to console if logger factory throws.
  }
  return console;
}

function auditClientBundle(logger: LoggerLike): void {
  try {
    const clientUrl = new URL('./client.js', import.meta.url);
    const bundle = readFileSync(fileURLToPath(clientUrl), 'utf8');
    const problems: string[] = [];
    if (!bundle.includes('__ModuleLoader__.load')) problems.push('missing __ModuleLoader__.load');
    if (!bundle.includes(`id: "${PLUGIN_ID}"`) && !bundle.includes(`id: '${PLUGIN_ID}'`)) {
      problems.push(`missing bundle id "${PLUGIN_ID}"`);
    }
    if (!bundle.includes('return module.exports')) problems.push('missing module.exports return');
    if (!/exports\.apply\s*=|apply\s*:/.test(bundle)) problems.push('missing exports.apply');
    if (/@deepseek-ai\/dsh-/.test(bundle)) problems.push('forbidden @deepseek-ai/dsh-* runtime import');

    if (problems.length > 0) {
      logger.warn?.(`[${PLUGIN_ID}] dist/client.js audit warning: ${problems.join('; ')}`);
    }
  } catch (err) {
    logger.warn?.(`[${PLUGIN_ID}] unable to audit dist/client.js (fail-open):`, err);
  }
}

export function apply(ctx: HostContextLike, initialConfig?: Record<string, unknown>): void {
  const logger = resolveLogger(ctx?.logger);
  try {
    auditClientBundle(logger);
    const store = createSettingsStore(resolveStorePath(ctx), initialConfig);
    const gitService = createGitContextService();
    const updateChecker = createUpdateChecker({
      getMigrationInfo: () => store.getMigrationInfo(),
    });

    // 1. Inject initial settings snapshot into HTML head before client bundles boot.
    ctx.on?.('webserver/index-inject', (table: unknown) => {
      try {
        if (!Array.isArray(table)) return;
        const row: IndexInjectionGlobal = {
          kind: 'global',
          name: '__DSH_POWER_UI_BOOT__',
          value: {
            version: PLUGIN_VERSION,
            settings: store.get(),
          },
        };
        table.push(row);
      } catch (err) {
        logger.warn?.(`[${PLUGIN_ID}] index-inject failed:`, err);
      }
    });

    // 2. Optionally attach HTTP/IPC routes when webServer is available (skipped silently in CLI profiles).
    ctx.inject?.(['webServer'], (sub) => {
      sub.effect?.(() => {
        if (!sub.webServer) return undefined;
        const handler = createRoutesHandler({ store, gitService, updateChecker, requireOwner: true });
        const unregister = sub.webServer.register({
          kind: 'prefix',
          path: ROUTE_PREFIX,
          auth: 'required',
          handler,
        });
        return () => {
          try {
            unregister?.();
          } catch {
            // Ignore cleanup errors during shutdown/reload.
          }
        };
      });
    });

    // 3. Suppress auto-generated config forms when dsh-settings is mounted (SettingsSection owns our UI).
    ctx.inject?.(['settings'], (sub) => {
      sub.effect?.(() => {
        try {
          return sub.settings?.configure?.({ auto: false }, ctx.fiber);
        } catch {
          return undefined;
        }
      });
    });
  } catch (err) {
    try {
      logger.warn?.(`[${PLUGIN_ID}] host apply failed (fail-open):`, err);
    } catch {
      // Fail-open even if logger itself throws.
    }
  }
}

export default { apply };
