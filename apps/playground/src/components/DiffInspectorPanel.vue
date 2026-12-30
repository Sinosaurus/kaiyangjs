<script setup lang="ts">
import { computed, ref } from 'vue';
import type { DiffStatus, ElementId, TopologyDiffResult } from '@kaiyangjs/core';
import UiIcon from '../UiIcon.vue';

const props = defineProps<{
  result: TopologyDiffResult | null;
  light: boolean;
  t: (key: string, params?: Record<string, string | number>) => string;
}>();

const emit = defineEmits<{
  (
    e: 'focus',
    payload: { kind: 'node' | 'edge' | 'group'; id: ElementId; status: DiffStatus; pos?: readonly [number, number] }
  ): void;
  (e: 'recapture'): void;
  (e: 'clear'): void;
  (e: 'close'): void;
}>();

type StatusFilter = 'all' | DiffStatus;
const filter = ref<StatusFilter>('all');

interface DiffRowItem {
  key: string;
  kind: 'node' | 'edge' | 'group';
  kindLabel: string;
  id: ElementId;
  title: string;
  status: DiffStatus;
  details: Array<{ field: string; before?: string; after?: string }>;
  pos?: readonly [number, number];
}

function fmtVal(val: unknown): string {
  if (val === undefined) return '—';
  if (val === null) return 'null';
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (typeof val === 'object' && val !== null && 'literal' in val) {
    return String((val as { literal: unknown }).literal);
  }
  try {
    const s = JSON.stringify(val);
    return s.length > 36 ? `${s.slice(0, 35)}…` : s;
  } catch {
    return String(val);
  }
}

function getFieldLabel(field: string): string {
  if (field === 'label') return props.t('diff.field.label');
  if (field === 'position') return props.t('diff.field.position');
  if (field === 'type') return props.t('diff.field.type');
  if (field === 'groupId') return props.t('diff.field.groupId');
  if (field === 'parentId') return props.t('diff.field.parentId');
  if (field === 'visible') return props.t('diff.field.visible');
  if (field.startsWith('style.')) return props.t('diff.field.stylePrefix', { key: field.slice(6) });
  if (field.startsWith('attrs.')) return props.t('diff.field.attrPrefix', { key: field.slice(6) });
  return field;
}

function getNestedAttr(rec: { attrs?: Record<string, unknown> } | undefined, field: string): unknown {
  if (!rec) return undefined;
  if (field.startsWith('attrs.')) return rec.attrs?.[field.slice(6)];
  return (rec as unknown as Record<string, unknown>)[field];
}

function buildFieldDetails(
  status: DiffStatus,
  changedFields: readonly string[],
  before: { attrs?: Record<string, unknown> } | undefined,
  after: { attrs?: Record<string, unknown> } | undefined,
  extra?: {
    beforePos?: readonly [number, number];
    afterPos?: readonly [number, number];
    beforeStyle?: Record<string, unknown>;
    afterStyle?: Record<string, unknown>;
  }
): Array<{ field: string; before?: string; after?: string }> {
  if (status === 'added') return [{ field: props.t('diff.field.status'), after: props.t('diff.status.added') }];
  if (status === 'removed') return [{ field: props.t('diff.field.status'), before: props.t('diff.status.removed') }];
  return changedFields.slice(0, 5).map((f) => {
    if (f === 'position') {
      const bp = extra?.beforePos ? `(${Math.round(extra.beforePos[0])}, ${Math.round(extra.beforePos[1])})` : '—';
      const ap = extra?.afterPos ? `(${Math.round(extra.afterPos[0])}, ${Math.round(extra.afterPos[1])})` : '—';
      return { field: props.t('diff.field.position'), before: bp, after: ap };
    }
    if (f.startsWith('style.')) {
      const k = f.slice(6);
      return {
        field: getFieldLabel(f),
        before: fmtVal(extra?.beforeStyle?.[k]),
        after: fmtVal(extra?.afterStyle?.[k]),
      };
    }
    return {
      field: getFieldLabel(f),
      before: fmtVal(getNestedAttr(before, f)),
      after: fmtVal(getNestedAttr(after, f)),
    };
  });
}

