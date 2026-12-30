import { computed, onBeforeUnmount, onMounted, ref, type Ref, type ShallowRef } from 'vue';
import type { BuiltinLocaleId, ElementId, TopoEngineInstance } from '@kaiyangjs/core';
import type { TopoViewExposed } from '../types';
import { createShellText } from '../shell-i18n';
import type { RailGroupItem } from '../components/AdminLeftRail.vue';
import type { DisplayAlertNode } from '../components/DisplayShell.vue';

export type ShellMode = 'admin' | 'display';

export interface UseShellModeOptions {
  engineInstance: ShallowRef<TopoEngineInstance | null>;
  topoViewRef: Ref<TopoViewExposed | null>;
  selectedIds: ShallowRef<readonly ElementId[]>;
  revisionTick: Ref<number>;
  liveTelemetryVersion: Ref<number>;
  themeId: Ref<'dark' | 'light'>;
  locale: Ref<BuiltinLocaleId>;
  openMenu: Ref<unknown>;
  flashToast: (msg: string) => void;
}

function resolveInitialShellMode(): ShellMode {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('shell')?.trim().toLowerCase();
    if (param === 'display' || param === 'big' || param === 'wall') return 'display';
  }
  return 'admin';
}

export function useShellMode(opts: UseShellModeOptions) {
  const initialMode = resolveInitialShellMode();
  const shellMode = ref<ShellMode>(initialMode);
  const showLeftRail = ref(typeof window === 'undefined' ? true : window.innerWidth >= 1240);
  const displayConsoleOpen = ref(false);
  const displayDockIdle = ref(false);
  const touring = ref(false);

  let savedAdminTheme: 'dark' | 'light' = opts.themeId.value;
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  let tourTimer: ReturnType<typeof setInterval> | null = null;
  let tourCursor = 0;
  let alertCursor = 0;

  if (initialMode === 'display') {
    savedAdminTheme = opts.themeId.value;
    opts.themeId.value = 'dark';
  }

  const st = computed(() => createShellText(opts.locale.value));

  const railGroups = computed<RailGroupItem[]>(() => {
    void opts.revisionTick.value;
    const eng = opts.engineInstance.value;
    if (!eng) return [];
    const doc = eng.getDocument();
    const counts = new Map<string, number>();
    for (const n of doc.graph.nodes) {
      if (n.groupId) counts.set(n.groupId, (counts.get(n.groupId) ?? 0) + 1);
    }
    return doc.groups.map((g) => ({
      id: g.id,
      label: g.label || g.id,
      count: counts.get(g.id) ?? 0,
    }));
  });

  const displayAlertNodes = computed<DisplayAlertNode[]>(() => {
    void opts.revisionTick.value;
    void opts.liveTelemetryVersion.value;
    const eng = opts.engineInstance.value;
    if (!eng) return [];
    const items: DisplayAlertNode[] = [];
    for (const n of eng.getDocument().graph.nodes) {
      const attrs = (eng.liveMetrics.hasData() ? eng.liveMetrics.resolveNodeAttrs(n) : n.attrs) as Record<
        string,
        unknown
      >;
      const status = String(attrs?.status ?? '').toLowerCase();
      const sev = String(attrs?.severity ?? '').toLowerCase();
      const alarmFlag = attrs?.alarm === true || Number(attrs?.alarmCount ?? 0) > 0;
      const isCritical = status === 'down' || status === 'error' || status === 'critical' || sev === 'critical';
      const isWarn = status === 'warn' || status === 'warning' || status === 'degraded' || sev === 'warning';
      if (isCritical || isWarn || alarmFlag) {
        const cpu = attrs?.cpu !== undefined ? `CPU ${attrs.cpu}%` : '';
        const detail = [sev || status || 'alarm', cpu].filter(Boolean).join(' · ');
        items.push({
          id: n.id,
          label: n.label || n.id,
          severity: isCritical ? 'critical' : 'warn',
          detail,
        });
      }
    }
    return items;
  });

  function clearIdleTimer() {
    if (idleTimer !== null) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  }

  function scheduleIdleFade() {
    clearIdleTimer();
    displayDockIdle.value = false;
    if (shellMode.value !== 'display' || displayConsoleOpen.value) return;
    idleTimer = setTimeout(() => {
      if (shellMode.value === 'display' && !displayConsoleOpen.value) {
        displayDockIdle.value = true;
      }
    }, 3600);
  }

  function stopTour() {
    if (tourTimer !== null) {
      clearInterval(tourTimer);
      tourTimer = null;
    }
    touring.value = false;
  }

  function enterDisplayMode() {
    if (shellMode.value === 'display') return;
    savedAdminTheme = opts.themeId.value;
    opts.openMenu.value = null;
    shellMode.value = 'display';
    opts.themeId.value = 'dark';
    displayConsoleOpen.value = false;
    scheduleIdleFade();
    opts.flashToast(opts.locale.value === 'en-US' ? 'Entered Big-Screen Display mode' : '已切换至可视化大屏模式');
  }

  function exitDisplayMode() {
    if (shellMode.value === 'admin') return;
    stopTour();
    clearIdleTimer();
    displayDockIdle.value = false;
    displayConsoleOpen.value = false;
    shellMode.value = 'admin';
    opts.themeId.value = savedAdminTheme;
    opts.flashToast(opts.locale.value === 'en-US' ? 'Returned to Admin Workbench' : '已返回中后端管理台模式');
  }

  function toggleShellMode() {
    if (shellMode.value === 'display') exitDisplayMode();
    else enterDisplayMode();
  }

  function focusDisplayNode(id: ElementId) {
    opts.topoViewRef.value?.exitDrillDown?.();
    opts.selectedIds.value = [id];
    opts.topoViewRef.value?.focusNode?.(id, 1.15, { animate: true, durationMs: 380 });
    scheduleIdleFade();
  }

  function focusNextDisplayAlert() {
    const list = displayAlertNodes.value;
    if (list.length === 0) {
      opts.flashToast(st.value('alertEmpty'));
      return;
    }
    const idx = alertCursor % list.length;
    const item = list[idx]!;
    alertCursor = (idx + 1) % list.length;
    focusDisplayNode(item.id);
    opts.flashToast(`告警焦点 (${idx + 1}/${list.length})：${item.label}`);
  }

  function focusRailGroup(id: ElementId) {
    const eng = opts.engineInstance.value;
    if (!eng) return;
    const member = eng.getDocument().graph.nodes.find((n) => n.groupId === id);
    opts.selectedIds.value = [id];
    if (member) {
      opts.topoViewRef.value?.focusNode?.(member.id, 1.0, { animate: true, durationMs: 340 });
    }
  }

  function stepTour() {
    const alerts = displayAlertNodes.value;
    if (alerts.length > 0 && tourCursor % 2 === 0) {
      const target = alerts[Math.floor(tourCursor / 2) % alerts.length]!;
      focusDisplayNode(target.id);
    } else if (railGroups.value.length > 0) {
      const grp = railGroups.value[tourCursor % railGroups.value.length]!;
      focusRailGroup(grp.id);
    } else {
      opts.topoViewRef.value?.fitView?.({ animate: true, durationMs: 420 });
    }
    tourCursor += 1;
  }

  function toggleTour() {
    if (touring.value) {
      stopTour();
      opts.flashToast(opts.locale.value === 'en-US' ? 'Auto tour paused' : '已暂停自动巡检');
      return;
    }
    touring.value = true;
    stepTour();
    tourTimer = setInterval(stepTour, 3200);
    opts.flashToast(opts.locale.value === 'en-US' ? 'Auto tour started' : '已开启自动巡检');
  }

  function onGlobalKeydown(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
      e.preventDefault();
      toggleShellMode();
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', onGlobalKeydown);
    if (shellMode.value === 'display') scheduleIdleFade();
  });

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', onGlobalKeydown);
    stopTour();
    clearIdleTimer();
  });

  return {
    shellMode,
    showLeftRail,
    displayConsoleOpen,
    displayDockIdle,
    touring,
    railGroups,
    displayAlertNodes,
    st,
    enterDisplayMode,
    exitDisplayMode,
    toggleShellMode,
    scheduleIdleFade,
    focusDisplayNode,
    focusNextDisplayAlert,
    focusRailGroup,
    toggleTour,
  };
}
