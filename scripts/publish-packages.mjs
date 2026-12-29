/**
 * 按依赖拓扑顺序循环发布可发布子包（@kaiyangjs/*），仅发布「需要的」包：
 * - 自动跳过已在目标 npm registry 存在相同版本号的包（断点续发 / 增量发包）
 * - 支持 --filter 指定包名（支持逗号分隔与多次传入，如 --filter core,scene）
 * - 支持 --changed-since <git-ref> 仅发布自指定 commit/tag 以来有改动的子包
 * - 支持 --dry-run / --tag <dist-tag> / --registry <url> / --access <public|restricted> / --provenance / --force / --build
 * - 底层使用 pnpm publish 自动将 workspace:* 协议替换为真实 semver 版本
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { listPublishablePackages, ROOT_DIR } from './workspace-packages.mjs';

const IS_WIN = process.platform === 'win32';
const PNPM_CMD = IS_WIN ? 'pnpm.cmd' : 'pnpm';
const NPM_CMD = IS_WIN ? 'npm.cmd' : 'npm';

function printHelp() {
  console.log(`Usage: node scripts/publish-packages.mjs [options]

Options:
  -f, --filter <names>       Only publish matching packages (comma-separated or repeatable, e.g. core,scene)
      --changed-since <ref>  Only publish packages changed since a git ref (e.g. v1.0.0-beta.2 or HEAD~1)
      --tag <dist-tag>       npm dist-tag (default: latest)
      --registry <url>       Target npm registry URL (default: npm/pnpm configured registry)
      --access <level>       Package access level: public | restricted (default: public)
      --provenance           Enable npm provenance attestation (for CI OIDC)
      --build                Run build:packages before publishing selected packages
      --dry-run              Simulate publish without uploading to registry
      --force                Publish even if the same name@version already exists on registry
      --continue-on-error    Continue publishing remaining packages when one fails
  -h, --help                 Show this help message
`);
}

function parseCliArgs(argv) {
  const opts = {
    filters: [],
    changedSince: '',
    tag: 'latest',
    registry: '',
    access: 'public',
    provenance: false,
    build: false,
    dryRun: false,
    force: false,
    continueOnError: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '-f' || arg === '--filter') {
      const val = argv[++i] ?? '';
      opts.filters.push(
        ...val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
    } else if (arg.startsWith('--filter=')) {
      const val = arg.slice('--filter='.length);
      opts.filters.push(
        ...val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
    } else if (arg === '--changed-since') {
      opts.changedSince = argv[++i] ?? '';
    } else if (arg.startsWith('--changed-since=')) {
      opts.changedSince = arg.slice('--changed-since='.length);
    } else if (arg === '--tag') {
      opts.tag = argv[++i] ?? opts.tag;
    } else if (arg.startsWith('--tag=')) {
      opts.tag = arg.slice('--tag='.length);
    } else if (arg === '--registry') {
      opts.registry = argv[++i] ?? '';
    } else if (arg.startsWith('--registry=')) {
      opts.registry = arg.slice('--registry='.length);
    } else if (arg === '--access') {
      opts.access = argv[++i] ?? opts.access;
    } else if (arg.startsWith('--access=')) {
      opts.access = arg.slice('--access='.length);
    } else if (arg === '--provenance') {
      opts.provenance = true;
    } else if (arg === '--build') {
      opts.build = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--force') {
      opts.force = true;
    } else if (arg === '--continue-on-error') {
      opts.continueOnError = true;
    } else {
      throw new Error(`[publish-packages] Unknown option: ${arg}`);
    }
  }
  return opts;
}

function listChangedDirsSince(ref) {
  const out = execFileSync('git', ['diff', '--name-only', ref, '--', 'packages/', 'spec/'], {
    cwd: ROOT_DIR,
    encoding: 'utf8',
  });
  return out
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function isVersionPublished(name, version, registry) {
  const args = ['view', `${name}@${version}`, 'version'];
  if (registry) args.push('--registry', registry);
  const res = spawnSync(NPM_CMD, args, {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    shell: IS_WIN,
    stdio: 'pipe',
  });
  if (res.status !== 0) return false;
  return (res.stdout ?? '').trim() === version;
}

function matchFilter(pkg, filters) {
  if (filters.length === 0) return true;
  const shortName = pkg.name.replace(/^@[^/]+\//, '');
  return filters.some((f) => pkg.name === f || shortName === f || pkg.dir === f || pkg.name.includes(f));
}

function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  let targets = listPublishablePackages().map((pkg) => {
    const pkgAbs = resolve(ROOT_DIR, pkg.dir);
    const pkgJson = JSON.parse(readFileSync(resolve(pkgAbs, 'package.json'), 'utf8'));
    return { ...pkg, pkgAbs, version: String(pkgJson.version) };
  });

  if (opts.filters.length > 0) {
    targets = targets.filter((pkg) => matchFilter(pkg, opts.filters));
  }

  if (opts.changedSince) {
    const changedFiles = listChangedDirsSince(opts.changedSince);
    const specChanged = changedFiles.some((f) => f.startsWith('spec/'));
    targets = targets.filter((pkg) => {
      if (specChanged && pkg.hasSpecImport) return true;
      const prefix = `${pkg.dir.replace(/\\/g, '/')}/`;
      return changedFiles.some((f) => f.startsWith(prefix));
    });
  }

  if (targets.length === 0) {
    console.log('[publish-packages] No matching packages to publish.');
    return;
  }

  if (opts.build) {
    console.log('[publish-packages] Building packages before publish...');
    const buildArgs = [resolve(ROOT_DIR, 'scripts/build-packages.mjs')];
    const buildRes = spawnSync(process.execPath, buildArgs, {
      cwd: ROOT_DIR,
      stdio: 'inherit',
    });
    if (buildRes.status !== 0) {
      throw new Error('[publish-packages] build-packages failed.');
    }
  }

  console.log(
    `\n[publish-packages] Checking ${targets.length} package(s) in topological order` +
      ` (tag=${opts.tag}${opts.registry ? `, registry=${opts.registry}` : ''}${opts.dryRun ? ', DRY-RUN' : ''})...\n`
  );

  const published = [];
  const skipped = [];
  const failed = [];

  for (const pkg of targets) {
    const spec = `${pkg.name}@${pkg.version}`;
    const distEntry = resolve(pkg.pkgAbs, 'dist/index.js');
    if (!existsSync(distEntry)) {
      const msg = `Missing build output (${pkg.dir}/dist/index.js). Run "pnpm build:packages" or pass --build.`;
      if (opts.continueOnError) {
        console.error(`[FAIL] ${spec}: ${msg}`);
        failed.push({ spec, reason: msg });
        continue;
      }
      throw new Error(`[publish-packages] ${spec}: ${msg}`);
    }

    if (!opts.force && isVersionPublished(pkg.name, pkg.version, opts.registry)) {
      console.log(`[SKIP] ${spec} (already exists on registry)`);
      skipped.push(spec);
      continue;
    }

    const publishArgs = ['publish', '--access', opts.access, '--tag', opts.tag, '--no-git-checks'];
    if (opts.registry) publishArgs.push('--registry', opts.registry);
    if (opts.provenance) publishArgs.push('--provenance');
    if (opts.dryRun) publishArgs.push('--dry-run');

    console.log(`[PUBLISH] ${spec} ...`);
    const res = spawnSync(PNPM_CMD, publishArgs, {
      cwd: pkg.pkgAbs,
      stdio: 'inherit',
      shell: IS_WIN,
    });

    if (res.status === 0) {
      published.push(spec);
    } else {
      const reason = `pnpm publish exited with code ${res.status ?? 'unknown'}`;
      failed.push({ spec, reason });
      console.error(`[FAIL] ${spec}: ${reason}`);
      if (!opts.continueOnError) break;
    }
  }

  console.log('\n' + '-'.repeat(64));
  console.log(`[SUMMARY] Published: ${published.length} | Skipped: ${skipped.length} | Failed: ${failed.length}`);
  if (failed.length > 0) {
    for (const f of failed) console.error(`  - ${f.spec}: ${f.reason}`);
    process.exit(1);
  }
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