const rows = computed<DiffRowItem[]>(() => {
  const res = props.result;
  if (!res) return [];
  const list: DiffRowItem[] = [];
  for (const n of res.nodes) {
    const title = n.after?.label || n.before?.label || n.id;
    list.push({
      key: `node:${n.id}`,
      kind: 'node',
      kindLabel: props.t('diff.kind.node'),
      id: n.id,
      title,
      status: n.status,
      details: buildFieldDetails(
        n.status,
        n.changedFields,
        n.before as { attrs?: Record<string, unknown> } | undefined,
        n.after as { attrs?: Record<string, unknown> } | undefined,
        {
          beforePos: n.beforePosition,
          afterPos: n.afterPosition,
          beforeStyle: n.beforeStyle,
          afterStyle: n.afterStyle,
        }
      ),
      pos: n.status === 'removed' ? n.beforePosition : n.afterPosition,
    });
  }
  for (const e of res.edges) {
    const rec = e.after ?? e.before;
    const title = rec?.label || `${rec?.source ?? '?'} → ${rec?.target ?? '?'}`;
    list.push({
      key: `edge:${e.id}`,
      kind: 'edge',
      kindLabel: props.t('diff.kind.edge'),
      id: e.id,
      title,
      status: e.status,
      details: buildFieldDetails(
        e.status,
        e.changedFields,
        e.before as { attrs?: Record<string, unknown> } | undefined,
        e.after as { attrs?: Record<string, unknown> } | undefined,
        { beforeStyle: e.beforeStyle, afterStyle: e.afterStyle }
      ),
    });
  }
  for (const g of res.groups) {
    const title = g.after?.label || g.before?.label || g.id;
    list.push({
      key: `group:${g.id}`,
      kind: 'group',
      kindLabel: props.t('diff.kind.group'),
      id: g.id,
      title,
      status: g.status,
      details: buildFieldDetails(
        g.status,
        g.changedFields,
        g.before as { attrs?: Record<string, unknown> } | undefined,
        g.after as { attrs?: Record<string, unknown> } | undefined,
        { beforeStyle: g.beforeStyle, afterStyle: g.afterStyle }
      ),
    });
  }
  if (filter.value === 'all') return list;
  return list.filter((it) => it.status === filter.value);
});

const counts = computed(() => {
  const s = props.result?.summary;
  if (!s) return { all: 0, added: 0, modified: 0, removed: 0 };
  return {
    all: s.totalChanges,
    added: s.addedNodes + s.addedEdges + s.addedGroups,
    modified: s.modifiedNodes + s.modifiedEdges + s.modifiedGroups,
    removed: s.removedNodes + s.removedEdges + s.removedGroups,
  };
});

function statusTag(status: DiffStatus): string {
  return status === 'added' ? '+' : status === 'modified' ? '~' : '−';
}
</script>

<template>
  <aside class="diff-panel" :class="{ 'is-light': light }" role="region" :aria-label="t('diff.panelAria')">
    <div class="diff-head">
      <div class="diff-title-wrap">
        <UiIcon name="diff" :size="14" />
        <strong class="diff-title">{{ t('diff.panelTitle') }}</strong>
      </div>
      <div class="diff-head-actions">
        <button type="button" class="diff-icon-btn" :title="t('diff.recaptureTitle')" @click="emit('recapture')">
          <UiIcon name="pin" :size="13" />
        </button>
        <button type="button" class="diff-icon-btn" :title="t('diff.closeTitle')" @click="emit('close')">
          <UiIcon name="x" :size="13" />
        </button>
      </div>
    </div>

    <div class="diff-tabs">
      <button type="button" class="diff-tab" :class="{ active: filter === 'all' }" @click="filter = 'all'">
        {{ t('diff.tab.all') }} <span>{{ counts.all }}</span>
      </button>
      <button type="button" class="diff-tab is-added" :class="{ active: filter === 'added' }" @click="filter = 'added'">
        {{ t('diff.tab.added') }} <span>{{ counts.added }}</span>
      </button>
      <button
        type="button"
        class="diff-tab is-modified"
        :class="{ active: filter === 'modified' }"
        @click="filter = 'modified'"
      >
        {{ t('diff.tab.modified') }} <span>{{ counts.modified }}</span>
      </button>
      <button
        type="button"
        class="diff-tab is-removed"
        :class="{ active: filter === 'removed' }"
        @click="filter = 'removed'"
      >
        {{ t('diff.tab.removed') }} <span>{{ counts.removed }}</span>
      </button>
    </div>

    <div class="diff-body">
      <div v-if="counts.all === 0" class="diff-empty">
        {{ t('diff.emptyAll') }}<br />
        {{ t('diff.emptyAllHint') }}
      </div>
      <div v-else-if="rows.length === 0" class="diff-empty">{{ t('diff.emptyFilter') }}</div>
      <button
        v-for="row in rows"
        :key="row.key"
        type="button"
        class="diff-item"
        :class="`is-${row.status}`"
        @click="emit('focus', { kind: row.kind, id: row.id, status: row.status, pos: row.pos })"
      >
        <div class="diff-item-top">
          <span class="diff-badge" :class="`is-${row.status}`">{{ statusTag(row.status) }}</span>
          <span class="diff-kind">{{ row.kindLabel }}</span>
          <span class="diff-item-title">{{ row.title }}</span>
        </div>
        <div class="diff-item-fields">
          <div v-for="d in row.details" :key="d.field" class="diff-field-row">
            <span class="diff-field-k">{{ d.field }}</span>
            <span class="diff-field-v">
              <template v-if="d.before !== undefined && d.after !== undefined">
                <code class="diff-old">{{ d.before }}</code>
                <span class="diff-arrow">→</span>
                <code class="diff-new">{{ d.after }}</code>
              </template>
              <code v-else-if="d.after !== undefined" class="diff-new">{{ d.after }}</code>
              <code v-else class="diff-old">{{ d.before }}</code>
            </span>
          </div>
        </div>
      </button>
    </div>

    <div class="diff-foot">
      <span class="diff-foot-hint">{{ t('diff.footHint') }}</span>
      <button type="button" class="diff-exit-btn" @click="emit('clear')">{{ t('diff.exit') }}</button>
    </div>
  </aside>
