# Microkernel Plugin Development

Demonstrates writing a `TopoPluginDefinition` that registers custom SVG icons, node templates, render layers, commands, validators, and context menu items with automatic rollback on setup failure.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="PluginDevelopmentCanvasDemo.vue" title="plugin-development (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="PluginDevelopmentDemo.vue"
  title="Custom Microkernel Plugin with 6 Extension Points"
  description="Toggle custom SLA render layers and invoke plugin-registered commands directly on the live canvas."
/>
:::
