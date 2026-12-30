<script setup lang="ts">
import type { InteractionMode, ViewMode } from '@kaiyangjs/vue';
import UiIcon from '../UiIcon.vue';

defineProps<{
  light: boolean;
  interactionMode: InteractionMode;
  isReadonly: boolean;
  canUndo: boolean;
  canRedo: boolean;
  focusMode: boolean;
  macroConstellation: boolean;
  showTacticalDock: boolean;
  tacticalCount: number;
  viewMode: ViewMode;
  flowActive: boolean;
  flowCurrentStep: number;
  flowTotalSteps: number;
  flowPlaying: boolean;
  t: (key: string, params?: Record<string, string | number>) => string;
}>();

const emit = defineEmits<{
  'update:interactionMode': [mode: InteractionMode];
  undo: [];
  redo: [];
  'fit-view': [];
  'toggle-focus': [];
  'toggle-macro': [];
  'toggle-tactical': [];
  'toggle-view-25d': [];
  'flow-step': [delta: number];
  'flow-toggle-play': [];
  'flow-stop': [];
}>();
</script>

<template>
  <div class="canvas-dock-wrap" :class="{ 'is-light': light }">
    <!-- 流程播放浮层（仅在激活时出现） -->
    <div v-if="flowActive" class="flow-pill" role="region">
      <span class="flow-pill-label">{{ t('flow.label', { cur: flowCurrentStep + 1, total: flowTotalSteps }) }}</span>
      <button type="button" class="dock-icon-btn" :title="t('flow.prev')" @click="emit('flow-step', -1)">◀</button>
      <button
        type="button"
        class="dock-icon-btn is-primary"
        :title="flowPlaying ? t('flow.pause') : t('flow.play')"
        @click="emit('flow-toggle-play')"
      >
        <UiIcon :name="flowPlaying ? 'pause' : 'play'" :size="12" />
      </button>
      <button type="button" class="dock-icon-btn" :title="t('flow.next')" @click="emit('flow-step', 1)">▶</button>
      <button type="button" class="dock-icon-btn is-warn" :title="t('flow.stop')" @click="emit('flow-stop')">
        <UiIcon name="stop" :size="12" />
      </button>
    </div>

    <!-- Figma 风格底部居中浮动主工具坞 -->
    <div class="canvas-dock" role="toolbar" :aria-label="t('mode.select')">
      <div class="dock-segment" role="group" :aria-label="t('mode.select')">
        <button
          type="button"
          class="dock-btn"
          :class="{ active: interactionMode === 'select' }"
          :title="t('mode.selectTitle')"
          @click="emit('update:interactionMode', 'select')"
        >
          <UiIcon name="cursor" :size="14" />
          <span class="dock-label">{{ t('mode.select') }}</span>
        </button>
        <button
          type="button"
          class="dock-btn"
          :class="{ active: interactionMode === 'pan' }"
          :title="t('mode.panTitle')"
          @click="emit('update:interactionMode', 'pan')"
        >
          <UiIcon name="hand" :size="14" />
          <span class="dock-label">{{ t('mode.pan') }}</span>
        </button>
        <button
          type="button"
          class="dock-btn"
          :disabled="isReadonly"
          :class="{ active: interactionMode === 'connect' }"
          :title="t('mode.connectTitle')"
          @click="emit('update:interactionMode', 'connect')"
        >
          <UiIcon name="route" :size="14" />
          <span class="dock-label">{{ t('mode.connect') }}</span>
        </button>
      </div>

      <span class="dock-divider"></span>

      <div class="dock-segment" role="group">
        <button
          type="button"
          class="dock-icon-btn"
          :disabled="!canUndo || isReadonly"
          :title="`${t('history.undo')} (⌘Z)`"
          @click="emit('undo')"
        >
          <UiIcon name="undo" :size="14" />
        </button>
        <button
          type="button"
          class="dock-icon-btn"
          :disabled="!canRedo || isReadonly"
          :title="`${t('history.redo')} (⇧⌘Z)`"
          @click="emit('redo')"
        >
          <UiIcon name="redo" :size="14" />
        </button>
        <button type="button" class="dock-icon-btn" :title="t('history.fitTitle')" @click="emit('fit-view')">
          <UiIcon name="fit" :size="14" />
        </button>
      </div>

      <span class="dock-divider"></span>

      <div class="dock-segment" role="group">
        <button
          type="button"
          class="dock-btn is-toggle"
          :class="{ active: focusMode }"
          :title="t('toolbar.focusModeTitle')"
          @click="emit('toggle-focus')"
        >
          <UiIcon name="target" :size="13" />
          <span class="dock-label">{{ t('toolbar.focusMode') }}</span>
        </button>
        <button
          type="button"
          class="dock-btn is-toggle"
          :class="{ active: macroConstellation }"
          :title="t('toolbar.macroTitle')"
          @click="emit('toggle-macro')"
        >
          <UiIcon name="sparkle" :size="13" />
          <span class="dock-label">{{ t('toolbar.macro') }}</span>
        </button>
        <button
          type="button"
          class="dock-btn is-toggle"
          :class="{ active: showTacticalDock || tacticalCount > 0 }"
          :title="t('toolbar.tacticalTitle')"
          @click="emit('toggle-tactical')"
        >
          <UiIcon name="pin" :size="13" />
          <span class="dock-label">{{ t('toolbar.tactical') }}</span>
          <span v-if="tacticalCount > 0" class="dock-count">{{ tacticalCount }}</span>
        </button>
        <button
          type="button"
          class="dock-btn is-toggle"
          :class="{ active: viewMode === '2.5d' }"
          :title="t('toolbar.view25dTitle')"
          @click="emit('toggle-view-25d')"
        >
          <UiIcon name="layout" :size="13" />
          <span class="dock-label">{{ viewMode === '2.5d' ? t('toolbar.view25dActive') : t('toolbar.view25d') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.canvas-dock-wrap {
  position: absolute;
  bottom: 14px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 24;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  pointer-events: none;
  max-width: calc(100% - 360px);
}
.canvas-dock,
.flow-pill {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 6px;
  border-radius: 13px;
  background: var(--pg-surface);
  border: 1px solid var(--pg-border);
  box-shadow: var(--pg-shadow-lg);
  backdrop-filter: blur(18px) saturate(140%);
  color: var(--pg-text);
  white-space: nowrap;
}
.flow-pill {
  padding: 4px 8px;
  border-radius: 999px;
  gap: 5px;
}
.flow-pill-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--pg-accent);
  font-variant-numeric: tabular-nums;
  padding: 0 4px;
}
.dock-segment {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}
.dock-divider {
  width: 1px;
  height: 20px;
  margin: 0 3px;
  background: var(--pg-border);
}
.dock-btn,
.dock-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 30px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--pg-text);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition:
    background-color 140ms cubic-bezier(0.22, 1, 0.36, 1),
    color 140ms cubic-bezier(0.22, 1, 0.36, 1);
}
.dock-btn {
  padding: 0 10px;
}
.dock-icon-btn {
  width: 30px;
  padding: 0;
  color: var(--pg-text-muted);
}
.dock-btn:hover:not(:disabled),
.dock-icon-btn:hover:not(:disabled) {
  background: var(--pg-fill);
  color: var(--pg-text);
}
.dock-btn:disabled,
.dock-icon-btn:disabled {
  opacity: 0.34;
  cursor: not-allowed;
}
.dock-btn.active {
  background: var(--pg-accent);
  color: #ffffff;
}
.dock-btn.is-toggle.active {
  background: var(--pg-accent-soft);
  color: var(--pg-accent);
  font-weight: 600;
}
.dock-icon-btn.is-primary {
  background: var(--pg-accent);
  color: #ffffff;
}
.dock-icon-btn.is-warn {
  color: #f59e0b;
}
.dock-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--pg-accent);
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
@media (max-width: 1120px) {
  .dock-label {
    display: none;
  }
  .dock-btn {
    padding: 0 8px;
  }
  .canvas-dock-wrap {
    max-width: calc(100% - 24px);
  }
}
</style>