</template>

<style scoped>
.diff-panel {
  --diff-added: var(--pg-level-normal, #10b981);
  --diff-modified: var(--pg-level-warning, #f59e0b);
  --diff-removed: var(--pg-level-critical, #ef4444);
  position: absolute;
  top: 54px;
  right: 12px;
  z-index: 42;
  width: 288px;
  max-height: min(460px, calc(100% - 130px));
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  background: var(--pg-surface-elevated);
  border: 1px solid var(--pg-border);
  box-shadow: var(--pg-shadow-lg);
  backdrop-filter: blur(18px);
  color: var(--pg-text);
  overflow: hidden;
  font-size: 12px;
}
.diff-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px 8px;
  border-bottom: 1px solid var(--pg-border);
}
.diff-title-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
}
.diff-title {
  font-size: 12.5px;
  font-weight: 600;
}
.diff-head-actions {
  display: flex;
  gap: 4px;
}
.diff-icon-btn {
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--pg-text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.diff-icon-btn:hover {
  background: var(--pg-fill-hover);
  color: var(--pg-text);
}
.diff-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  padding: 8px 10px;
  border-bottom: 1px solid var(--pg-border);
}
.diff-tab {
  border: 1px solid transparent;
  border-radius: 7px;
  background: var(--pg-fill);
  color: var(--pg-text-muted);
  font-size: 11px;
  padding: 4px 2px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
}
.diff-tab span {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
.diff-tab.active {
  background: var(--pg-accent-soft);
  color: var(--pg-accent);
  border-color: var(--pg-accent);
}
.diff-tab.is-added.active {
  background: color-mix(in srgb, var(--diff-added) 14%, transparent);
  color: var(--diff-added);
  border-color: var(--diff-added);
}
.diff-tab.is-modified.active {
  background: color-mix(in srgb, var(--diff-modified) 15%, transparent);
  color: var(--diff-modified);
  border-color: var(--diff-modified);
}
.diff-tab.is-removed.active {
  background: color-mix(in srgb, var(--diff-removed) 14%, transparent);
  color: var(--diff-removed);
  border-color: var(--diff-removed);
}
.diff-body {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.diff-empty {
  padding: 20px 12px;
  text-align: center;
  color: var(--pg-text-muted);
  line-height: 1.55;
  font-size: 11.5px;
}
.diff-item {
  width: 100%;
  text-align: left;
  border: 1px solid var(--pg-border);
  border-radius: 9px;
  background: var(--pg-fill);
  color: inherit;
  padding: 7px 9px;
  cursor: pointer;
  transition:
    background 0.15s,
    border-color 0.15s;
}
.diff-item:hover {
  background: var(--pg-fill-hover);
}
.diff-item.is-added {
  border-left: 3px solid var(--diff-added);
}
.diff-item.is-modified {
  border-left: 3px solid var(--diff-modified);
}
.diff-item.is-removed {
  border-left: 3px solid var(--diff-removed);
}
.diff-item-top {
  display: flex;
  align-items: center;
  gap: 6px;
}
.diff-badge {
  width: 16px;
  height: 16px;
  border-radius: 999px;
  color: #ffffff;
  font-weight: 700;
  font-size: 11px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.diff-badge.is-added {
  background: var(--diff-added);
}
.diff-badge.is-modified {
  background: var(--diff-modified);
}
.diff-badge.is-removed {
  background: var(--diff-removed);
}
.diff-kind {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--pg-fill-hover);
  color: var(--pg-text-muted);
  flex-shrink: 0;
}
.diff-item-title {
  font-weight: 600;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.diff-item-fields {
  margin-top: 5px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.diff-field-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  font-size: 10.5px;
}
.diff-field-k {
  color: var(--pg-text-muted);
  flex-shrink: 0;
}
.diff-field-v {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.diff-old,
.diff-new {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  padding: 0 3px;
  border-radius: 3px;
  max-width: 110px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.diff-old {
  background: color-mix(in srgb, var(--diff-removed) 12%, transparent);
  color: var(--diff-removed);
  text-decoration: line-through;
}
.diff-new {
  background: color-mix(in srgb, var(--diff-added) 12%, transparent);
  color: var(--diff-added);
}
.diff-arrow {
  color: var(--pg-text-muted);
  font-size: 10px;
}
.diff-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 10px;
  border-top: 1px solid var(--pg-border);
  font-size: 11px;
}
.diff-foot-hint {
  color: var(--pg-text-muted);
}
.diff-exit-btn {
  border: none;
  border-radius: 6px;
  padding: 3px 8px;
  background: color-mix(in srgb, var(--diff-removed) 12%, transparent);
  color: var(--diff-removed);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.diff-exit-btn:hover {
  background: color-mix(in srgb, var(--diff-removed) 20%, transparent);
}
</style>
