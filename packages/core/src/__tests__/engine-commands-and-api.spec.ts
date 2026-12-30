import { describe, expect, it, vi } from 'vitest';
import { createTopoEngine, EventBus, VIEW_KEY_NONE, type TopoDocument } from '../index';
import { createEmptyDocument, deepMergeAttrs } from '../engine-defaults';

function makeDoc(): TopoDocument {
  const doc = createEmptyDocument();
  doc.graph.nodes = [
    { id: 'n1', type: 'router', label: 'R1', groupId: null, attrs: { status: 'normal' } },
    { id: 'n2', type: 'switch', label: 'S1', groupId: null, attrs: { status: 'warning' } },
    { id: 'n3', type: 'server', label: 'Srv1', groupId: 'g1', attrs: {} },
  ];
  doc.graph.edges = [{ id: 'e1', type: 'fiber', source: 'n1', target: 'n2', directed: true, attrs: {} }];
  doc.groups = [
    {
      id: 'g1',
      type: 'zone-group',
      label: 'G1',
      parentId: null,
      attrs: {},
      expandPolicy: { mode: 'auto', collapsePx: 24, expandPx: 48, manualStickiness: 'session' },
      aggregateEdges: 'none',
      emptyPolicy: 'keep',
    },
    {
      id: 'g2',
      type: 'zone-group',
      label: 'G2',
      parentId: null,
      attrs: {},
      expandPolicy: { mode: 'auto', collapsePx: 24, expandPx: 48, manualStickiness: 'session' },
      aggregateEdges: 'none',
      emptyPolicy: 'keep',
    },
  ];
  const view = doc.views[VIEW_KEY_NONE]!;
  view.positions = { n1: [0, 0], n2: [200, 0], n3: [100, 120] };
  view.groupFrames = {
    g1: { manualSize: { width: 180, height: 120 }, locked: false },
    g2: { manualSize: { width: 180, height: 120 }, locked: false },
  };
  view.groupUi = {
    g1: { state: 'expanded' },
    g2: { state: 'expanded' },
  };
  doc.styles.classes = [
    {
      id: 'highlight',
      name: 'Highlight',
      appliesTo: ['node'],
      props: { stroke: { literal: '#ff5500' }, strokeWidth: { literal: 3 } },
    },
  ];
  return doc;
}

