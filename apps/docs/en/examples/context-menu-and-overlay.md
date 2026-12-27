# Context Menu, Floating HUD & Minimap

**Use Case**: Full topology workbenches combining a custom `#overlay` toolbar (undo/redo/zoom), a live minimap in the bottom-right corner, and a hit-aware `@contextmenu` menu.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="ContextMenuAndOverlayCanvasDemo.vue" title="context-menu-and-overlay (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="ContextMenuOverlayDemo.vue"
  title="Context-Sensitive Menu + #overlay Toolbar + Minimap"
  description="Right-click nodes, edges, groups, or empty canvas for tailored menus; click the bottom-right minimap to jump the viewport."
/>

## Key Highlights

- **Context-Aware Menu**: Inspect `target.kind` (`node` / `edge` / `group` / `canvas`) in `@contextmenu` to show only valid actions.
- **`#overlay` Slot**: Defaults to `pointer-events: none`; enable `pointer-events: auto` on HUD widgets.
- **Zero-DOM Minimap**: Uses `@kaiyangjs/plugin-minimap` (`computeMinimapProjection` & `minimapPointToCamera`).
