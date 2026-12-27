// FF-01 & FF-02: 检查依赖方向、零框架/DOM依赖、@kaiyangjs/layout 仅 type-only 引用 @kaiyangjs/core
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, dirname } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const FORBIDDEN_PACKAGES = ['vue', 'react', 'react-dom', 'pixi.js', '@kaiyangjs/vue'];
const FORBIDDEN_DOM_GLOBALS = /\b(window|document|HTMLElement|HTMLCanvasElement|CanvasRenderingContext2D)\b/;
const VUE_PKG_DIR = resolve(ROOT, 'packages', 'vue');

function walkTs(dir, includeTests = false) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (entry === 'node_modules' || entry === 'dist') continue;
      if (!includeTests && entry === '__tests__') continue;
      out.push(...walkTs(full, includeTests));
    } else if (entry.endsWith('.ts')) {
      out.push(full);
    }
  }
  return out;
}

const violations = [];

for (const pkg of ['core', 'scene', 'layout', 'canvas']) {
  const srcDir = join(ROOT, 'packages', pkg, 'src');
  // Production files: framework, relative-to-vue, layout type-only, and zero-DOM checks
  for (const file of walkTs(srcDir, false)) {
    const code = readFileSync(file, 'utf8');
    const rel = relative(ROOT, file);

    // FF-01: 禁止框架与渲染库依赖
    const importMatches = [...code.matchAll(/import\s+(type\s+)?[\s\S]*?\s+from\s+['"]([^'"]+)['"]/g)];
    for (const m of importMatches) {
      const isTypeOnly = Boolean(m[1]);
      const target = m[2];
      if (FORBIDDEN_PACKAGES.some((fp) => target === fp || target.startsWith(`${fp}/`))) {
        violations.push(`[FF-01] ${rel}: forbidden import "${target}"`);
      }
      if (target.startsWith('.')) {
        const resolved = resolve(dirname(file), target);
        if (resolved === VUE_PKG_DIR || resolved.startsWith(`${VUE_PKG_DIR}/`)) {
          violations.push(`[FF-01] ${rel}: forbidden relative import into packages/vue ("${target}")`);
        }
      }
      // FF-02: @kaiyangjs/layout 对 @kaiyangjs/core 只允许 import type
      if (pkg === 'layout' && target === '@kaiyangjs/core' && !isTypeOnly) {
        violations.push(`[FF-02] ${rel}: @kaiyangjs/layout must use "import type" when importing @kaiyangjs/core`);
      }
    }

    // FF-01: core 与 layout 禁止使用 DOM 全局对象
    if (pkg === 'core' || pkg === 'layout') {
      const stripped = code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
      const domHit = stripped.match(FORBIDDEN_DOM_GLOBALS);
      if (domHit) {
        violations.push(`[FF-01] ${rel}: forbidden DOM global "${domHit[0]}" in ${pkg}`);
      }
    }
  }

  // Test files: also forbid reverse imports into Vue / packages/vue so tsconfig resolution never leaks across packages
  for (const file of walkTs(srcDir, true)) {
    if (!file.includes('/__tests__/')) continue;
    const code = readFileSync(file, 'utf8');
    const rel = relative(ROOT, file);
    const importMatches = [...code.matchAll(/(?:import|export)\s+(?:type\s+)?[\s\S]*?\s+from\s+['"]([^'"]+)['"]/g)];
    for (const m of importMatches) {
      const target = m[1];
      if (FORBIDDEN_PACKAGES.some((fp) => target === fp || target.startsWith(`${fp}/`))) {
        violations.push(`[FF-01/test] ${rel}: forbidden reverse import "${target}"`);
      }
      if (target.startsWith('.')) {
        const resolved = resolve(dirname(file), target);
        if (resolved === VUE_PKG_DIR || resolved.startsWith(`${VUE_PKG_DIR}/`)) {
          violations.push(`[FF-01/test] ${rel}: forbidden relative import into packages/vue ("${target}")`);
        }
      }
    }
  }
}

if (violations.length > 0) {
  console.error('Dependency fitness check FAILED:\n' + violations.join('\n'));
  process.exit(1);
}
console.log('[PASS] FF-01 & FF-02 dependency & zero-DOM check passed.');