describe('Engine Commands, APIs, EventBus & deepMergeAttrs', () => {
  it('executes node.setPosition, node.pin, edge.setRoute, edge.reconnect', () => {
    const engine = createTopoEngine();
    engine.load(makeDoc());

    engine.execute('node.setPosition', { positions: [{ id: 'n1', value: [50, 60] }] });
    expect(engine.getDocument().views[VIEW_KEY_NONE]!.positions.n1).toEqual([50, 60]);

    engine.execute('node.pin', { ids: ['n1'], pin: { kind: 'hard', source: 'user' } });
    expect(engine.getDocument().views[VIEW_KEY_NONE]!.pinned.n1?.kind).toBe('hard');

    engine.execute('edge.setRoute', {
      edgeId: 'e1',
      route: { mode: 'manual-bends', bends: [{ t: 0.5, n: 20, smooth: true }] },
    });
    expect(engine.getDocument().views[VIEW_KEY_NONE]!.edgeRoutes?.e1?.mode).toBe('manual-bends');

    engine.execute('edge.reconnect', { edgeId: 'e1', end: 'target', nodeId: 'n3' });
    expect(engine.state.getEdge('e1')?.target).toBe('n3');

    engine.history.undo();
    expect(engine.state.getEdge('e1')?.target).toBe('n2');
  });

  it('executes group.addMembers, group.removeMembers, group.reparent, group.toggle, group.dissolve', () => {
    const engine = createTopoEngine();
    engine.load(makeDoc());

    engine.execute('group.addMembers', { groupId: 'g1', members: ['n2'] });
    expect(engine.state.getNode('n2')?.groupId).toBe('g1');

    engine.execute('group.removeMembers', { groupId: 'g1', members: ['n2'] });
    expect(engine.state.getNode('n2')?.groupId).toBeNull();

    engine.execute('group.reparent', { groupId: 'g1', parentId: 'g2' });
    expect(engine.state.getGroup('g1')?.parentId).toBe('g2');

    engine.execute('group.toggle', { groupId: 'g2', state: 'collapsed' });
    expect(engine.groups.getCollapsedIds().has('g2')).toBe(true);

    engine.execute('group.toggle', { groupId: 'g2', state: 'expanded' });
    expect(engine.groups.getCollapsedIds().has('g2')).toBe(false);

    engine.execute('group.dissolve', { groupId: 'g1', keepChildren: true });
    expect(engine.state.getGroup('g1')).toBeUndefined();
    expect(engine.state.getNode('n3')?.groupId).toBe('g2');
  });

  it('executes style.setOverride, style.assignClass, zone.setFrame, filter.set, theme.set', () => {
    const engine = createTopoEngine();
    engine.load(makeDoc());

    engine.execute('style.setOverride', {
      ids: ['n1'],
      props: { fill: { literal: '#112233' } },
      merge: true,
    });
    expect(engine.getDocument().styles.overrides.n1?.fill).toEqual({ literal: '#112233' });

    engine.execute('style.assignClass', {
      ids: ['n1'],
      classId: 'highlight',
      mode: 'add',
    });
    expect(engine.getDocument().styles.classAssignments.n1).toContain('highlight');

    engine.execute('style.assignClass', {
      ids: ['n1'],
      classId: 'highlight',
      mode: 'remove',
    });
    expect(engine.getDocument().styles.classAssignments.n1 ?? []).not.toContain('highlight');

    engine.execute('zone.setFrame', {
      zoneKey: 'prod',
      frame: { x: 0, y: 0, width: 300, height: 200 },
      locked: true,
    });
    expect(engine.getDocument().views[VIEW_KEY_NONE]!.zoneFrames?.prod?.locked).toBe(true);

    engine.execute('filter.set', {
      clauses: [
        { id: 'c1', label: 'Normal', enabled: true, expr: { op: 'eq', path: 'attrs.status', value: 'normal' } },
      ],
      mode: 'dim',
      edgePolicy: 'hide-if-any-end-hidden',
      keepNeighbors: 0,
    });
    expect(engine.getDocument().filters?.mode).toBe('dim');

    engine.execute('theme.set', { themeId: 'light' });
    expect(engine.getDocument().theme.themeId).toBe('light');
  });

  it('supports selection, viewport, readonly, theme register/apply, groups.syncZoomCollapse, and dispose', () => {
    const engine = createTopoEngine();
    engine.load(makeDoc());

    engine.selection.set(['n1', 'n2']);
    expect(engine.selection.getIds()).toEqual(['n1', 'n2']);
    engine.selection.clear();
    expect(engine.selection.getIds()).toEqual([]);

    engine.viewport.setState({ x: 10, y: 20, zoom: 1.5 });
    expect(engine.viewport.getState()).toMatchObject({ x: 10, y: 20, zoom: 1.5 });

    engine.groups.syncZoomCollapse(0.2, new Map([['g1', 10]]));
    expect(['expanded', 'collapsed', 'zoom-collapsed', 'manual-collapsed']).toContain(
      engine.groups.getPhase('g1').phase
    );

    engine.setReadonly(true);
    expect(engine.isReadonly()).toBe(true);
    expect(() => engine.execute('node.move', { ids: ['n1'], delta: { x: 10, y: 10 } })).toThrow(/E_COMMAND_VETOED/);
    engine.setReadonly(false);

    engine.theme.register({
      id: 'custom-slate',
      name: 'Slate',
      colorScheme: 'dark',
      primitives: { bg: '#101418', fg: '#f0f4f8' },
      semantic: { 'color.canvas.bg': { ref: 'bg' }, 'color.text.primary': { ref: 'fg' } },
    });
    const applied = engine.theme.apply('custom-slate');
    expect(applied.id).toBe('custom-slate');
    expect(engine.theme.getCurrent().id).toBe('custom-slate');

    engine.dispose();
  });

  it('EventBus supports on, dispose, and emit', () => {
    const bus = new EventBus<{ ping: { n: number } }>();
    const onFn = vi.fn();

    const d = bus.on('ping', onFn);
    bus.emit('ping', { n: 1 });
    bus.emit('ping', { n: 2 });
    expect(onFn).toHaveBeenCalledTimes(2);

    d.dispose();
    bus.emit('ping', { n: 3 });
    expect(onFn).toHaveBeenCalledTimes(2);
  });

  it('deepMergeAttrs recursively merges plain objects and replaces arrays/primitives', () => {
    const merged = deepMergeAttrs(
      { nested: { a: 1, b: 2 }, tags: ['old'], keep: true },
      { nested: { b: 20, c: 3 }, tags: ['new'] }
    );
    expect(merged).toEqual({
      nested: { a: 1, b: 20, c: 3 },
      tags: ['new'],
      keep: true,
    });
  });

  it('graph.applyPatch atomically appends groups, nodes, edges, positions, and groupFrames without disturbing existing layout', () => {
    const engine = createTopoEngine();
    engine.execute('graph.applyPatch', {
      upsertNodes: [
        { id: 'base-a', type: 'device', label: 'Base A', groupId: null, attrs: {} },
        { id: 'base-b', type: 'device', label: 'Base B', groupId: null, attrs: {} },
      ],
      positions: { 'base-a': [100, 120], 'base-b': [320, 120] },
      attrsMerge: 'deep-merge',
      cascade: 'remove-edges',
    });

    // 增量追加分组 + 节点 + 连线 + 坐标（单次事务，原有节点 0 位移）
    engine.execute('graph.applyPatch', {
      upsertGroups: [
        {
          id: 'grp-inc',
          parentId: null,
          label: 'Incremental Zone',
          type: 'default-group',
          attrs: { headerFill: '#1e3a8a', bodyFill: '#eff6ff' },
          expandPolicy: { mode: 'manual', expandPx: 480, collapsePx: 320, manualStickiness: 'ancestor-collapse' },
          aggregateEdges: 'merge-by-type',
          emptyPolicy: 'keep',
        },
      ],
      upsertNodes: [{ id: 'inc-1', type: 'device', label: 'Inc 1', groupId: 'grp-inc', attrs: {} }],
      upsertEdges: [{ id: 'e-inc', type: 'link', source: 'base-a', target: 'inc-1', directed: true, attrs: {} }],
      positions: { 'inc-1': [540, 260] },
      groupFrames: { 'grp-inc': { manualSize: { width: 220, height: 140 } } },
      attrsMerge: 'deep-merge',
      cascade: 'remove-edges',
    });

    const doc = engine.getDocument();
    const view = doc.views[doc.activeView]!;
    expect(view.positions['base-a']).toEqual([100, 120]);
    expect(view.positions['base-b']).toEqual([320, 120]);
    expect(view.positions['inc-1']).toEqual([540, 260]);
    expect(view.groupFrames?.['grp-inc']?.manualSize).toEqual({ width: 220, height: 140 });
    expect(engine.state.getGroup('grp-inc')?.attrs).toEqual({ headerFill: '#1e3a8a', bodyFill: '#eff6ff' });
    expect(engine.state.getNode('inc-1')?.groupId).toBe('grp-inc');
    expect(engine.state.getEdge('e-inc')?.target).toBe('inc-1');
    expect(engine.groups.getPhase('grp-inc').phase).toBe('expanded');

    // 移除分组且默认 keepGroupChildren=true：子节点保留并提升至父级
    engine.execute('graph.applyPatch', {
      removeGroups: ['grp-inc'],
      attrsMerge: 'deep-merge',
      cascade: 'remove-edges',
    });
    expect(engine.state.getGroup('grp-inc')).toBeUndefined();
    expect(engine.state.getNode('inc-1')?.groupId).toBeNull();

    // 支持一次撤销恢复整个移除操作
    engine.history.undo();
    expect(engine.state.getGroup('grp-inc')?.label).toBe('Incremental Zone');
    expect(engine.state.getNode('inc-1')?.groupId).toBe('grp-inc');

    engine.dispose();
  });

  it('graph.applyPatch runs removeEdges before removeNodes, rejects group cycles/dangling edges, and undo syncs persistent groupRuntime', () => {
    const engine = createTopoEngine();
    engine.execute('graph.applyPatch', {
      upsertNodes: [
        { id: 'n1', type: 'device', label: 'N1', groupId: null, attrs: {} },
        { id: 'n2', type: 'device', label: 'N2', groupId: null, attrs: {} },
      ],
      upsertEdges: [{ id: 'e12', type: 'link', source: 'n1', target: 'n2', directed: true, attrs: {} }],
      attrsMerge: 'deep-merge',
      cascade: 'reject',
    });

    // removeEdges 优先于 removeNodes：同时移除边与节点在 cascade='reject' 下不应误抛
    engine.execute('graph.applyPatch', {
      removeNodes: ['n2'],
      removeEdges: ['e12'],
      attrsMerge: 'deep-merge',
      cascade: 'reject',
    });
    expect(engine.state.getNode('n2')).toBeUndefined();
    expect(engine.state.getEdge('e12')).toBeUndefined();

    // 同批次互指成环分组应被事务回滚拒绝
    expect(() =>
      engine.execute('graph.applyPatch', {
        upsertGroups: [
          {
            id: 'ga',
            parentId: 'gb',
            label: 'GA',
            type: 'default-group',
            attrs: {},
            expandPolicy: { mode: 'manual', expandPx: 480, collapsePx: 320, manualStickiness: 'persistent' },
            aggregateEdges: 'merge-by-type',
            emptyPolicy: 'keep',
          },
          {
            id: 'gb',
            parentId: 'ga',
            label: 'GB',
            type: 'default-group',
            attrs: {},
            expandPolicy: { mode: 'manual', expandPx: 480, collapsePx: 320, manualStickiness: 'persistent' },
            aggregateEdges: 'merge-by-type',
            emptyPolicy: 'keep',
          },
        ],
        attrsMerge: 'deep-merge',
        cascade: 'remove-edges',
      })
    ).toThrow(/E_SEMANTIC/);
    expect(engine.state.getGroup('ga')).toBeUndefined();

    // 悬空连线应被事务拒绝
    expect(() =>
      engine.execute('graph.applyPatch', {
        upsertEdges: [{ id: 'bad-e', type: 'link', source: 'n1', target: 'missing', directed: true, attrs: {} }],
        attrsMerge: 'deep-merge',
        cascade: 'remove-edges',
      })
    ).toThrow(/E_DANGLING_EDGE/);

    // persistent 分组折叠后 undo 应同步恢复 groupRuntime 与派发 group:phase
    engine.execute('graph.applyPatch', {
      upsertGroups: [
        {
          id: 'g-persist',
          parentId: null,
          label: 'Persist',
          type: 'default-group',
          attrs: {},
          expandPolicy: { mode: 'manual', expandPx: 480, collapsePx: 320, manualStickiness: 'persistent' },
          aggregateEdges: 'merge-by-type',
          emptyPolicy: 'keep',
        },
      ],
      attrsMerge: 'deep-merge',
      cascade: 'remove-edges',
    });
    engine.execute('group.toggle', { groupId: 'g-persist', state: 'collapsed' });
    expect(engine.groups.getPhase('g-persist').phase).toBe('collapsed');
    engine.history.undo();
    expect(engine.groups.getPhase('g-persist').control).toBe('auto');
    engine.history.redo();
    expect(engine.groups.getPhase('g-persist').phase).toBe('collapsed');

    engine.dispose();
  });
});
