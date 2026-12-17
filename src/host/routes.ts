/**
 * HTTP / Electron IPC route handler mounted under `/__pui` via DSH `webServer`.
 */

import type { IncomingMessage, ServerResponse } from 'node:http';
import type { SettingsResetGroup } from '../shared/settings.ts';
import type { SettingsStore } from './settings-store.ts';

export const ROUTE_PREFIX = '/__pui';
const MAX_BODY_BYTES = 256 * 1024;

export interface HostPeerLike {
  principal?: {
    kind?: string;
  };
}

export interface GitServiceLike {
  inspectWorkspaceGit(targetPath: string, options?: { force?: boolean }): Promise<unknown>;
  listWorkspaceBranches(targetPath: string): Promise<unknown>;
  switchWorkspaceBranch(targetPath: string, branch: string): Promise<unknown>;
  openFolder(targetPath: string): Promise<unknown>;
}

export interface RoutesDeps {
  store: SettingsStore;
  gitService?: GitServiceLike;
  requireOwner?: boolean;
}

class PayloadTooLargeError extends Error {
  constructor() {
    super('Request body exceeds 256 KiB limit');
  }
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(payload));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function readBoundedJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const chunk of req as AsyncIterable<Buffer | string>) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk;
    totalBytes += buf.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      req.resume?.();
      throw new PayloadTooLargeError();
    }
    chunks.push(buf);
  }

  const text = Buffer.concat(chunks, totalBytes).toString('utf8').trim();
  if (!text) return {};
  return JSON.parse(text);
}

function isValidResetGroup(value: unknown): value is SettingsResetGroup {
  return value === 'effects' || value === 'sidebar' || value === 'all';
}

