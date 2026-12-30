import { describe, expect, it } from 'vitest';
import { createI18nProvider, createTopoEngine, createTopologyDiffPlugin, diffDocuments } from '../index';

describe('TopologyDiff & createTopologyDiffPlugin (拓扑差异对比插件)', () => {
  it('能精确识别节点、边与分组的增删改及坐标偏移，并支持忽略指定属性键', () => {
    const engine = createTopoEngine({ id: 'diff-base' });
    const viewKey = engine.getDocument().activeView;
    engine.transaction('seed', (apply) => {
      apply({
        op: 'group.add',
        group: {
          id: 'g1',
          parentId: null,
          label: 'Zone A',
          type: 'group',
          attrs: {},
          expandPolicy: { mode: 'manual', expandPx: 140, collapsePx: 80, manualStickiness: 'session' },
          aggregateEdges: 'none',
          emptyPolicy: 'keep',
        },
      });
      apply({
        op: 'node.add',
        node: { id: 'n1', type: 'box', label: 'A', groupId: 'g1', attrs: { status: 'ok', ts: 1 } },
      });
      apply({ op: 'node.add', node: { id: 'n2', type: 'box', label: 'B', groupId: null, attrs: { status: 'ok' } } });
      apply({
        op: 'edge.add',
        edge: { id: 'e1', type: 'link', source: 'n1', target: 'n2', directed: true, label: 'L1', attrs: {} },
      });
      apply({ op: 'position.set', view: viewKey, id: 'n1', value: [100, 100] });
      apply({ op: 'position.set', view: viewKey, id: 'n2', value: [300, 100] });
    });

    const baseDoc = engine.serialize();

    engine.transaction('mutate', (apply) => {
      apply({ op: 'node.update', id: 'n1', patch: { attrs: { status: 'critical', ts: 2 } } });
      apply({ op: 'node.remove', id: 'n2' });
      apply({ op: 'edge.remove', id: 'e1' });
      apply({ op: 'node.add', node: { id: 'n3', type: 'box', label: 'C', groupId: null, attrs: {} } });
      apply({ op: 'position.set', view: viewKey, id: 'n3', value: [420, 180] });
    });

    const targetDoc = engine.serialize();
    const diff = diffDocuments(baseDoc, targetDoc, { ignoreAttrKeys: ['ts'] });

    expect(diff.summary.addedNodes).toBe(1);
    expect(diff.summary.removedNodes).toBe(1);
    expect(diff.summary.modifiedNodes).toBe(1);
    expect(diff.summary.removedEdges).toBe(1);
    expect(diff.nodeStatusById.get('n3')).toBe('added');
    expect(diff.nodeStatusById.get('n2')).toBe('removed');
    expect(diff.nodeStatusById.get('n1')).toBe('modified');

    const modN1 = diff.nodes.find((n) => n.id === 'n1')!;
    expect(modN1.changedFields).toEqual(['attrs.status']);
    const remN2 = diff.nodes.find((n) => n.id === 'n2')!;
    expect(remN2.beforePosition).toEqual([300, 100]);

    engine.dispose();
  });

  it('通过标准微内核插件注册 diff.compare / diff.clear 命令与 afterNodes 渲染图层', () => {
    const engine = createTopoEngine({
      id: 'diff-plugin-1',
      plugins: [createTopologyDiffPlugin()],
    });
    const viewKey = engine.getDocument().activeView;

    engine.transaction('v1', (apply) => {
      apply({ op: 'node.add', node: { id: 'a', type: 'box', label: 'A', groupId: null, attrs: {} } });
      apply({ op: 'position.set', view: viewKey, id: 'a', value: [50, 50] });
    });
    const snap1 = engine.serialize();

    engine.transaction('v2', (apply) => {
      apply({ op: 'node.remove', id: 'a' });
      apply({ op: 'node.add', node: { id: 'b', type: 'box', label: 'B', groupId: null, attrs: {} } });
      apply({ op: 'position.set', view: viewKey, id: 'b', value: [200, 80] });
    });

    const res = engine.plugins.executeCommand<{ baseDoc: typeof snap1 }, ReturnType<typeof diffDocuments>>(
      'diff.compare',
      { baseDoc: snap1 }
    );
    expect(res.summary.addedNodes).toBe(1);
    expect(res.summary.removedNodes).toBe(1);

    const layers = engine.plugins.getRenderLayers('afterNodes');
    expect(layers.some((l) => l.id === 'topology-diff-overlay')).toBe(true);

    const drawnTags: string[] = [];
    const mockCtx = {
      save() {},
      restore() {},
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: '',
      setLineDash() {},
      strokeRect() {},
      fillRect() {},
      fillText(text: string) {
        drawnTags.push(text);
      },
    };
    const vp = engine.viewport.getState();
    const frame = {
      tx: -vp.x * vp.zoom,
      ty: -vp.y * vp.zoom,
      zoom: vp.zoom,
      dpr: 1,
      width: 800,
      height: 600,
      phase: 0,
    };

    layers.find((l) => l.id === 'topology-diff-overlay')!.render(mockCtx, frame);
    expect(drawnTags.sort()).toEqual(['+', '-']);

    engine.plugins.executeCommand('diff.clear', undefined);
    drawnTags.length = 0;
    layers.find((l) => l.id === 'topology-diff-overlay')!.render(mockCtx, frame);
    expect(drawnTags).toHaveLength(0);

    engine.dispose();
  });

  it('能检测 styles.overrides 样式变化、节点位移前后坐标、删除边端点坐标，并注册 afterEdges 连线差异层', () => {
    const engine = createTopoEngine({
      id: 'diff-enhanced-1',
      plugins: [createTopologyDiffPlugin()],
    });
    const viewKey = engine.getDocument().activeView;

    engine.transaction('seed', (apply) => {
      apply({ op: 'node.add', node: { id: 'n1', type: 'icon-label-below', label: 'SW1', groupId: null, attrs: {} } });
      apply({ op: 'node.add', node: { id: 'n2', type: 'box', label: 'DB1', groupId: null, attrs: {} } });
      apply({
        op: 'edge.add',
        edge: { id: 'e1', type: 'link', source: 'n1', target: 'n2', directed: true, label: 'L1', attrs: {} },
      });
      apply({ op: 'position.set', view: viewKey, id: 'n1', value: [100, 100] });
      apply({ op: 'position.set', view: viewKey, id: 'n2', value: [300, 100] });
    });
    const baseDoc = engine.serialize();

    engine.execute('style.setOverride', { ids: ['n1'], props: { fill: { literal: '#DC2626' } }, merge: true });
    engine.transaction('move-and-drop-edge', (apply) => {
      apply({ op: 'position.set', view: viewKey, id: 'n1', value: [180, 160] });
      apply({ op: 'edge.remove', id: 'e1' });
    });

    const diff = engine.plugins.executeCommand<{ baseDoc: typeof baseDoc }, ReturnType<typeof diffDocuments>>(
      'diff.compare',
      { baseDoc }
    );
    const modN1 = diff.nodes.find((n) => n.id === 'n1')!;
    expect(modN1.status).toBe('modified');
    expect(modN1.changedFields).toContain('position');
    expect(modN1.changedFields).toContain('style.fill');
    expect(modN1.beforePosition).toEqual([100, 100]);
    expect(modN1.afterPosition).toEqual([180, 160]);
    expect(modN1.afterStyle?.fill).toEqual({ literal: '#DC2626' });

    const remE1 = diff.edges.find((e) => e.id === 'e1')!;
    expect(remE1.status).toBe('removed');
    expect(remE1.beforeSourcePosition).toEqual([100, 100]);
    expect(remE1.beforeTargetPosition).toEqual([300, 100]);

    const edgeLayers = engine.plugins.getRenderLayers('afterEdges');
    expect(edgeLayers.some((l) => l.id === 'topology-diff-edges')).toBe(true);

    engine.dispose();
  });

  it('支持从主题/自定义 colors 读取颜色并跟随 i18n 多语言切换标签', () => {
    const i18n = createI18nProvider('en-US');
    const engine = createTopoEngine({
      id: 'diff-theme-i18n',
      plugins: [
        createTopologyDiffPlugin({
          t: (key, params) => i18n.t(key, params),
          colors: {
            modified: { stroke: '#7C3AED', badgeBg: '#6D28D9', pillBg: '#EDE9FE', pillText: '#4C1D95' },
          },
        }),
      ],
    });
    const viewKey = engine.getDocument().activeView;
    engine.transaction('seed', (apply) => {
      apply({ op: 'node.add', node: { id: 'n1', type: 'box', label: 'A', groupId: null, attrs: {} } });
      apply({ op: 'position.set', view: viewKey, id: 'n1', value: [100, 100] });
    });
    const baseDoc = engine.serialize();
    engine.transaction('move', (apply) => {
      apply({ op: 'position.set', view: viewKey, id: 'n1', value: [200, 100] });
    });
    engine.plugins.executeCommand('diff.compare', { baseDoc });

    const strokes: string[] = [];
    const texts: string[] = [];
    const mockCtx = {
      save() {},
      restore() {},
      set strokeStyle(v: string) {
        strokes.push(v);
      },
      get strokeStyle() {
        return strokes[strokes.length - 1] ?? '';
      },
      fillStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: '',
      setLineDash() {},
      strokeRect() {},
      fillRect() {},
      measureText(t: string) {
        return { width: t.length * 7 };
      },
      fillText(t: string) {
        texts.push(t);
      },
    };
    const layer = engine.plugins.getRenderLayers('afterNodes').find((l) => l.id === 'topology-diff-overlay')!;
    const frame = { tx: 0, ty: 0, zoom: 1, dpr: 1, width: 800, height: 600, phase: 0 };

    layer.render(mockCtx, frame);
    expect(strokes).toContain('#7C3AED');
    expect(texts).toContain('Pos');

    texts.length = 0;
    i18n.setLocale('zh-CN');
    layer.render(mockCtx, frame);
    expect(texts).toContain('位置');

    engine.dispose();
  });
});
