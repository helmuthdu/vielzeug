---
title: 'Stage: Usage Guide'
description: 'How to drive a @vielzeug/stage layered canvas: layers, transforms, dirty repaints, and export.'
---

[[toc]]

## Basic Usage

```ts
import { createStage } from '@vielzeug/stage';

const stage = createStage(canvas, {
  width: canvas.clientWidth,
  height: canvas.clientHeight,
  dpr: window.devicePixelRatio,
  layers: [
    { id: 'grid', paint: (ctx, { visibleRect }) => drawGrid(ctx, visibleRect) },
    { id: 'scene', paint: (ctx, { visibleRect }) => drawScene(ctx, visibleRect) },
    { id: 'overlay', paint: (ctx) => drawSelection(ctx) },
  ],
});
```

Each layer paints into its own cached backing surface. The stage composites all surfaces onto the visible canvas in registration order whenever a frame is scheduled. Paint callbacks receive a context already transformed by `dpr × matrix`, so they draw in **world units** and can cull against `frame.visibleRect`.

Layers are fixed when the stage is created — the same in both render modes. Hide a layer by returning early from its paint and invalidating it. The stage sizes the canvas backing store; you own the canvas CSS size (set it via CSS or a `ResizeObserver`).

## Driving the Transform

The stage takes a world→screen matrix in CSS pixels (it applies DPR itself). Pair it with an `@vielzeug/atlas` camera:

```ts
import { createCamera } from '@vielzeug/atlas';

const camera = createCamera({ maxZoom: 16, minZoom: 0.05 });
camera.subscribe(() => stage.setTransform(camera.matrix));

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  camera.zoomAt({ x: event.offsetX, y: event.offsetY }, Math.exp(-event.deltaY * 0.0015));
});
```

`setTransform()` invalidates every layer painted in one go — the cached world-space surfaces are no longer valid at the new transform. Compositing stays cheap (one `drawImage` per layer); only the paint callbacks re-run.

For a layer that is costly to paint and depends only on the world, set `onTransform: 'reuse'`. The stage then paints it with a margin around the view and moves that bitmap while the transform changes, so a pan costs one `drawImage`. It paints the layer again once the transform has been still for a moment, or as soon as the view leaves the bitmap or zooms well past it. `invalidate()` still repaints it on the next frame, and `render()` and `toBlob()` always use a fresh paint.

```ts
layers: [
  { id: 'terrain', onTransform: 'reuse', paint: (ctx, { visibleRect }) => drawTerrain(ctx, visibleRect) },
  { id: 'labels', paint: drawLabels }, // painted every frame the camera moves
];
```

Painters of a reused layer must take the view from their `PaintContext`: its `matrix` and `visibleRect` include the margin.

## Dirty Repaints

Invalidate the smallest unit that changed:

```ts
token.x += 10;
stage.invalidate('tokens'); // only the tokens layer repaints next frame
```

Invalidations within one frame coalesce into a single scheduled frame. Call `stage.render()` to force a synchronous repaint (useful in tests).

## Painting in Steps

A layer that takes longer than a frame to draw freezes the page each time it repaints. Write its `paint` as a generator and `yield` wherever it may pause:

```ts
const stage = createStage(canvas, {
  width: 800,
  height: 600,
  layers: [
    {
      id: 'terrain',
      onTransform: 'reuse',
      *paint(ctx, { visibleRect }) {
        for (const tile of tilesIn(visibleRect)) {
          drawTile(ctx, tile);
          yield;
        }
      },
      placeholder: (ctx, { visibleRect }) => drawFlatTiles(ctx, visibleRect),
    },
  ],
});
```

The stage then paints up to 12 ms of it per frame (4 ms while the transform changes) into a second bitmap, and puts that bitmap on show in one go when the generator ends. Until then the last finished bitmap stays on the canvas, moved and scaled to follow the transform. The stage can only stop at a `yield`, so keep each step to a few milliseconds.

- `placeholder` stands in where there is no finished bitmap: before the first one, and past the edges of the last one while the view moves. It is drawn straight onto the canvas under the layer, so keep it cheap.
- `invalidate()` drops an unfinished bitmap and starts over: invalidate only when the content really changed, because a layer invalidated every frame never finishes.
- `invalidate(id, { discard: true })` also forgets the finished bitmap, for content that must leave the screen at once.
- `render()` and `toBlob()` finish the layer before they return.
- The generator's own first and last lines tell when painting begins and when it is whole. If the stage drops it halfway, its `finally` blocks run.

Everything the generator reads can change between two steps; read what must not change before the first `yield`.

## Resize and DPR Changes

```ts
new ResizeObserver(([entry]) => {
  stage.resize({ width: entry.contentRect.width, height: entry.contentRect.height }, window.devicePixelRatio);
}).observe(canvas.parentElement!);
```

`resize()` resizes the canvas backing store and invalidates all layers; surfaces are reallocated at the new pixel size.

## Exporting a PNG

