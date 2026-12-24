// @vitest-environment jsdom
import type { FrameScheduler } from '@vielzeug/atlas';
import { describe, expect, it, vi } from 'vitest';
import { createStage, type StageSurface } from '../index';

/**
 * jsdom has no real canvas. A fake surface records the 2D calls the stage
 * makes so tests can assert DPR transforms, paint/composite order, and
 * dirty-layer behaviour without a GPU.
 */

type RecordedCall = { args: unknown[]; name: string };

type FakeContext = { calls: RecordedCall[] } & CanvasRenderingContext2D;

type FakeSurface = StageSurface & {
  calls: RecordedCall[];
  ctx: FakeContext;
  toBlob: (callback: (blob: Blob | null) => void) => void;
};

function makeContext(): FakeContext {
  const calls: RecordedCall[] = [];
  const record =
    (name: string) =>
    (...args: unknown[]) => {
      calls.push({ args, name });
    };
  const ctx = {
    beginPath: record('beginPath'),
    calls,
    clearRect: record('clearRect'),
    drawImage: record('drawImage'),
    fillRect: record('fillRect'),
    fillStyle: '#000',
    lineTo: record('lineTo'),
    moveTo: record('moveTo'),
    restore: record('restore'),
    save: record('save'),
    setTransform: record('setTransform'),
    stroke: record('stroke'),
  };
  return ctx as unknown as FakeContext;
}

function makeSurface(width: number, height: number): FakeSurface {
  const ctx = makeContext();
  return {
    calls: ctx.calls,
    ctx,
    getContext: () => ctx,
    height,
    toBlob: (cb: (blob: Blob | null) => void) => cb(new Blob(['surface'])),
    width,
  };
}

function makeCanvas(): HTMLCanvasElement & { ctx: FakeContext } {
  const ctx = makeContext();
  const canvas = {
    getContext: () => ctx,
    height: 0,
    width: 0,
  } as unknown as HTMLCanvasElement & { ctx: FakeContext };
  Object.defineProperty(canvas, 'ctx', { value: ctx });
  return canvas;
}

function makeScheduler() {
  let handle = 0;
  let clock = 0;
  const queued = new Map<number, (time: number) => void>();
  const scheduler: FrameScheduler = {
    cancelFrame: (id) => {
      queued.delete(id);
    },
    now: () => clock,
    requestFrame: (cb) => {
      handle += 1;
      queued.set(handle, cb);
      return handle;
    },
  };
  return {
    flush: (time = 16) => {
      clock = time;
      const entries = [...queued.entries()];
      queued.clear();
      for (const [, cb] of entries) cb(time);
    },
    pending: () => queued.size,
    scheduler,
  };
}

function setup(options: Partial<Parameters<typeof createStage>[1]> = {}) {
  const canvas = makeCanvas();
  const surfaces: FakeSurface[] = [];
  const created: Array<{ h: number; w: number }> = [];
  const frames = makeScheduler();
  const stage = createStage(canvas, {
    height: 200,
    layers: [],
    width: 400,
    ...options,
    createSurface: (w, h) => {
      created.push({ h, w });
      const surface = makeSurface(w, h);
      surfaces.push(surface);
      return surface;
    },
    scheduler: frames.scheduler,
  });
  return { canvas, created, frames, stage, surfaces };
}

