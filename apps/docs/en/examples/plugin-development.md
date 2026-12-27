# Microkernel Plugin Development

Demonstrates writing a `TopoPluginDefinition` that registers custom SVG icons, node templates, render layers, commands, validators, and context menu items with automatic rollback on setup failure.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="PluginDevelopmentCanvasDemo.vue" title="plugin-development (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="PluginDevelopmentDemo.vue"
  title="Custom Microkernel Plugin with 6 Extension Points"
  description="Toggle custom SLA render layers and invoke plugin-registered commands directly on the live canvas."
/>
