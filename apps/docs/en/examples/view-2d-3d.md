# 2D / 2.5D Isometric View

**Use Case**: Smoothly toggle between flat **2D** and isometric **2.5D** views for NOC screens, layered network overviews, and cross-group link inspection while preserving crisp billboard text, flying arcs, and accurate hit-testing.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo
  vue="View25DCanvasDemo.vue"
  title="2D / 2.5D Isometric View (Canvas Runtime)"
  description="Zero @kaiyangjs/vue dependency: toggle 2D and 2.5D modes and tune pitch, yaw, elevation, and arc lift via createTopoCanvas."
/>

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="View25DDemo.vue"
  title="2D / 2.5D Isometric View"
  description="Toggle 2D and 2.5D modes to preview smooth transitions, and drag sliders to adjust pitch, yaw, elevation, arc lift, and billboarding."
/>
:::

## Key Highlights

- **Pure-Math Projection**: Projection matrices, unprojection, and `computeProjectedFitCamera` live in `@kaiyangjs/scene`.
- **Layered Depth**: Extruded group/zone slabs, floating node shadows, and lifted 3D flying arcs.
- **Billboard Mode (`billboardNodes`)**: Keeps node cards facing the screen plane for crisp text.
- **Dual-Mode Dispatch**: Automatically switches to high-precision Canvas2D in 2.5D and restores WebGL2 in 2D.
