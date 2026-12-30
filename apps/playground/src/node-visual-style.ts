import type { AttrValue, NodeRecord, TopoDocument } from '@kaiyangjs/core';

export interface CircleNodePalette {
  iconName: string;
  iconTint: string;
  shapeFill: string;
  shapeStroke: string;
  badgeFill: string;
}

/**
 * 统一的商务风圆形图标节点配色（与 icon-label-below 模板配套）：
 * 摒弃灰扑扑的 flat #888，改用商务深海蓝 / 石板蓝 / 孔雀青 + 语义健康环 + 柔和外光晕。
 */
export function resolveBusinessCircleStyle(options: {
  devType?: string;
  status?: string;
  severity?: string;
  isHub?: boolean;
  isHotspot?: boolean;
  isExternal?: boolean;
}): CircleNodePalette {
  const devType = String(options.devType ?? '').toLowerCase();
  const status = String(options.status ?? '').toLowerCase();
  const severity = String(options.severity ?? '').toLowerCase();
  const isCritical = status === 'down' || status === 'error' || status === 'critical' || severity === 'critical';
  const isWarn = status === 'warn' || status === 'warning' || status === 'degraded' || severity === 'warning';

  const iconName =
    devType === 'firewall' || devType === 'waf'
      ? 'net-shield'
      : devType === 'database' || devType === 'storage' || devType === 'db'
        ? 'net-db'
        : devType === 'cloud' || devType === 'wan' || options.isExternal
          ? 'net-cloud'
          : devType === 'server' || devType === 'compute'
            ? 'net-server'
            : devType === 'switch'
              ? 'net-switch'
              : 'net-router';

  if (isCritical) {
    return {
      iconName,
      iconTint: '#FFFFFF',
      shapeFill: '#991B1B',
      shapeStroke: '#EF4444',
      badgeFill: '#DC2626',
    };
  }
  if (isWarn) {
    return {
      iconName,
      iconTint: '#FFFFFF',
      shapeFill: '#92400E',
      shapeStroke: '#F59E0B',
      badgeFill: '#D97706',
    };
  }
  if (options.isHub || options.isHotspot) {
    return {
      iconName,
      iconTint: '#FFFFFF',
      shapeFill: '#1E3A8A',
      shapeStroke: '#1D4ED8',
      badgeFill: '#DC2626',
    };
  }
  if (devType === 'firewall' || devType === 'waf') {
    return {
      iconName,
      iconTint: '#FFFFFF',
      shapeFill: '#1E3A5F',
      shapeStroke: '#2563EB',
      badgeFill: '#1D4ED8',
    };
  }
  if (devType === 'cloud' || devType === 'wan' || options.isExternal) {
    return {
      iconName,
      iconTint: '#FFFFFF',
      shapeFill: '#1D4ED8',
      shapeStroke: '#3B82F6',
      badgeFill: '#1E40AF',
    };
  }
  if (devType === 'database' || devType === 'storage' || devType === 'db') {
    return {
      iconName,
      iconTint: '#FFFFFF',
      shapeFill: '#0F4C5C',
      shapeStroke: '#0D9488',
      badgeFill: '#0F766E',
    };
  }
  if (devType === 'server' || devType === 'compute') {
    return {
      iconName,
      iconTint: '#FFFFFF',
      shapeFill: '#243B55',
      shapeStroke: '#0EA5A4',
      badgeFill: '#1D4ED8',
    };
  }
  // switch / router / default
  return {
    iconName,
    iconTint: '#FFFFFF',
    shapeFill: '#2C3E55',
    shapeStroke: '#10B981',
    badgeFill: '#1D4ED8',
  };
}

function buildBadgesForNode(
  node: NodeRecord,
  palette: CircleNodePalette,
  isHub: boolean
): Array<Record<string, AttrValue>> | undefined {
  const existing = Array.isArray(node.attrs?.badges) ? (node.attrs.badges as Array<Record<string, AttrValue>>) : [];
  if (existing.length > 0) return existing;

  const out: Array<Record<string, AttrValue>> = [];
  const alarmCount = Number(node.attrs?.alarmCount ?? 0);
  const badgeText = typeof node.attrs?.badgeText === 'string' ? node.attrs.badgeText : '';
  const alarmImg = typeof node.attrs?.alarmBadgeImage === 'string' ? node.attrs.alarmBadgeImage : '';

  if (alarmCount > 0 || alarmImg) {
    out.push({
      id: 'b-alarm',
      text: alarmCount > 0 ? String(alarmCount) : '',
      ...(alarmImg ? { image: alarmImg } : {}),
      anchor: 'top-right',
      placement: 'border',
      shape: 'circle',
      size: 'md',
      fill: '#DC2626',
      stroke: '#FFFFFF',
      strokeWidth: 1.8,
    });
  } else if (isHub) {
    out.push({
      id: 'b-main',
      text: '主',
      anchor: 'top-right',
      placement: 'border',
      shape: 'circle',
      size: 'md',
      fill: '#DC2626',
      stroke: '#FFFFFF',
      strokeWidth: 1.8,
    });
  }

  if (badgeText) {
    out.push({
      id: 'b-tag',
      text: badgeText,
      anchor: 'top-left',
      placement: 'border',
      shape: 'pill',
      size: 'sm',
      fill: palette.badgeFill,
      stroke: '#FFFFFF',
      strokeWidth: 1.5,
    });
  }

  return out.length > 0 ? out : undefined;
}

/**
 * 将 Playground 演示文档中的 `device-card` 节点统一映射为截图同款的精致圆形图标底标样式 (`icon-label-below`)。
 * 仅在 Playground 应用层转换，保持 `@kaiyangjs/preset-itnet` 包本身完全不变。
 */
export function applyCircularIconNodeStyle(doc: TopoDocument): TopoDocument {
  const nextNodes: NodeRecord[] = doc.graph.nodes.map((node) => {
    if (node.type !== 'device-card') return node;
    const attrs = (node.attrs ?? {}) as Record<string, unknown>;
    const devType = String(attrs.deviceType ?? '');
    const idLower = node.id.toLowerCase();
    const isHub =
      Boolean(attrs.isHub) || idLower.includes('hub') || idLower.includes('core-gw') || idLower.includes('fanout-core');
    const isExternal = idLower.startsWith('ext-') || idLower.includes('cloud') || idLower.includes('wan');

    const palette = resolveBusinessCircleStyle({
      devType,
      status: String(attrs.status ?? ''),
      severity: String(attrs.severity ?? ''),
      isHub,
      isExternal,
    });
    const badges = buildBadgesForNode(node, palette, isHub);

    return {
      ...node,
      type: 'icon-label-below',
      attrs: {
        ...attrs,
        iconName: palette.iconName,
        iconTint: palette.iconTint,
        shapeFill: palette.shapeFill,
        shapeStroke: palette.shapeStroke,
        shapeRadius: 9999,
        ...(badges ? { badges } : {}),
      },
    };
  });

  return {
    ...doc,
    graph: {
      ...doc.graph,
      nodes: nextNodes,
    },
  };
}
