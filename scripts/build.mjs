import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DIST_DIR = resolve(ROOT, 'dist');

async function main() {
  await mkdir(DIST_DIR, { recursive: true });

  // Build Target 1: Host (Node ESM, externalizes node:* builtins only)
  await esbuild.build({
    entryPoints: [resolve(ROOT, 'src/host/index.ts')],
    outfile: resolve(DIST_DIR, 'host.js'),
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    external: ['node:*'],
    sourcemap: true,
    charset: 'utf8',
    logLevel: 'info',
  });

  // Build Target 2: Client (Browser CJS wrapped for window.__ModuleLoader__.load)
  const clientResult = await esbuild.build({
    entryPoints: [resolve(ROOT, 'src/client/index.ts')],
    write: false,
    bundle: true,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    jsx: 'transform',
    jsxFactory: 'React.createElement',
    jsxFragment: 'React.Fragment',
    external: ['react', 'react-dom', 'react-dom/client'],
    sourcemap: false,
    charset: 'utf8',
    logLevel: 'info',
  });

  const clientBody = clientResult.outputFiles?.[0]?.text;
  if (!clientBody) {
    throw new Error('esbuild produced empty output for src/client/index.ts');
  }

  const wrappedClient = [
    'window.__ModuleLoader__.load({',
    '  id: "dsh-power-ui",',
    '  factory: function (require) {',
    '    var module = { exports: {} };',
    '    var exports = module.exports;',
    clientBody,
    '    return module.exports;',
    '  }',
    '});',
    '',
  ].join('\n');

  const outClientPath = resolve(DIST_DIR, 'client.js');
  await writeFile(outClientPath, wrappedClient, 'utf8');
  const kb = (Buffer.byteLength(wrappedClient, 'utf8') / 1024).toFixed(1);
  console.log(`\n  dist\\client.js    ${kb}kb\n`);
}

main().catch((error) => {
  console.error('[build] failed:', error);
  process.exitCode = 1;
});