```ts
const blob = await stage.toBlob();
await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
```

`toBlob()` flushes any pending repaint before rasterizing, so it always captures the current frame — no manual `render()` first. It throws `StageUnsupportedError` when the canvas cannot produce a blob — the stage never silently degrades.

For a crop or a higher resolution, pass `region` (world units) and `scale` (export pixels per world unit):

```ts
// Export the visible area at 2× the on-screen density.
const blob = await stage.toBlob({
  region: stage.visibleRect,
  scale: stage.dpr * cameraZoom * 2,
});
```

The stage re-paints every layer into scratch surfaces against the region transform, so the cost is a full repaint rather than a blit of the cached composite; the live viewport and its caches are untouched. `scale` defaults to the current device pixels per world unit, and omitting `region` exports the visible rect. A non-positive or non-finite `region`/`scale` throws `StageConfigError`.

## Testing with Injected Surfaces

Inject a fake surface factory and scheduler to unit-test paint behaviour without a GPU:

```ts
const frames = { queued: new Set<(t: number) => void>() };
const stage = createStage(fakeCanvas, {
  createSurface: (w, h) => fakeSurface(w, h),
  height: 200,
  scheduler: {
    cancelFrame: (id) => frames.queued.delete(id),
    now: () => 0,
    requestFrame: (cb) => {
      frames.queued.add(cb);
      return frames.queued.size;
    },
  },
  width: 400,
});
```

The default factory uses `OffscreenCanvas` when present, else a canvas from the document; in environments with neither, it throws `StageUnsupportedError`.

## Worker Rendering

The `@vielzeug/stage/worker` subpath renders the composited canvas inside a Web Worker. The main thread transfers an `OffscreenCanvas` once and then drives the stage over an internal message protocol; painters live worker-side. A `WorkerStage` and a main-thread `Stage` share the `StageController` type, so code that only controls a stage works with either.

```ts
// main.ts
import { createWorkerStage } from '@vielzeug/stage/worker';

type Scene = Readonly<{ col: number; id: string; row: number; type: 'move' }>;

const worker = new Worker(new URL('./stage.worker.ts', import.meta.url), { type: 'module' });
const stage = createWorkerStage<Scene>(canvas, worker, {
  height: 600,
  width: 800,
});
// The creator owns the worker: terminate it when the stage is disposed.
stage.disposalSignal.addEventListener('abort', () => worker.terminate());

await stage.ready; // the worker created its stage
stage.setTransform([1, 0, 0, 1, 0, 0]);
stage.sendScene({ col: 3, id: 'hero', row: 2, type: 'move' });
const blob = await stage.toBlob({ type: 'image/png' }); // correlated round-trip
stage.dispose(); // also rejects any in-flight blob requests
```

```ts
// stage.worker.ts
import { serveStage } from '@vielzeug/stage/worker';

serveStage<Scene>(self, () => ({
  layers: [{ id: 'scene', paint: (ctx) => ctx.fillRect(0, 0, 800, 600) }],
  onScene: (scene, stage) => {
    applyMove(scene);
    stage.invalidate('scene'); // the handler owns repaints
  },
}));
```

Notes:

- The worker owns its painters. `serveStage`'s `setup` returns the `layers` (and optional `onScene`/`onDispose` hooks); the main thread never names layers.
- The canvas transfer is **one-shot**: `createWorkerStage` calls `transferControlToOffscreen()` on construction. To go back to main-thread rendering, mount a fresh `<canvas>` element.
- `toBlob()` sends a `blob` command and resolves with the worker's response; requests are correlated by id and reject with `StageDisposedError` if the client is disposed while one is in flight. `region` and `scale` are forwarded verbatim and applied worker-side.
- `sendScene(scene)` forwards your typed payload to the worker's `onScene(scene, stage)` hook — useful for mirroring model state (e.g. token moves) without shipping painters to the main thread. The handler decides which layers to invalidate; nothing repaints automatically.
- Invalid size, DPR, or matrix input throws `StageConfigError` on the main thread, exactly like `createStage`.
- Worker-side exceptions are reported through `reportError`, the same path an uncaught main-thread paint error takes. The protocol version is checked once at the init/ready handshake; a stale cached worker rejects `ready` with a `StageError` and disposes the stage.

## Best Practices

- Keep per-layer paint callbacks cheap and cull with `frame.visibleRect`; the stage caches the result, so cost is paid once per invalidation, not per frame.
- Put rarely-changing content (tile grids, backgrounds) on lower layers so pointer-driven changes only repaint upper layers.
- Paint a layer that cannot be made cheap in steps, with a generator, and give it a layer of its own.
- Dispose the stage when the view unmounts: `using stage = createStage(...)` or `stage.dispose()`. Disposal cancels scheduled frames and releases every backing surface.
- Treat `StageUnsupportedError` as a hard capability gap (feature-detect or surface it to the user); there is deliberately no fallback path.
- In worker mode, invalidate only the layers a scene message changed — `onScene` runs on every forwarded payload.
