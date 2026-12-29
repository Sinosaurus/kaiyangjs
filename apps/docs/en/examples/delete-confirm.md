# Delete Confirmation Dialog

Demonstrates `:confirm-delete` on `<TopoView>` to guard against accidental deletion on `Delete` / `Backspace` or `topoRef.requestDelete(ids?)`.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="DeleteConfirmCanvasDemo.vue" title="delete-confirm (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="DeleteConfirmDemo.vue"
  title="Delete Confirmation Dialog for Nodes and Edges"
  description="Switch between built-in dialog, custom dynamic message, and external async confirmation callback."
/>
:::

## Three Modes

1. **Built-in Dialog**: Pass `:confirm-delete="true"` for automatic element counts, `Esc`/`Enter` support, and light/dark theming.
2. **Custom Config**: Pass `{ title, message, confirmText, cancelText }` where `message` can be a function of `DeleteConfirmPayload`.
3. **External Async Callback**: Pass `(payload) => boolean | Promise<boolean>` to integrate your own UI modal; returning `false` emits `@delete-cancel`.
