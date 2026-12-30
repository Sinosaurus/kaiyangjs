import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const rootPkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const version = rootPkg.version;
const heading = `## v${version}`;

const changelogFiles = ['apps/docs/changelog.md', 'apps/docs/en/changelog.md'];
const missing = [];

for (const rel of changelogFiles) {
  const full = path.join(rootDir, rel);
  if (!fs.existsSync(full)) {
    missing.push(`${rel} (file missing)`);
    continue;
  }
  const content = fs.readFileSync(full, 'utf8');
  if (!content.split(/\r?\n/).some((line) => line.trim() === heading)) {
    missing.push(`${rel} (missing section "${heading}")`);
  }
}

if (missing.length > 0) {
  console.error('[FAIL] Changelog sync check failed:');
  for (const item of missing) {
    console.error(`  - ${item}`);
  }
  console.error(`Please add "${heading}" entries to both zh-CN and en-US changelogs before releasing.`);
  process.exit(1);
}

console.log(`[PASS] Changelog includes "${heading}" in both zh-CN and en-US docs.`);
