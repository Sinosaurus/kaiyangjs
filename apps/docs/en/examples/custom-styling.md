# Custom Node, Group & Edge Styling

**Use Case**: Customize individual nodes, groups, or backbone edges via `style.setOverride`, reusable `styles.classes`, and runtime custom themes with auto-contrast protection.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="CustomStylingCanvasDemo.vue" title="custom-styling (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="CustomStylingDemo.vue"
  title="Node / Group / Edge Overrides and Custom Theme Switching"
  description="Modify selected node, group, or edge styles live and switch to a custom dark ocean theme; all changes support undo."
/>

## Key Highlights

- **Per-Element Overrides**: `style.setOverride` supports `fill`, `stroke`, `strokeWidth`, `textColor`, `iconTint`, `primitive.<id>.*`, `edgeColor`, `edgeWidth`, `edgeDash`, and arrows.
- **Style Classes**: Abstract shared styles into `styles.classes` and assign via `style.assignClass`.
- **Custom Themes**: Register via `engine.theme.register()` with `overridePolicy: 'auto-contrast'`.

See [Styling, Encodings & Themes](/en/guide/essentials/styling-and-theme) for the full property table.