export function createRoutesHandler({
  store,
  gitService,
  requireOwner = false,
}: RoutesDeps): (req: IncomingMessage, res: ServerResponse, peer?: HostPeerLike) => Promise<void> {
  return async (req: IncomingMessage, res: ServerResponse, peer?: HostPeerLike): Promise<void> => {
    try {
      if (requireOwner && peer?.principal?.kind !== 'owner') {
        sendJson(res, 403, { ok: false, code: 'FORBIDDEN', error: 'Owner access required' });
        return;
      }
      if (!requireOwner && peer !== undefined && peer.principal?.kind !== 'owner') {
        sendJson(res, 403, { ok: false, code: 'FORBIDDEN', error: 'Owner access required' });
        return;
      }

      const target = new URL(req.url ?? '/', 'http://127.0.0.1');
      const pathname = target.pathname;
      const method = (req.method ?? 'GET').toUpperCase();

      if (pathname === `${ROUTE_PREFIX}/settings`) {
        if (method === 'GET') {
          sendJson(res, 200, { ok: true, settings: store.get() });
          return;
        }
        if (method === 'PATCH') {
          let body: unknown;
          try {
            body = await readBoundedJsonBody(req);
          } catch (err) {
            if (err instanceof PayloadTooLargeError) {
              sendJson(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE', error: err.message });
              return;
            }
            sendJson(res, 400, { ok: false, code: 'INVALID_JSON', error: 'Request body must be valid JSON' });
            return;
          }

          if (!isPlainObject(body) || !isPlainObject(body.patch)) {
            sendJson(res, 400, { ok: false, code: 'INVALID_PATCH', error: 'Body must contain a "patch" object' });
            return;
          }

          const settings = await store.patch(body.patch);
          sendJson(res, 200, { ok: true, settings });
          return;
        }

        res.setHeader('allow', 'GET, PATCH');
        sendJson(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED', error: `Unsupported method: ${method}` });
        return;
      }

      if (pathname === `${ROUTE_PREFIX}/settings/reset`) {
        if (method !== 'POST') {
          res.setHeader('allow', 'POST');
          sendJson(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED', error: `Unsupported method: ${method}` });
          return;
        }

        let body: unknown;
        try {
          body = await readBoundedJsonBody(req);
        } catch (err) {
          if (err instanceof PayloadTooLargeError) {
            sendJson(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE', error: err.message });
            return;
          }
          sendJson(res, 400, { ok: false, code: 'INVALID_JSON', error: 'Request body must be valid JSON' });
          return;
        }

        if (!isPlainObject(body) || !isValidResetGroup(body.group)) {
          sendJson(res, 400, {
            ok: false,
            code: 'INVALID_RESET_GROUP',
            error: 'Body must specify group: "effects" | "sidebar" | "all"',
          });
          return;
        }

        const settings = await store.reset(body.group);
        sendJson(res, 200, { ok: true, settings });
        return;
      }

      if (pathname.startsWith(`${ROUTE_PREFIX}/git/`)) {
        if (!gitService) {
          sendJson(res, 501, {
            ok: false,
            code: 'GIT_NOT_ENABLED',
            error: 'Git context endpoints will be enabled in Phase 3',
          });
          return;
        }

        if (pathname === `${ROUTE_PREFIX}/git/context` && method === 'GET') {
          const targetPath = target.searchParams.get('path') ?? '';
          if (!targetPath) {
            sendJson(res, 400, { ok: false, code: 'MISSING_PATH', error: 'Missing path query parameter' });
            return;
          }
          const force = target.searchParams.get('force') === '1';
          const result = await gitService.inspectWorkspaceGit(targetPath, { force });
          sendJson(res, 200, result);
          return;
        }

        if (pathname === `${ROUTE_PREFIX}/git/branches` && method === 'GET') {
          const targetPath = target.searchParams.get('path') ?? '';
          if (!targetPath) {
            sendJson(res, 400, { ok: false, code: 'MISSING_PATH', error: 'Missing path query parameter' });
            return;
          }
          const result = await gitService.listWorkspaceBranches(targetPath);
          sendJson(res, 200, result);
          return;
        }

        if (pathname === `${ROUTE_PREFIX}/git/switch` && method === 'POST') {
          let body: unknown;
          try {
            body = await readBoundedJsonBody(req);
          } catch (err) {
            if (err instanceof PayloadTooLargeError) {
              sendJson(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE', error: err.message });
              return;
            }
            sendJson(res, 400, { ok: false, code: 'INVALID_JSON', error: 'Request body must be valid JSON' });
            return;
          }
          if (!isPlainObject(body) || typeof body.path !== 'string' || typeof body.branch !== 'string') {
            sendJson(res, 400, { ok: false, code: 'INVALID_BODY', error: 'Body must contain path and branch strings' });
            return;
          }
          const result = await gitService.switchWorkspaceBranch(body.path, body.branch);
          sendJson(res, 200, result);
          return;
        }

        if (pathname === `${ROUTE_PREFIX}/git/open-folder` && method === 'POST') {
          let body: unknown;
          try {
            body = await readBoundedJsonBody(req);
          } catch (err) {
            if (err instanceof PayloadTooLargeError) {
              sendJson(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE', error: err.message });
              return;
            }
            sendJson(res, 400, { ok: false, code: 'INVALID_JSON', error: 'Request body must be valid JSON' });
            return;
          }
          if (!isPlainObject(body) || typeof body.path !== 'string') {
            sendJson(res, 400, { ok: false, code: 'INVALID_BODY', error: 'Body must contain path string' });
            return;
          }
          const result = await gitService.openFolder(body.path);
          sendJson(res, 200, result);
          return;
        }
      }

      sendJson(res, 404, { ok: false, code: 'NOT_FOUND', error: `Unknown route: ${pathname}` });
    } catch (err) {
      try {
        if (!res.headersSent) {
          sendJson(res, 500, {
            ok: false,
            code: 'INTERNAL_ERROR',
            error: err instanceof Error ? err.message : String(err),
          });
        } else {
          res.end();
        }
      } catch {
        // Ignore late response write failures.
      }
    }
  };
}
