# AI Agent DAG Workflow (Showcase)

End-to-end AI agent pipeline orchestration combining multi-branch Dagre `LR/TB` layout, animated `flowAnimation` execution steps, and `focusMode` path isolation.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="ShowcaseDagWorkflowCanvasDemo.vue" title="showcase-dag-workflow (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="ShowcaseDagWorkflowDemo.vue"
  title="AI Agent DAG Workflow Orchestration"
  description="Step through multi-branch agent execution, toggle LR/TB direction, and inspect active paths with focusMode."
/>
:::