describe('createStage', () => {
  it('sizes the canvas backing store by css size x dpr', () => {
    const { canvas } = setup({ dpr: 2, height: 100, width: 300 });
    expect(canvas.width).toBe(600);
    expect(canvas.height).toBe(200);
  });

  it('rejects non-positive or non-finite sizes', () => {
    expect(() => setup({ height: 10, width: 0 })).toThrow(/positive finite/);
    expect(() => setup({ height: Number.NaN, width: 10 })).toThrow(/positive finite/);
    expect(() => setup({ dpr: 0, height: 10, width: 10 })).toThrow(/dpr/);
  });

  it('paints layers in registration order', () => {
    const order: string[] = [];
    const { stage } = setup({
      dpr: 2,
      layers: [
        { id: 'bg', paint: () => void order.push('bg') },
        { id: 'fg', paint: () => void order.push('fg') },
      ],
    });
    stage.setTransform([2, 0, 0, 2, 10, 20]);
    const info = stage.render(32);
    expect(order).toEqual(['bg', 'fg']);
    expect(info.repainted).toEqual(['bg', 'fg']);
    expect(info.time).toBe(32);
  });

  it('applies dpr multiplied into the world matrix on layer contexts', () => {
    const seen: unknown[][] = [];
    const { stage } = setup({
      dpr: 2,
      layers: [
        {
          id: 'a',
          paint: (ctx) => {
            const calls = (ctx as unknown as { calls: RecordedCall[] }).calls;
            const world = [...calls].reverse().find((c) => c.name === 'setTransform');
            seen.push(world?.args ?? []);
          },
        },
      ],
    });
    stage.setTransform([3, 0, 0, 3, 5, 6]);
    stage.render();
    // The stage resets to identity to clear, then sets the world transform
    // scaled by dpr: setTransform(dpr*a, dpr*b, dpr*c, dpr*d, dpr*e, dpr*f).
    expect(seen[0]).toEqual([6, 0, 0, 6, 10, 12]);
  });

  it('composites cached layers onto the canvas in order', () => {
    const { canvas, stage, surfaces } = setup({
      layers: [
        { id: 'a', paint: () => {} },
        { id: 'b', paint: () => {} },
      ],
    });
    stage.render();
    const draws = canvas.ctx.calls.filter((c) => c.name === 'drawImage');
    expect(draws).toHaveLength(2);
    expect(draws[0]?.args[0]).toBe(surfaces[0]);
    expect(draws[1]?.args[0]).toBe(surfaces[1]);
  });

  it('repaints only dirty layers on subsequent frames', () => {
    const paints: string[] = [];
    const { stage } = setup({
      layers: [
        { id: 'a', paint: () => void paints.push('a') },
        { id: 'b', paint: () => void paints.push('b') },
      ],
    });
    stage.render();
    expect(paints).toEqual(['a', 'b']);
    paints.length = 0;

    stage.invalidate('b');
    const info = stage.render();
    expect(paints).toEqual(['b']);
    expect(info.repainted).toEqual(['b']);
  });

  it('schedules a frame on invalidate and repaints it when the frame fires', () => {
    const paints: string[] = [];
    const { frames, stage } = setup({ layers: [{ id: 'a', paint: () => void paints.push('a') }] });
    stage.invalidate();
    expect(frames.pending()).toBe(1);
    frames.flush(100);
    expect(paints).toEqual(['a']);
    expect(frames.pending()).toBe(0);
  });

  it('coalesces multiple invalidations into one scheduled frame', () => {
    const { frames, stage } = setup({ layers: [{ id: 'a', paint: () => {} }] });
    stage.invalidate();
    stage.invalidate();
    stage.invalidate();
    expect(frames.pending()).toBe(1);
  });

  it('invalidates all layers on resize and transform changes', () => {
    const paints: string[] = [];
    const { stage } = setup({
      layers: [
        { id: 'a', paint: () => void paints.push('a') },
        { id: 'b', paint: () => void paints.push('b') },
      ],
    });
    stage.render();
    paints.length = 0;
    stage.setTransform([1, 0, 0, 1, 1, 0]);
    stage.render();
    expect(paints).toEqual(['a', 'b']);
    paints.length = 0;
    stage.resize({ height: 200, width: 400 });
    stage.render();
    expect(paints).toEqual(['a', 'b']);
  });

  it('reallocates backing surfaces when the pixel size changes', () => {
    const { stage, surfaces } = setup({ dpr: 1, layers: [{ id: 'a', paint: () => {} }] });
    stage.render();
    expect(surfaces[0]?.width).toBe(400);
    stage.resize({ height: 100, width: 200 });
    stage.render();
    expect(surfaces[1]?.width).toBe(200);
    expect(surfaces[1]?.height).toBe(100);
  });

  it('computes the visible world rect from the inverse transform', () => {
    const { stage } = setup();
    stage.setTransform([2, 0, 0, 2, 0, 0]);
    expect(stage.visibleRect).toEqual({ height: 100, width: 200, x: 0, y: 0 });
  });

  it('passes a world-space visible rect and dpr to paint callbacks', () => {
    let rect: unknown = null;
    let dprSeen = 0;
    const { stage } = setup({
      dpr: 1.5,
      layers: [
        {
          id: 'a',
          paint: (_ctx, frame) => {
            rect = frame.visibleRect;
            dprSeen = frame.dpr;
          },
        },
      ],
    });
    stage.render();
    expect(dprSeen).toBe(1.5);
    expect(rect).toEqual({ height: 200, width: 400, x: 0, y: 0 });
  });

  it('rejects duplicate layer ids at creation and unknown ids on invalidate', () => {
    expect(() =>
      setup({
        layers: [
          { id: 'a', paint: () => {} },
          { id: 'a', paint: () => {} },
        ],
      }),
    ).toThrow(/already registered/);
    const { stage } = setup({ layers: [{ id: 'a', paint: () => {} }] });
    expect(() => stage.invalidate('nope')).toThrow(/Unknown stage layer/);
  });

  it('flushes a pending frame before exporting a blob', async () => {
    const paints: string[] = [];
    const { canvas, frames, stage } = setup({ layers: [{ id: 'a', paint: () => void paints.push('a') }] });
    stage.render();
    paints.length = 0;
    stage.invalidate();
    expect(frames.pending()).toBe(1);
    canvas.toBlob = (cb) => cb(new Blob(['png']));
    await stage.toBlob();
    // toBlob must repaint synchronously instead of exporting the previous frame.
    expect(paints).toEqual(['a']);
    expect(frames.pending()).toBe(0);
  });

  it('exports via convertToBlob on an OffscreenCanvas', async () => {
    class FakeOffscreenCanvas {
      height = 0;
      width = 0;
      getContext() {
        return makeContext();
      }
      convertToBlob() {
        return Promise.resolve(new Blob(['offscreen']));
      }
    }
    vi.stubGlobal('OffscreenCanvas', FakeOffscreenCanvas);
    try {
      const canvas = new FakeOffscreenCanvas() as unknown as OffscreenCanvas;
      const stage = createStage(canvas, { height: 10, layers: [], width: 10 });
      const blob = await stage.toBlob();
      expect(await blob.text()).toBe('offscreen');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('defaults render time to the scheduler clock', () => {
    const { frames, stage } = setup({ layers: [{ id: 'a', paint: () => {} }] });
    frames.flush(128);
    expect(stage.render().time).toBe(128);
  });

  it('exports a PNG blob from the canvas', async () => {
    const { canvas, stage } = setup();
    const blob = new Blob(['png']);
    canvas.toBlob = (cb) => cb(blob);
    await expect(stage.toBlob()).resolves.toBe(blob);
  });

  it('throws a typed error when blob export is unavailable', async () => {
    const { stage } = setup();
    await expect(stage.toBlob()).rejects.toThrow(/does not support blob export/);
  });

  it('disposes: cancels scheduled frames, releases surfaces, and aborts the signal', () => {
    const { frames, stage, surfaces } = setup({ layers: [{ id: 'a', paint: () => {} }] });
    stage.render();
    stage.invalidate();
    expect(frames.pending()).toBe(1);
    const signal = stage.disposalSignal;
    stage.dispose();
    expect(frames.pending()).toBe(0);
    expect(stage.disposed).toBe(true);
    expect(signal.aborted).toBe(true);
    expect(surfaces[0]?.width).toBe(0);
    // Post-dispose calls are inert.
    stage.invalidate();
    expect(frames.pending()).toBe(0);
    expect(stage.render().repainted).toEqual([]);
  });

  it('is disposable via Symbol.dispose and idempotent', () => {
    const { stage } = setup();
    using auto = stage;
    auto.dispose();
    auto.dispose();
    expect(stage.disposed).toBe(true);
  });

  it('fills the configured background before compositing', () => {
    const { canvas, stage } = setup({
      background: '#123456',
      layers: [{ id: 'a', paint: () => {} }],
    });
    stage.render();
    expect(canvas.ctx.calls.some((c) => c.name === 'fillRect')).toBe(true);
  });

  it('rejects a non-finite transform', () => {
    const { stage } = setup();
    expect(() => stage.setTransform([Number.NaN, 0, 0, 1, 0, 0])).toThrow(/finite/);
  });

  describe('region/scale export', () => {
    it('re-paints layers into scratch surfaces at the requested pixel size', async () => {
      const { canvas, created, stage, surfaces } = setup({ dpr: 2, layers: [{ id: 'a', paint: () => {} }] });
      stage.render();
      created.length = 0;
      const liveSurfaces = [...surfaces];
      canvas.toBlob = (cb) => cb(new Blob(['png']));
      await stage.toBlob({ region: { height: 50, width: 80, x: 5, y: 7 }, scale: 3 });
      // Output surface plus one scratch per layer, sized round(region * scale).
      const scratch = surfaces.filter((s) => !liveSurfaces.includes(s));
      expect(scratch).toHaveLength(2);
      expect(created).toEqual([
        { h: 150, w: 240 },
        { h: 150, w: 240 },
      ]);
      // Scratch surfaces are released after the export.
      for (const surface of scratch) {
        expect(surface.width).toBe(0);
        expect(surface.height).toBe(0);
      }
    });

    it('paints layers with scale × translate(-region) and keeps live state untouched', async () => {
      const seen: unknown[][] = [];
      const { canvas, frames, stage, surfaces } = setup({
        dpr: 2,
        layers: [
          {
            id: 'a',
            paint: (ctx) => {
              const calls = (ctx as unknown as { calls: RecordedCall[] }).calls;
              const world = [...calls].reverse().find((c) => c.name === 'setTransform');
              seen.push(world?.args ?? []);
            },
          },
        ],
      });
      stage.setTransform([2, 0, 0, 2, 0, 0]);
      stage.render();
      seen.length = 0;
      const liveSurface = surfaces[0];
      canvas.toBlob = (cb) => cb(new Blob(['png']));
      await stage.toBlob({ region: { height: 100, width: 200, x: 10, y: 20 }, scale: 4 });
      // exportMatrix = translate(-10, -20) × scale(4) → [4, 0, 0, 4, -40, -80].
      expect(seen).toEqual([[4, 0, 0, 4, -40, -80]]);
      // Live viewport, transform, and dirty flags are unchanged: the live
      // layer surface survives intact, no frame is scheduled, and the next
      // render repaints nothing.
      expect(liveSurface.width).toBeGreaterThan(0);
      expect(frames.pending()).toBe(0);
      expect(stage.render().repainted).toEqual([]);
      expect(stage.matrix).toEqual([2, 0, 0, 2, 0, 0]);
    });

    it('composites scratch layers in registration order over the background', async () => {
      const { canvas, stage, surfaces } = setup({
        background: '#abcdef',
        layers: [
          { id: 'a', paint: () => {} },
          { id: 'b', paint: () => {} },
        ],
      });
      canvas.toBlob = (cb) => cb(new Blob(['png']));
      await stage.toBlob({ region: { height: 10, width: 10, x: 0, y: 0 }, scale: 1 });
      // Scratch order: [output, layer a, layer b]; the output surface receives
      // the background fill and both layer drawImage calls in order.
      const [output, layerA, layerB] = surfaces;
      expect(output?.ctx.calls.filter((c) => c.name === 'fillRect')).toHaveLength(1);
      const draws = output?.ctx.calls.filter((c) => c.name === 'drawImage') ?? [];
      expect(draws).toHaveLength(2);
      expect(draws[0]?.args[0]).toBe(layerA);
      expect(draws[1]?.args[0]).toBe(layerB);
    });

    it('defaults the region to the visible rect and scale to device pixels per world unit', async () => {
      const seen: unknown[][] = [];
      let frameDpr = 0;
      const { canvas, created, stage, surfaces } = setup({
        dpr: 2,
        layers: [
          {
            id: 'a',
            paint: (_ctx, frame) => {
              frameDpr = frame.dpr;
              const calls = (_ctx as unknown as { calls: RecordedCall[] }).calls;
              const world = [...calls].reverse().find((c) => c.name === 'setTransform');
              seen.push(world?.args ?? []);
            },
          },
        ],
      });
      stage.setTransform([2, 0, 0, 2, 0, 0]);
      stage.render();
      seen.length = 0;
      created.length = 0;
      canvas.toBlob = (cb) => cb(new Blob(['png']));
      // scale omitted → dpr × matrix scale = 4; region 200×100 world units →
      // 800×400 export pixels.
      await stage.toBlob({ region: { height: 100, width: 200, x: 0, y: 0 } });
      expect(seen).toEqual([[4, 0, 0, 4, 0, 0]]);
      expect(frameDpr).toBe(1);
      expect(created).toEqual([
        { h: 400, w: 800 },
        { h: 400, w: 800 },
      ]);
      expect(surfaces).toHaveLength(3);
    });

    it('rejects invalid regions and scales', async () => {
      const { stage } = setup({ layers: [{ id: 'a', paint: () => {} }] });
      await expect(stage.toBlob({ region: { height: 0, width: 10, x: 0, y: 0 } })).rejects.toThrow(/region/);
      await expect(stage.toBlob({ region: { height: 10, width: Number.NaN, x: 0, y: 0 } })).rejects.toThrow(/region/);
      await expect(
        stage.toBlob({ region: { height: 10, width: 10, x: Number.POSITIVE_INFINITY, y: 0 } }),
      ).rejects.toThrow(/region/);
      await expect(stage.toBlob({ scale: 0 })).rejects.toThrow(/scale/);
      await expect(stage.toBlob({ scale: Number.NaN })).rejects.toThrow(/scale/);
    });

    it('throws the disposed error for region export after dispose', async () => {
      const { stage } = setup({ layers: [{ id: 'a', paint: () => {} }] });
      stage.dispose();
      await expect(stage.toBlob({ region: { height: 10, width: 10, x: 0, y: 0 } })).rejects.toThrow(/disposed/i);
    });
  });

  describe("onTransform: 'reuse'", () => {
    function makeReuseStage() {
      const canvas = makeCanvas();
      const { scheduler, flush } = makeScheduler();
      const ground = vi.fn();
      const tokens = vi.fn();
      const surfaces: FakeSurface[] = [];
      const stage = createStage(canvas, {
        createSurface: (w, h) => {
          const surface = makeSurface(w, h);
          surfaces.push(surface);
          return surface;
        },
        dpr: 2,
        height: 100,
        layers: [
          { id: 'ground', onTransform: 'reuse', paint: ground },
          { id: 'tokens', paint: tokens },
        ],
        scheduler,
        width: 200,
      });
      stage.setTransform([1, 0, 0, 1, 0, 0]);
      flush(16);
      return { canvas, flush, ground, stage, surfaces, tokens };
    }

    it('paints a margin around the view and composites it in place', () => {
      const { canvas, ground, surfaces } = makeReuseStage();

      expect(surfaces[0]).toMatchObject({ height: 300, width: 600 });
      expect(ground.mock.calls[0][1]).toMatchObject({
        matrix: [1, 0, 0, 1, 50, 25],
        visibleRect: { height: 150, width: 300, x: -50, y: -25 },
      });
      expect(canvas.ctx.calls.find((call) => call.name === 'drawImage')?.args.slice(1)).toEqual([-100, -50]);
    });

    it('moves the painted bitmap while the transform changes, then paints it once settled', () => {
      const { canvas, flush, ground, stage, tokens } = makeReuseStage();

      stage.setTransform([1, 0, 0, 1, 10, 5]);
      flush(32);
      expect(ground).toHaveBeenCalledTimes(1);
      expect(tokens).toHaveBeenCalledTimes(2);
      // Margin of 50×25 CSS px, moved by 10×5, at dpr 2.
      expect(canvas.ctx.calls.filter((call) => call.name === 'setTransform').map((call) => call.args)).toContainEqual([
        1, 0, 0, 1, -80, -40,
      ]);

      flush(64);
      expect(ground).toHaveBeenCalledTimes(1);
      flush(200);
      expect(ground).toHaveBeenCalledTimes(2);
      expect(tokens).toHaveBeenCalledTimes(2);
    });

    it('paints at once when the view leaves the bitmap or zooms past it', () => {
      const { flush, ground, stage } = makeReuseStage();

      stage.setTransform([1, 0, 0, 1, 60, 0]);
      flush(32);
      expect(ground).toHaveBeenCalledTimes(2);
      stage.setTransform([2, 0, 0, 2, 60, 0]);
      flush(48);
      expect(ground).toHaveBeenCalledTimes(3);
    });

    it('paints at once on invalidate() and on a synchronous render()', () => {
      const { flush, ground, stage } = makeReuseStage();

      stage.setTransform([1, 0, 0, 1, 10, 0]);
      stage.invalidate('ground');
      flush(32);
      expect(ground).toHaveBeenCalledTimes(2);
      stage.setTransform([1, 0, 0, 1, 20, 0]);
      expect(stage.render().repainted).toContain('ground');
    });
  });

  describe('paint as a generator', () => {
    /** A layer of two passes that take 8 ms each, so a frame at rest has room for both and a moving one for one. */
    function makeSteppedStage(options: { onTransform?: 'reuse'; passes?: number } = {}) {
      const canvas = makeCanvas();
      const surfaces: FakeSurface[] = [];
      let clock = 0;
      let queued: ((time: number) => void) | null = null;
      const world = { content: 'old' };
      const passes: string[] = [];
      const ended: string[] = [];
      const placeholder = vi.fn();
      const stage = createStage(canvas, {
        createSurface: (w, h) => {
          const surface = makeSurface(w, h);
          surfaces.push(surface);
          return surface;
        },
        height: 100,
        layers: [
          {
            id: 'land',
            onTransform: options.onTransform,
            *paint() {
              const { content } = world;
              try {
                for (let pass = 1; pass <= (options.passes ?? 4); pass += 1) {
                  passes.push(`${content} ${pass}`);
                  clock += 8;
                  yield;
                }
              } finally {
                ended.push(content);
              }
            },
            placeholder,
          },
          { id: 'tokens', paint: () => {} },
        ],
        scheduler: {
          cancelFrame: () => {
            queued = null;
          },
          now: () => clock,
          requestFrame: (callback) => {
            queued = callback;
            return 1;
          },
        },
        width: 200,
      });
      /** Runs the frame that is due, `ms` after the last one. */
      const frame = (ms = 16): void => {
        clock += ms;
        const due = queued;
        queued = null;
        due?.(clock);
      };
      const settle = (): void => {
        for (let count = 0; queued && count < 50; count += 1) frame();
      };
      /** The surfaces the last composite drew, bottom first. */
      const onShow = (): FakeSurface[] => {
        const { calls } = canvas.ctx;
        const from = calls.map((call) => call.name).lastIndexOf('clearRect');
        return calls
          .slice(from)
          .filter((call) => call.name === 'drawImage')
          .map((call) => call.args[0] as FakeSurface);
      };
      return {
        canvas,
        ended,
        frame,
        idle: () => queued === null,
        onShow,
        passes,
        placeholder,
        settle,
        stage,
        surfaces,
        world,
      };
    }

    it('spreads the painting over frames and shows the placeholder until the bitmap is whole', () => {
      const { frame, idle, onShow, passes, placeholder, settle, stage, surfaces } = makeSteppedStage();
      stage.invalidate();

      frame(200);
      expect(passes).toEqual(['old 1', 'old 2']);
      expect(placeholder).toHaveBeenCalledTimes(1);
      expect(onShow()).not.toContain(surfaces[0]);

      frame();
      expect(passes).toEqual(['old 1', 'old 2', 'old 3', 'old 4']);
      settle();
      expect(onShow()).toContain(surfaces[0]);
      expect(placeholder).toHaveBeenCalledTimes(1);
      expect(idle()).toBe(true);
    });

    it('leaves the canvas alone in a frame that only takes the painting further', () => {
      const { canvas, frame, stage } = makeSteppedStage({ passes: 8 });
      stage.invalidate();
      frame(200);
      canvas.ctx.calls.length = 0;
      frame();
      expect(canvas.ctx.calls).toEqual([]);
    });

    it('keeps the last whole bitmap on show while the next one is painted, then releases it', () => {
      const { frame, onShow, settle, stage, surfaces } = makeSteppedStage();
      stage.invalidate();
      settle();
      const first = surfaces[0] as FakeSurface;

      stage.invalidate('land');
      frame();
      expect(onShow()).toContain(first);
      settle();
      expect(onShow()).not.toContain(first);
      expect(first.width).toBe(0);
    });

    it('starts over when it is invalidated halfway, and ends the generator it drops', () => {
      const { ended, frame, passes, settle, stage, world } = makeSteppedStage();
      stage.invalidate();
      frame(200);
      world.content = 'new';
      stage.invalidate('land');
      settle();
      expect(passes).toEqual(['old 1', 'old 2', 'new 1', 'new 2', 'new 3', 'new 4']);
      expect(ended).toEqual(['old', 'new']);
    });

    it('reports the layer as repainted once, in the frame that finishes it', () => {
      const { frame, passes, stage } = makeSteppedStage();
      stage.invalidate();
      frame(200);
      expect(passes).toHaveLength(2);
      expect(stage.render().repainted).toEqual(['land']);
      expect(stage.render().repainted).toEqual([]);
    });

    it('finishes in one go on a synchronous render()', () => {
      const { idle, onShow, passes, stage, surfaces } = makeSteppedStage({ passes: 20 });
      stage.render();
      expect(passes).toHaveLength(20);
      expect(onShow()).toContain(surfaces[0]);
      expect(idle()).toBe(true);
    });

    it('follows a moving transform bitmap by bitmap, with less of each frame, and paints anew at rest', () => {
      const { canvas, frame, passes, placeholder, settle, stage } = makeSteppedStage();
      stage.invalidate();
      settle();
      passes.length = 0;
      placeholder.mockClear();

      for (let x = 1; x <= 4; x += 1) {
        stage.setTransform([1, 0, 0, 1, x * 10, 0]);
        frame();
        expect(passes).toHaveLength(x);
      }
      // The first bitmap stands in, moved along, over the placeholder for the strip it lacks.
      expect(canvas.ctx.calls.filter((call) => call.name === 'setTransform').at(-2)?.args).toEqual([1, 0, 0, 1, 40, 0]);
      expect(placeholder.mock.lastCall?.[1]).toMatchObject({ matrix: [1, 0, 0, 1, 40, 0], visibleRect: { x: -40 } });

      canvas.ctx.calls.length = 0;
      settle();
      expect(passes.slice(-4)).toEqual(['old 1', 'old 2', 'old 3', 'old 4']);
      // At rest the bitmap is painted for this very view, so nothing moves it.
      expect(canvas.ctx.calls.filter((call) => call.name === 'setTransform').at(-1)?.args).toEqual([1, 0, 0, 1, 0, 0]);
    });

    it("moves a finished bitmap without painting while it serves the view with onTransform: 'reuse'", () => {
      const { frame, passes, placeholder, settle, stage } = makeSteppedStage({ onTransform: 'reuse' });
      stage.invalidate();
      settle();
      passes.length = 0;
      placeholder.mockClear();

      stage.setTransform([1, 0, 0, 1, 10, 0]);
      frame();
      frame();
      expect(passes).toEqual([]);
      settle();
      expect(passes).toHaveLength(4);
      expect(placeholder).not.toHaveBeenCalled();
    });

    it('keeps the old bitmap at its place and size after a change of dpr', () => {
      const { canvas, frame, settle, stage, surfaces } = makeSteppedStage();
      stage.invalidate();
      settle();
      canvas.ctx.calls.length = 0;
      stage.resize({ height: 100, width: 200 }, 2);
      frame();
      const { calls } = canvas.ctx;
      const draw = calls.findIndex((call) => call.args[0] === surfaces[0]);
      expect(calls[draw - 1]?.args).toEqual([2, 0, 0, 2, 0, 0]);
      settle();
      expect(surfaces.at(-1)).toMatchObject({ height: 200, width: 400 });
    });

    it('does not paint again for a resize to the same size', () => {
      const { onShow, passes, settle, stage, surfaces } = makeSteppedStage();
      stage.invalidate();
      settle();
      stage.resize({ height: 100, width: 200 }, 1);
      settle();
      expect(passes).toHaveLength(4);
      expect(onShow()).toContain(surfaces[0]);
    });

    it('forgets the finished bitmap on invalidate() with discard', () => {
      const { frame, onShow, placeholder, settle, stage, surfaces } = makeSteppedStage();
      stage.invalidate();
      settle();
      placeholder.mockClear();
      stage.invalidate('land', { discard: true });
      frame();
      expect(onShow()).not.toContain(surfaces[0]);
      expect(surfaces[0]?.width).toBe(0);
      expect(placeholder).toHaveBeenCalledTimes(1);
    });

    it('never shows the bitmap of a generator that throws, and tries again when asked', () => {
      const canvas = makeCanvas();
      const { flush, scheduler } = makeScheduler();
      let broken = true;
      const stage = createStage(canvas, {
        createSurface: makeSurface,
        height: 100,
        layers: [
          {
            id: 'land',
            *paint() {
              yield;
              if (broken) throw new Error('no art');
            },
          },
        ],
        scheduler,
        width: 200,
      });
      expect(() => stage.render()).toThrow('no art');
      expect(canvas.ctx.calls.some((call) => call.name === 'drawImage')).toBe(false);
      broken = false;
      stage.invalidate('land');
      flush();
      expect(canvas.ctx.calls.some((call) => call.name === 'drawImage')).toBe(true);
    });

    it('finishes a pending bitmap before a blob export, and paints a region export whole', async () => {
      const { canvas, frame, passes, stage } = makeSteppedStage();
      canvas.toBlob = (callback) => callback(new Blob(['png']));
      stage.invalidate();
      frame(200);
      await stage.toBlob();
      expect(passes).toHaveLength(4);
      await stage.toBlob({ region: { height: 10, width: 10, x: 0, y: 0 }, scale: 1 });
      expect(passes).toHaveLength(8);
    });

    it('ends the generator and releases both bitmaps on dispose', () => {
      const { ended, frame, idle, settle, stage, surfaces } = makeSteppedStage();
      stage.invalidate();
      settle();
      ended.length = 0;
      stage.invalidate('land');
      frame();
      stage.dispose();
      expect(ended).toEqual(['old']);
      expect(surfaces.every((surface) => surface.width === 0)).toBe(true);
      expect(idle()).toBe(true);
    });

    it('can be disposed from within its own painting', () => {
      const canvas = makeCanvas();
      const { scheduler } = makeScheduler();
      const stage = createStage(canvas, {
        createSurface: makeSurface,
        height: 100,
        layers: [
          {
            id: 'land',
            *paint() {
              yield;
              stage.dispose();
              yield;
            },
          },
        ],
        scheduler,
        width: 200,
      });
      expect(stage.render().repainted).toEqual([]);
      expect(stage.disposed).toBe(true);
    });
  });
});
