import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Audit failed: ${message}`);
  }
}

function readUtf8(relPath) {
  const full = resolve(ROOT, relPath);
  assert(existsSync(full), `missing file: ${relPath}`);
  return readFileSync(full, 'utf8');
}

function checkSvgSafety(relPath, { width, height, viewBox, maxBytes }) {
  const full = resolve(ROOT, relPath);
  const raw = readUtf8(relPath);
  const bytes = statSync(full).size;
  assert(bytes > 0 && bytes <= maxBytes, `${relPath} byte size (${bytes}) out of range (1..${maxBytes})`);
  assert(raw.includes(`width="${width}"`), `${relPath} must declare width="${width}"`);
  assert(raw.includes(`height="${height}"`), `${relPath} must declare height="${height}"`);
  assert(raw.includes(`viewBox="${viewBox}"`), `${relPath} must declare viewBox="${viewBox}"`);
  const withoutSvgXmlns = raw.replaceAll('xmlns="http://www.w3.org/2000/svg"', '');
  const forbidden = [
    /<script\b/i,
    /<text\b/i,
    /<style\b/i,
    /<animate\b/i,
    /<animateTransform\b/i,
    /<foreignObject\b/i,
    /<image\b/i,
    /\son[a-z]+\s*=/i,
    /https?:\/\//i,
    /url\(\s*['"]?https?:/i,
  ];
  for (const pattern of forbidden) {
    assert(!pattern.test(withoutSvgXmlns), `${relPath} matched forbidden SVG pattern: ${pattern}`);
  }
}

async function main() {
  // 1. Check dist/host.js & dist/client.js exist and parse cleanly
  const hostPath = resolve(ROOT, 'dist/host.js');
  const clientPath = resolve(ROOT, 'dist/client.js');
  const hostCode = readUtf8('dist/host.js');
  const clientCode = readUtf8('dist/client.js');

  execFileSync(process.execPath, ['--check', hostPath], { stdio: 'pipe' });
  new vm.Script(clientCode, { filename: clientPath });

  // 2. Check __ModuleLoader__ wrapper contract on dist/client.js
  assert(clientCode.includes('window.__ModuleLoader__.load'), 'dist/client.js missing window.__ModuleLoader__.load');
  assert(
    clientCode.includes('id: "dsh-power-ui"') || clientCode.includes("id: 'dsh-power-ui'"),
    'dist/client.js missing id: "dsh-power-ui"',
  );
  assert(clientCode.includes('return module.exports'), 'dist/client.js missing return module.exports');

  // 3. Check exports.apply and settings.section slot registration
  assert(
    /exports\.apply\s*=|\bapply\s*:/.test(clientCode),
    'dist/client.js does not export apply',
  );
  assert(
    clientCode.includes('settings.section'),
    'dist/client.js does not register settings.section slot',
  );
  assert(
    clientCode.includes('settings.section.icon'),
    'dist/client.js does not register settings.section.icon slot',
  );

  // 4. Forbidden runtime private package imports & JSX runtime check in dist/client.js
  assert(!clientCode.includes('react/jsx-runtime'), 'dist/client.js must not require react/jsx-runtime');
  const requireMatches = [...clientCode.matchAll(/\brequire\s*\(\s*(['"])([^'"]+)\1\s*\)/g)];
  const allowedClientRequires = new Set(['react', 'react-dom', 'react-dom/client']);
  for (const match of requireMatches) {
    const mod = match[2];
    assert(
      allowedClientRequires.has(mod),
      `dist/client.js contains forbidden/unexpected require("${mod}")`,
    );
  }
  assert(
    !/@deepseek-ai\/dsh-/.test(clientCode),
    'dist/client.js must not contain runtime references to @deepseek-ai/dsh-* packages',
  );

  // 5. dist/host.js purity: only node:* imports, no top-level inject for optional webServer/settings
  const hostImportMatches = [
    ...hostCode.matchAll(/(?:^|\n)\s*import\s+[^'"]*?\s+from\s+(['"])([^'"]+)\1/g),
    ...hostCode.matchAll(/\brequire\s*\(\s*(['"])([^'"]+)\1\s*\)/g),
  ];
  for (const match of hostImportMatches) {
    const spec = match[2];
    assert(spec.startsWith('node:'), `dist/host.js imports non-builtin module: "${spec}"`);
  }
  assert(
    !/export\s+(?:const|let|var)\s+inject\s*=\s*\[[^\]]*(?:webServer|settings)/.test(hostCode),
    'dist/host.js must not declare webServer or settings in top-level inject',
  );
  const hostModule = await import(pathToFileURL(hostPath).href);
  assert(typeof hostModule.apply === 'function', 'dist/host.js must export apply function');
  assert(hostModule.inject === undefined, 'dist/host.js must not declare top-level inject array');

  // 6. package.json & cordis.patch.yml validation
  const pkg = JSON.parse(readUtf8('package.json'));
  assert(pkg.name === 'dsh-power-ui', 'package.json name must be dsh-power-ui');
  assert(
    typeof pkg.version === 'string' &&
      /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/.test(pkg.version),
    `package.json version must be strict SemVer (got "${String(pkg.version)}")`,
  );
  assert(pkg.private !== true, 'package.json must not set "private": true for public DSH release/market compatibility');
  assert(pkg.engines?.dsh === '^0.3.0-rc.2', 'package.json engines.dsh must be ^0.3.0-rc.2');
  assert(pkg.dsh?.bundle?.patch === './cordis.patch.yml', 'package.json dsh.bundle.patch mismatch');
  assert(pkg.dsh?.client?.platform === 'web', 'package.json dsh.client.platform must be web');
  assert(pkg.exports?.['.'] === './dist/host.js', 'package.json exports["."] mismatch');
  assert(pkg.exports?.['./client'] === './dist/client.js', 'package.json exports["./client"] mismatch');
  assert(Array.isArray(pkg.files), 'package.json files must be an array');
  for (const entry of ['dist', 'cordis.patch.yml', 'locale/*.json', 'docs/DETAIL.md', 'docs/DETAIL.zh.md', 'docs/preview.svg', 'icon.svg', 'CHANGELOG.md', 'README.md']) {
    assert(pkg.files.includes(entry), `package.json files missing "${entry}"`);
  }
  for (const requiredPath of ['dist/host.js', 'dist/client.js', 'cordis.patch.yml', 'icon.svg', 'CHANGELOG.md', 'README.md', 'docs/DETAIL.md', 'docs/DETAIL.zh.md', 'docs/preview.svg']) {
    assert(existsSync(resolve(ROOT, requiredPath)), `missing required bundle path: ${requiredPath}`);
  }
  const patchText = readUtf8('cordis.patch.yml');
  assert(patchText.includes('id: dsh-power-ui'), 'cordis.patch.yml missing id: dsh-power-ui');
  assert(patchText.includes('name: dsh-power-ui'), 'cordis.patch.yml missing name: dsh-power-ui');

  // 7. Single-source-of-truth version synchronization checks
  const versionModule = await import(pathToFileURL(resolve(ROOT, 'src/shared/version.ts')).href);
  assert(
    versionModule.PLUGIN_VERSION === pkg.version,
    `src/shared/version.ts PLUGIN_VERSION (${versionModule.PLUGIN_VERSION}) != package.json version (${pkg.version})`,
  );
  const lock = JSON.parse(readUtf8('package-lock.json'));
  assert(lock.version === pkg.version, `package-lock.json version (${lock.version}) != ${pkg.version}`);
  assert(
    lock.packages?.['']?.version === pkg.version,
    `package-lock.json packages[""].version (${lock.packages?.['']?.version}) != ${pkg.version}`,
  );
  assert(hostCode.includes(pkg.version), `dist/host.js missing embedded version "${pkg.version}"`);
  assert(clientCode.includes(pkg.version), `dist/client.js missing embedded version "${pkg.version}"`);
  const changelog = readUtf8('CHANGELOG.md');
  assert(
    new RegExp(`^## \\[(?:v)?${pkg.version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]`, 'm').test(changelog),
    `CHANGELOG.md missing release section heading for [${pkg.version}] or [v${pkg.version}]`,
  );
  const readmeText = readUtf8('README.md');
  assert(
    readmeText.includes(`dsh-power-ui-${pkg.version}.tgz`),
    `README.md install snippet missing dsh-power-ui-${pkg.version}.tgz`,
  );

  // 8. locale/*.json and detail files
  for (const localePath of ['locale/en.json', 'locale/zh.json']) {
    const loc = JSON.parse(readUtf8(localePath));
    assert(typeof loc.meta?.title === 'string' && loc.meta.title.trim().length > 0, `${localePath} missing meta.title`);
    assert(typeof loc.meta?.description === 'string' && loc.meta.description.trim().length > 0, `${localePath} missing meta.description`);
    assert(typeof loc.meta?.detail === 'string' && loc.meta.detail.endsWith('.md'), `${localePath} missing valid meta.detail`);
    const detailText = readUtf8(loc.meta.detail).trim();
    assert(Buffer.byteLength(detailText, 'utf8') < 1024 * 1024, `${loc.meta.detail} exceeds 1 MiB`);
    assert(/^!\[[^\]]+\]\(preview\.svg\)$/.test(detailText), `${loc.meta.detail} must be single-line preview.svg markdown`);
  }

  // 9. icon.svg & docs/preview.svg compliance
  checkSvgSafety('icon.svg', { width: '36', height: '36', viewBox: '0 0 36 36', maxBytes: 4096 });
  checkSvgSafety('docs/preview.svg', { width: '640', height: '300', viewBox: '0 0 640 300', maxBytes: 1024 * 1024 });

  console.log('[audit] All 9 bundle & version compliance checks passed.');
}

main().catch((error) => {
  console.error(error?.message ?? error);
  process.exitCode = 1;
});
