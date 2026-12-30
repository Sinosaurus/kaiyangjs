<script setup lang="ts" generic="T extends string | number">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import UiIcon from '../UiIcon.vue';

export interface UiSelectOption<V extends string | number = string | number> {
  value: V;
  label: string;
  description?: string;
}

const props = withDefaults(
  defineProps<{
    modelValue: T;
    options: readonly UiSelectOption<T>[];
    disabled?: boolean;
    placeholder?: string;
    title?: string;
    size?: 'sm' | 'md';
    block?: boolean;
    align?: 'left' | 'right';
    minMenuWidth?: number;
  }>(),
  {
    disabled: false,
    placeholder: '请选择',
    title: undefined,
    size: 'md',
    block: false,
    align: 'left',
    minMenuWidth: 200,
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: T];
  change: [value: T];
}>();

const open = ref(false);
const activeIdx = ref(-1);
const rootRef = ref<HTMLElement | null>(null);

const selectedOption = computed(() => props.options.find((opt) => opt.value === props.modelValue) ?? null);

function close() {
  open.value = false;
  activeIdx.value = -1;
}

function toggle() {
  if (props.disabled) return;
  if (open.value) {
    close();
  } else {
    open.value = true;
    const idx = props.options.findIndex((o) => o.value === props.modelValue);
    activeIdx.value = idx >= 0 ? idx : 0;
  }
}

function selectOption(opt: UiSelectOption<T>) {
  if (props.disabled) return;
  emit('update:modelValue', opt.value);
  emit('change', opt.value);
  close();
}

function onTriggerKeydown(e: KeyboardEvent) {
  if (props.disabled) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!open.value) {
      toggle();
      return;
    }
    const dir = e.key === 'ArrowDown' ? 1 : -1;
    activeIdx.value = (activeIdx.value + dir + props.options.length) % props.options.length;
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    if (!open.value) toggle();
    else if (props.options[activeIdx.value]) selectOption(props.options[activeIdx.value]!);
  } else if (e.key === 'Escape' && open.value) {
    e.preventDefault();
    e.stopPropagation();
    close();
  }
}

function onOutsidePointerDown(e: PointerEvent) {
  if (!open.value) return;
  if (rootRef.value && !rootRef.value.contains(e.target as Node)) close();
}

onMounted(() => {
  document.addEventListener('pointerdown', onOutsidePointerDown, true);
});
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onOutsidePointerDown, true);
});
</script>

<template>
  <div
    ref="rootRef"
    class="ui-select"
    :class="[`is-${size}`, { 'is-open': open, 'is-disabled': disabled, 'is-block': block }]"
  >
    <button
      type="button"
      class="ui-select-trigger"
      :disabled="disabled"
      :title="title ?? selectedOption?.description ?? selectedOption?.label"
      aria-haspopup="listbox"
      :aria-expanded="open"
      @click="toggle"
      @keydown="onTriggerKeydown"
    >
      <span class="ui-select-value">{{ selectedOption?.label ?? placeholder }}</span>
      <svg
        class="ui-select-chevron"
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>

    <ul
      v-if="open"
      class="ui-select-menu"
      :class="{ 'is-align-right': align === 'right' }"
      :style="{ minWidth: `${minMenuWidth}px` }"
      role="listbox"
    >
      <li
        v-for="(opt, idx) in options"
        :key="String(opt.value)"
        role="option"
        :aria-selected="opt.value === modelValue"
        class="ui-select-option"
        :class="{ 'is-selected': opt.value === modelValue, 'is-active': idx === activeIdx }"
        :title="opt.description"
        @mouseenter="activeIdx = idx"
        @click="selectOption(opt)"
      >
        <span class="ui-select-opt-text">
          <span class="ui-select-opt-label">{{ opt.label }}</span>
          <span v-if="opt.description" class="ui-select-opt-desc">{{ opt.description }}</span>
        </span>
        <UiIcon v-if="opt.value === modelValue" name="check" :size="13" class="ui-select-check" />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.ui-select {
  position: relative;
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
}
.ui-select.is-block {
  display: flex;
  width: 100%;
}
.ui-select-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-width: 0;
  height: 28px;
  padding: 0 8px 0 10px;
  border-radius: 7px;
  border: 1px solid var(--pg-border);
  background: var(--pg-fill);
  color: var(--pg-text);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  text-align: left;
  cursor: pointer;
  outline: none;
  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    box-shadow 140ms ease;
}
.ui-select.is-sm .ui-select-trigger {
  height: 26px;
  font-size: 11.5px;
  padding: 0 7px 0 9px;
}
.ui-select-trigger:hover:not(:disabled) {
  background: var(--pg-fill-hover);
  border-color: var(--pg-border-strong);
}
.ui-select.is-open .ui-select-trigger,
.ui-select-trigger:focus-visible {
  background: var(--pg-surface-solid);
  border-color: var(--pg-accent);
  box-shadow: 0 0 0 3px var(--pg-accent-soft);
}
.ui-select-trigger:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.ui-select-value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}
.ui-select-chevron {
  flex-shrink: 0;
  color: var(--pg-text-muted);
  transition: transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
}
.ui-select.is-open .ui-select-chevron {
  transform: rotate(180deg);
  color: var(--pg-accent);
}
.ui-select-menu {
  position: absolute;
  top: calc(100% + 5px);
  left: 0;
  z-index: 90;
  list-style: none;
  margin: 0;
  padding: 4px;
  max-height: 280px;
  overflow-y: auto;
  border-radius: 10px;
  border: 1px solid var(--pg-border);
  background: var(--pg-surface-elevated);
  box-shadow: var(--pg-shadow-lg);
  backdrop-filter: blur(18px) saturate(140%);
  color: var(--pg-text);
}
.ui-select-menu.is-align-right {
  left: auto;
  right: 0;
}
.ui-select-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 9px;
  border-radius: 7px;
  cursor: pointer;
  transition:
    background-color 110ms ease,
    color 110ms ease;
}
.ui-select-option.is-active {
  background: var(--pg-fill);
}
.ui-select-option.is-selected {
  background: var(--pg-accent-soft);
  color: var(--pg-accent);
}
.ui-select-option.is-selected.is-active {
  background: var(--pg-accent-soft);
}
.ui-select-opt-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.ui-select-opt-label {
  font-size: 12px;
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
}
.ui-select-option.is-selected .ui-select-opt-label {
  font-weight: 600;
}
.ui-select-opt-desc {
  font-size: 11px;
  line-height: 1.35;
  color: var(--pg-text-muted);
  white-space: normal;
}
.ui-select-check {
  flex-shrink: 0;
  color: var(--pg-accent);
}
@media (prefers-reduced-motion: reduce) {
  .ui-select-trigger,
  .ui-select-chevron,
  .ui-select-option {
    transition: none;
  }
}
</style>
