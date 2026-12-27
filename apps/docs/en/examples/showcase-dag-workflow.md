# AI Agent DAG Workflow (Showcase)

End-to-end AI agent pipeline orchestration combining multi-branch Dagre `LR/TB` layout, animated `flowAnimation` execution steps, and `focusMode` path isolation.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="ShowcaseDagWorkflowCanvasDemo.vue" title="showcase-dag-workflow (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="ShowcaseDagWorkflowDemo.vue"
  title="AI Agent DAG Workflow Orchestration"
  description="Step through multi-branch agent execution, toggle LR/TB direction, and inspect active paths with focusMode."
/>
