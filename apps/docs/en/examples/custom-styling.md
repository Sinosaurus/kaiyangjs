# Custom Node, Group & Edge Styling

**Use Case**: Customize individual nodes, groups, or backbone edges via `style.setOverride`, reusable `styles.classes`, and runtime custom themes with auto-contrast protection.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="CustomStylingCanvasDemo.vue" title="custom-styling (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="CustomStylingDemo.vue"
  title="Node / Group / Edge Overrides and Custom Theme Switching"
  description="Modify selected node, group, or edge styles live and switch to a custom dark ocean theme; all changes support undo."
/>
:::

## Key Highlights

- **Per-Element Overrides**: `style.setOverride` supports `fill`, `stroke`, `strokeWidth`, `textColor`, `iconTint`, `primitive.<id>.*`, `edgeColor`, `edgeWidth`, `edgeDash`, and arrows.
- **Style Classes**: Abstract shared styles into `styles.classes` and assign via `style.assignClass`.
- **Custom Themes**: Register via `engine.theme.register()` with `overridePolicy: 'auto-contrast'`.

See [Styling, Encodings & Themes](/en/guide/essentials/styling-and-theme) for the full property table.
