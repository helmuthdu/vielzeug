import {
  apply,
  containsRect,
  type FrameScheduler,
  invert,
  type Matrix,
  multiply,
  type Point,
  type Rect,
  rectFromPoints,
  type Size,
  scale as scaleMatrix,
  scaleOf,
  translate,
} from '@vielzeug/atlas';
import { requireDpr, requireFiniteMatrix, requireRect, requireScale, requireSize } from './_validate.js';
import { StageConfigError, StageDisposedError, StageUnsupportedError } from './errors.js';

/** A backing surface a layer paints into. `OffscreenCanvas` on workers. */
export type StageSurface = {
  width: number;
  height: number;
  getContext: (type: '2d', attributes?: CanvasRenderingContext2DSettings) => unknown;
};

/** Factory for layer backing surfaces; injectable for tests and workers. */
export type CreateSurface = (width: number, height: number) => StageSurface;

export type PaintContext = Readonly<{
  /** World→screen matrix (DPR already applied to the context transform). */
  matrix: Matrix;
  /** Visible world-space rect for culling. */
  visibleRect: Rect;
  /** Device pixel ratio in effect. */
  dpr: number;
  /** Frame timestamp from the scheduler. */
  time: number;
}>;

export type StageLayerOptions = Readonly<{
  id: string;
  /**
   * Draws the layer. Write it as a generator (`*paint(ctx, frame) { …; yield; … }`) when drawing takes
   * longer than a frame: the stage then paints a few milliseconds of it per frame into a second bitmap,
   * stops only at a `yield`, and keeps the last finished bitmap on show until the new one is whole.
   */
  paint:
    | ((ctx: CanvasRenderingContext2D, frame: PaintContext) => void)
    | ((ctx: CanvasRenderingContext2D, frame: PaintContext) => Generator<void, void>);
  /**
   * For a layer painted by a generator: a cheap drawing that stands in where there is no finished bitmap,
   * before the first one is whole and past the edges of the last one. It is drawn on the canvas itself,
   * under the layer's bitmap, and never cached.
   */
  placeholder?: (ctx: CanvasRenderingContext2D, frame: PaintContext) => void;
  /**
   * What `setTransform()` does to this layer. `'repaint'` (the default) paints it again every frame the
   * transform changes. `'reuse'` suits a costly layer that only depends on the world: it is painted
   * with a margin around the view, its bitmap is moved and scaled while the transform changes, and it
   * is painted again once the transform settles or the bitmap no longer serves the view.
   */
  onTransform?: 'repaint' | 'reuse';
}>;

export type StageOptions = Readonly<{
  dpr?: number;
  /** Layers are fixed at creation, bottom-first; hide one by returning early from its paint. */
  layers: readonly StageLayerOptions[];
  /** Reuses the atlas camera scheduler contract; defaults to `requestAnimationFrame`. */
  scheduler?: FrameScheduler;
  createSurface?: CreateSurface;
  /** Background color cleared under the layers; defaults to transparent. */
  background?: string | null;
}>;

export type StageInvalidateOptions = Readonly<{
  /**
   * Also forget the finished bitmap of a layer painted by a generator, so the old content is off the
   * screen at once and the layer's `placeholder` stands in until the new bitmap is whole.
   */
  discard?: boolean;
}>;

/** Options for `toBlob()`: blob encoding plus an optional world-space crop and pixel density. */
export type StageBlobOptions = Readonly<{
  /** Blob MIME type; defaults to `image/png`. */
  type?: string;
  /** Encoder quality for lossy types. */
  quality?: number;
  /**
   * World-space rect to export; defaults to the current visible rect. The
   * export re-paints every layer against the region transform, so cost is a
   * full repaint, not a blit of the cached composite.
   */
  region?: Rect;
  /**
   * Export pixels per world unit. Defaults to the current device pixels per
   * world unit (`dpr × matrix scale`), which matches the on-screen density.
   */
  scale?: number;
}>;

export type StageFrameInfo = Readonly<{
  /** Layer ids that were repainted for this frame; a layer painted by a generator counts once it is whole. */
  repainted: readonly string[];
  time: number;
}>;

/**
 * The control surface both stage modes share: a main-thread `Stage` and a
 * `WorkerStage` client are interchangeable wherever only control is needed.
 */
export type StageController = Readonly<{
  /** Resize the CSS size and DPR; reallocates backing surfaces and invalidates all. */
  resize: (size: Size, dpr?: number) => void;
  /** Set the world→screen matrix; invalidates all layers but those with `onTransform: 'reuse'` or a generator for `paint`. */
  setTransform: (matrix: Matrix) => void;
  /** Mark one layer dirty (omit to mark all); schedules a frame. A generator's unfinished bitmap is dropped and started over. */
  invalidate: (layerId?: string, options?: StageInvalidateOptions) => void;
  /**
   * Export the current frame as a blob. With `region`/`scale`, layers are
   * re-painted into scratch surfaces at the requested crop and density;
   * the live viewport is untouched.
   */
  toBlob: (options?: StageBlobOptions) => Promise<Blob>;
  dispose: () => void;
  readonly disposed: boolean;
  readonly disposalSignal: AbortSignal;
  [Symbol.dispose]: () => void;
}>;

export type Stage = StageController &
  Readonly<{
    readonly canvas: HTMLCanvasElement | OffscreenCanvas;
    readonly width: number;
    readonly height: number;
    readonly dpr: number;
    /** Current world→screen matrix (CSS pixels, without DPR). */
    readonly matrix: Matrix;
    readonly visibleRect: Rect;
    /**
     * Run any pending repaint/composite synchronously, reused layers and generators included; defaults
     * `time` to the scheduler clock.
     */
    render: (time?: number) => StageFrameInfo;
  }>;

const DEFAULT_SCHEDULER: FrameScheduler = {
  // Workers may lack requestAnimationFrame; fall back to a timer there.
  cancelFrame: (handle) => {
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(handle);
    else clearTimeout(handle);
  },
  now: () => performance.now(),
  requestFrame: (callback) =>
    typeof requestAnimationFrame === 'function'
      ? requestAnimationFrame(callback)
      : (setTimeout(() => callback(performance.now()), 16) as unknown as number),
};

function defaultCreateSurface(width: number, height: number): StageSurface {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height) as unknown as StageSurface;
  }
  if (typeof document !== 'undefined') {
    const el = document.createElement('canvas');
    el.width = width;
    el.height = height;
    return el;
  }
  throw new StageUnsupportedError('No canvas surface factory is available in this environment.');
}

/** A layer's backing surface and what was painted into it. */
type Bitmap = {
  ctx: CanvasRenderingContext2D;
  /** The transform it was painted at, in its own CSS pixels (`matrix`) and the view's (`view`), and the world rect it covers. */
  painted: { dpr: number; margin: Size; matrix: Matrix; rect: Rect; view: Matrix } | null;
  surface: StageSurface;
};

type LayerRecord = {
  id: string;
  paint: StageLayerOptions['paint'];
  placeholder: StageLayerOptions['placeholder'];
  reuse: boolean;
  dirty: boolean;
  /** The bitmap on show. */
  shown: Bitmap | null;
  /** Known from the first paint on: `paint` is a generator. */
  stepped: boolean;
  /** The bitmap a generator is still painting. */
  job: { bitmap: Bitmap; running: boolean; steps: Generator<void, void> } | null;
};

/** Reused bitmaps extend past each side of the view by this share of its size. */
const REUSE_MARGIN = 0.25;
/** A reused bitmap may be enlarged or reduced by this much before it must be painted again. */
const REUSE_MAX_SCALE = 1.75;
/** Reused layers are painted again once the transform has been still this long. */
const REUSE_SETTLE_MS = 120;
/** How much of a frame generators may take together, at rest and while the transform changes. */
const STEP_BUDGET_MS = 12;
const STEP_BUDGET_MOVING_MS = 4;

const sameMatrix = (a: Matrix, b: Matrix): boolean => a.every((value, index) => value === b[index]);

const isGenerator = (result: unknown): result is Generator<void, void> =>
  typeof result === 'object' && result !== null && typeof (result as { next?: unknown }).next === 'function';

/** Releases a bitmap's backing-store memory at once, for both canvas flavours. */
const release = (bitmap: Bitmap | null): void => {
  if (!bitmap) return;
  bitmap.surface.width = 0;
  bitmap.surface.height = 0;
};

/**
 * Creates a retained-mode 2D stage: ordered layers, each with a cached
 * backing surface, repainted only when dirty and composited to the canvas
 * every scheduled frame. Paint callbacks draw in world units; the stage
 * applies the world→screen matrix and DPR to the context transform. The
 * caller owns the canvas CSS size; the stage only sizes the backing store.
 */
export function createStage(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  options: StageOptions & Readonly<{ width: number; height: number }>,
): Stage {
  const { width: initialWidth, height: initialHeight } = options;
  requireSize({ height: initialHeight, width: initialWidth }, 'Stage');
  requireDpr(options.dpr ?? 1, 'Stage');
  const scheduler = options.scheduler ?? DEFAULT_SCHEDULER;
  const createSurface = options.createSurface ?? defaultCreateSurface;
  const background = options.background ?? null;

  const controller = new AbortController();
  let disposed = false;
  let width = initialWidth;
  let height = initialHeight;
  let dpr = options.dpr ?? 1;
  let matrix: Matrix = [1, 0, 0, 1, 0, 0];
  let frameHandle: number | null = null;
  let pending = false;
  /** When the transform last changed, on the scheduler's clock. */
  let movedAt = Number.NEGATIVE_INFINITY;
  /** The transform the canvas shows; null when it must be composited whatever the transform. */
  let composited: Matrix | null = null;

  const layers: LayerRecord[] = [];
  for (const opts of options.layers) {
    if (layers.some((layer) => layer.id === opts.id)) {
      throw new StageConfigError(`Stage layer id "${opts.id}" is already registered.`);
    }
    layers.push({
      dirty: true,
      id: opts.id,
      job: null,
      paint: opts.paint,
      placeholder: opts.placeholder,
      reuse: opts.onTransform === 'reuse',
      shown: null,
      stepped: false,
    });
  }

  /** Gives up a generator's unfinished bitmap. */
  const dropJob = (layer: LayerRecord): void => {
    const { job } = layer;
    if (!job) return;
    layer.job = null;
    release(job.bitmap);
    // A generator that disposes its own stage cannot be ended from within.
    if (!job.running) job.steps.return();
  };

  const dropShown = (layer: LayerRecord): void => {
    release(layer.shown);
    layer.shown = null;
  };

  /** A layer's margin in CSS pixels, a whole number of device pixels so a still bitmap stays sharp. */
  const marginOf = (layer: LayerRecord): Size =>
    layer.reuse
      ? { height: Math.round(height * REUSE_MARGIN * dpr) / dpr, width: Math.round(width * REUSE_MARGIN * dpr) / dpr }
      : { height: 0, width: 0 };

  /** A layer's bitmap in device pixels, margin included. */
  const pixelSize = (layer: LayerRecord): Size => {
    const margin = marginOf(layer);
    return {
      height: Math.max(1, Math.round(height * dpr)) + Math.round(margin.height * dpr) * 2,
      width: Math.max(1, Math.round(width * dpr)) + Math.round(margin.width * dpr) * 2,
    };
  };

  const isSized = (layer: LayerRecord, { surface }: Bitmap): boolean => {
    const size = pixelSize(layer);
    return surface.width === size.width && surface.height === size.height;
  };

  const createBitmap = (layer: LayerRecord): Bitmap => {
    const size = pixelSize(layer);
    const surface = createSurface(size.width, size.height);
    const ctx = surface.getContext('2d', { alpha: true });
    if (ctx == null) {
      throw new StageUnsupportedError(`Layer surface for "${layer.id}" has no 2D context.`);
    }
    return { ctx: ctx as CanvasRenderingContext2D, painted: null, surface };
  };

  /** The world-space rect a `width` × `height` view shows at `view`, plus a margin on every side. */
  const worldRect = (view: Matrix, margin: Size): Rect => {
    const inv = invert(view);
    if (!inv) return { height, width, x: 0, y: 0 };
    const corners: [Point, Point, Point, Point] = [
      apply(inv, { x: -margin.width, y: -margin.height }),
      apply(inv, { x: width + margin.width, y: -margin.height }),
      apply(inv, { x: -margin.width, y: height + margin.height }),
      apply(inv, { x: width + margin.width, y: height + margin.height }),
    ];
    return rectFromPoints(corners);
  };

  const visibleRect = (): Rect => worldRect(matrix, { height: 0, width: 0 });

  const applyWorldTransform = (ctx: CanvasRenderingContext2D, [a, b, c, d, e, f]: Matrix): void => {
    ctx.setTransform(dpr * a, dpr * b, dpr * c, dpr * d, dpr * e, dpr * f);
  };

  /** Rasterize a surface (live canvas or scratch) into a blob; shared by both export paths. */
  const surfaceToBlob = async (surface: StageSurface, type: string, quality?: number): Promise<Blob> => {
    if (typeof OffscreenCanvas !== 'undefined' && surface instanceof OffscreenCanvas) {
      // OffscreenCanvas (worker-rendered stages): promise-based export.
      const blob = await surface.convertToBlob({ quality, type });
      if (!blob) throw new StageUnsupportedError('Canvas blob export returned no data.');
      return blob;
    }
    const htmlCanvas = surface as unknown as HTMLCanvasElement;
    if (typeof htmlCanvas.toBlob !== 'function') {
      throw new StageUnsupportedError('This canvas does not support blob export.');
    }
    const blob = await new Promise<Blob | null>((resolve) => {
      htmlCanvas.toBlob(resolve, type, quality);
    });
    if (!blob) {
      throw new StageUnsupportedError('Canvas blob export returned no data.');
    }
    return blob;
  };

  /**
   * Region/scale export: layer caches are keyed to the live viewport
   * transform, so the requested crop cannot blit the cached composite. Every
   * layer is re-painted into scratch surfaces against the export transform
   * `translate(-region) × scale` (dpr 1; `scale` maps world units to export
   * pixels) and composited into a scratch output surface. The live frame,
   * caches, and dirty flags are untouched; the cost is a full repaint.
   */
  const exportRegion = async (options: StageBlobOptions, type: string): Promise<Blob> => {
    const region = options.region ?? visibleRect();
    requireRect(region, 'Export');
    // Default density matches the on-screen one: device pixels per world unit.
    const exportScale = options.scale ?? dpr * scaleOf(matrix);
    requireScale(exportScale, 'Export');
    const pw = Math.max(1, Math.round(region.width * exportScale));
    const ph = Math.max(1, Math.round(region.height * exportScale));
    const exportMatrix = multiply(scaleMatrix(exportScale), translate(-region.x, -region.y));
    const frame: PaintContext = { dpr: 1, matrix: exportMatrix, time: scheduler.now(), visibleRect: region };
    const scratch: StageSurface[] = [];
    try {
      const output = createSurface(pw, ph);
      scratch.push(output);
      const outCtx = output.getContext('2d', { alpha: true }) as CanvasRenderingContext2D | null;
      if (outCtx == null) {
        throw new StageUnsupportedError('Export surface has no 2D context.');
      }
      outCtx.setTransform(1, 0, 0, 1, 0, 0);
      outCtx.clearRect(0, 0, pw, ph);
      if (background != null) {
        outCtx.fillStyle = background;
        outCtx.fillRect(0, 0, pw, ph);
      }
      for (const layer of layers) {
        const surface = createSurface(pw, ph);
        scratch.push(surface);
        const ctx = surface.getContext('2d', { alpha: true }) as CanvasRenderingContext2D | null;
        if (ctx == null) {
          throw new StageUnsupportedError(`Layer surface for "${layer.id}" has no 2D context.`);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, pw, ph);
        const [a, b, c, d, e, f] = exportMatrix;
        ctx.setTransform(a, b, c, d, e, f);
        const steps: unknown = layer.paint(ctx, frame);
        if (isGenerator(steps)) while (!steps.next().done);
        outCtx.drawImage(surface as unknown as CanvasImageSource, 0, 0, pw, ph);
      }
      return await surfaceToBlob(output, type, options.quality);
    } finally {
      for (const surface of scratch) {
        surface.width = 0;
        surface.height = 0;
      }
    }
  };

  /** Whether a reused layer's bitmap, painted at another transform, can stand in at the current one. */
  const canReuse = ({ painted }: Bitmap): boolean => {
    if (!painted) return false;
    // A bitmap can only follow the view where the transforms differ by a pan and a zoom both ways alike.
    const { view } = painted;
    if (view[1] !== 0 || view[2] !== 0 || matrix[1] !== 0 || matrix[2] !== 0) return false;
    const x = matrix[0] / view[0];
    const y = matrix[3] / view[3];
    const fits = (ratio: number): boolean => ratio >= 1 / REUSE_MAX_SCALE && ratio <= REUSE_MAX_SCALE;
    return fits(x) && fits(y) && containsRect(painted.rect, visibleRect());
  };

  /** Clears a bitmap and has the layer paint the current view into it; a generator has yet to begin. */
  const paintInto = (layer: LayerRecord, bitmap: Bitmap, time: number): unknown => {
    const { ctx, surface } = bitmap;
    const margin = marginOf(layer);
    const view = multiply(translate(margin.width, margin.height), matrix);
    const rect = worldRect(matrix, margin);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, surface.width, surface.height);
    applyWorldTransform(ctx, view);
    const result: unknown = layer.paint(ctx, { dpr, matrix: view, time, visibleRect: rect });
    bitmap.painted = { dpr, margin, matrix: view, rect, view: matrix };
    layer.dirty = false;
    return result;
  };

  /** Whether a bitmap was painted for exactly the view now in effect. */
  const isCurrent = (layer: LayerRecord, bitmap: Bitmap): boolean =>
    bitmap.painted != null &&
    bitmap.painted.dpr === dpr &&
    sameMatrix(bitmap.painted.view, matrix) &&
    isSized(layer, bitmap);

  /** Runs a generator until its bitmap is whole, which then goes on show, or the deadline has passed. */
  const runJob = (layer: LayerRecord, deadline: number): boolean => {
    const { job } = layer;
    if (!job) return false;
    let done = false;
    job.running = true;
    try {
      do done = job.steps.next().done === true;
      while (!done && !disposed && scheduler.now() < deadline);
    } catch (error) {
      // The generator is over, but its bitmap is not whole.
      dropJob(layer);
      layer.dirty = true;
      throw error;
    } finally {
      job.running = false;
    }
    if (!done || disposed) return false;
    layer.job = null;
    dropShown(layer);
    layer.shown = job.bitmap;
    return true;
  };

  /** One frame of a layer painted by a generator. Says whether a finished bitmap went on show. */
  const paintSteps = (layer: LayerRecord, time: number, moving: boolean, deadline: number): boolean => {
    // A changing transform is followed bitmap by bitmap; where it comes to rest, only that view will do.
    if (layer.job && (layer.dirty || !(moving || isCurrent(layer, layer.job.bitmap)))) {
      dropJob(layer);
      layer.dirty = true;
    }
    if (!layer.job) {
      const { shown } = layer;
      const serves =
        shown != null &&
        (isCurrent(layer, shown) || (layer.reuse && moving && isSized(layer, shown) && canReuse(shown)));
      if (serves && !layer.dirty) return false;
      const bitmap = createBitmap(layer);
      const steps = paintInto(layer, bitmap, time);
      if (!isGenerator(steps)) {
        dropShown(layer);
        layer.shown = bitmap;
        return true;
      }
      layer.job = { bitmap, running: false, steps };
    }
    return runJob(layer, deadline);
  };

  /** One frame of a layer painted in one go. Says whether it was painted. */
  const paintWhole = (layer: LayerRecord, time: number, deadline: number): boolean => {
    let bitmap = layer.shown;
    if (!bitmap || !isSized(layer, bitmap)) {
      dropShown(layer);
      bitmap = createBitmap(layer);
      layer.shown = bitmap;
    }
    const steps = paintInto(layer, bitmap, time);
    if (!isGenerator(steps)) return true;
    // The first paint tells that this layer is painted in steps: its bitmap is not for show yet.
    layer.stepped = true;
    layer.shown = null;
    layer.job = { bitmap, running: false, steps };
    return runJob(layer, deadline);
  };

  const composite = (time: number): void => {
    const screen = canvas.getContext('2d') as CanvasRenderingContext2D | null;
    if (!screen) return;
    const cw = Math.max(1, Math.round(canvas.width));
    const ch = Math.max(1, Math.round(canvas.height));
    screen.setTransform(1, 0, 0, 1, 0, 0);
    screen.clearRect(0, 0, cw, ch);
    if (background != null) {
      screen.fillStyle = background;
      screen.fillRect(0, 0, cw, ch);
    }
    const visible = visibleRect();
    for (const layer of layers) {
      const painted = layer.shown?.painted;
      if (layer.stepped && layer.placeholder && !(painted && containsRect(painted.rect, visible))) {
        screen.save();
        applyWorldTransform(screen, matrix);
        layer.placeholder(screen, { dpr, matrix, time, visibleRect: visible });
        screen.restore();
      }
      if (!layer.shown || !painted) continue;
      const surface = layer.shown.surface as unknown as CanvasImageSource;
      if (painted.dpr === dpr && sameMatrix(painted.view, matrix)) {
        const { margin } = painted;
        screen.drawImage(surface, -Math.round(margin.width * dpr), -Math.round(margin.height * dpr));
        continue;
      }
      // Where the bitmap's own pixels land under the transform now in effect.
      const back = invert(painted.matrix);
      if (!back) continue;
      const [a, b, c, d, e, f] = multiply(matrix, back);
      const density = dpr / painted.dpr;
      screen.setTransform(a * density, b * density, c * density, d * density, e * dpr, f * dpr);
      screen.drawImage(surface, 0, 0);
      screen.setTransform(1, 0, 0, 1, 0, 0);
    }
    composited = matrix;
  };

  const renderFrame = (time: number, settle: boolean): StageFrameInfo => {
    pending = false;
    frameHandle = null;
    if (disposed) return { repainted: [], time };

    const repainted: string[] = [];
    const start = scheduler.now();
    const moving = !settle && start - movedAt < REUSE_SETTLE_MS;
    const deadline = settle ? Number.POSITIVE_INFINITY : start + (moving ? STEP_BUDGET_MOVING_MS : STEP_BUDGET_MS);
    let waiting = false;
    let working = false;

    for (const layer of layers) {
      let painted = false;
      if (layer.stepped) {
        painted = paintSteps(layer, time, moving, deadline);
      } else {
        if (!layer.dirty && layer.shown?.painted && !sameMatrix(layer.shown.painted.view, matrix)) {
          if (moving && canReuse(layer.shown)) waiting = true;
          else layer.dirty = true;
        }
        if (layer.dirty) painted = paintWhole(layer, time, deadline);
      }
      if (disposed) return { repainted, time };
      if (painted) repainted.push(layer.id);
      if (layer.job) working = true;
      else if (layer.stepped && !(layer.shown && isCurrent(layer, layer.shown))) waiting = true;
    }

    // A frame that only took an unfinished bitmap further leaves the canvas as it is.
    if (!working || repainted.length > 0 || !composited || !sameMatrix(composited, matrix)) composite(time);
    // Keep ticking until every generator is done and, at the cost of one composite a frame, the transform has settled.
    if (waiting || working) schedule();
    return { repainted, time };
  };

  function schedule(): void {
    if (disposed || pending) return;
    pending = true;
    frameHandle = scheduler.requestFrame((time) => {
      if (pending) renderFrame(time, false);
    });
  }

  const cancelFrame = (): void => {
    if (frameHandle != null) {
      scheduler.cancelFrame(frameHandle);
      frameHandle = null;
    }
    pending = false;
  };

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    cancelFrame();
    for (const layer of layers) {
      dropJob(layer);
      dropShown(layer);
    }
    layers.length = 0;
    controller.abort();
  };

  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));

  const stage: Stage = {
    get canvas() {
      return canvas;
    },
    get disposalSignal() {
      return controller.signal;
    },
    get disposed() {
      return disposed;
    },
    [Symbol.dispose]: dispose,
    dispose,
    get dpr() {
      return dpr;
    },
    get height() {
      return height;
    },
    invalidate(layerId, invalidateOptions) {
      if (disposed) return;
      const targets = layerId == null ? layers : layers.filter((layer) => layer.id === layerId);
      if (layerId != null && targets.length === 0) throw new StageConfigError(`Unknown stage layer "${layerId}".`);
      for (const layer of targets) {
        layer.dirty = true;
        if (invalidateOptions?.discard && layer.stepped) dropShown(layer);
      }
      composited = null;
      schedule();
    },
    get matrix() {
      return matrix;
    },
    render(time) {
      if (disposed) return { repainted: [], time: time ?? scheduler.now() };
      cancelFrame();
      return renderFrame(time ?? scheduler.now(), true);
    },
    resize(size, nextDpr) {
      if (disposed) return;
      requireSize(size, 'Stage');
      const resolvedDpr = nextDpr ?? dpr;
      requireDpr(resolvedDpr, 'Stage');
      width = size.width;
      height = size.height;
      dpr = resolvedDpr;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      // Resizing clears the canvas backing store, so every layer repaints; a generator starts over only for another size.
      for (const layer of layers) if (!layer.stepped) layer.dirty = true;
      composited = null;
      schedule();
    },
    setTransform(next) {
      if (disposed) return;
      requireFiniteMatrix(next);
      matrix = next;
      movedAt = scheduler.now();
      for (const layer of layers) {
        // For a reused layer or a generator the next frame decides whether its bitmap still serves the view.
        if (!layer.stepped && !(layer.reuse && layer.shown)) layer.dirty = true;
      }
      schedule();
    },
    async toBlob(blobOptions) {
      if (disposed) throw new StageDisposedError('Cannot export a disposed stage.');
      // Export must capture the current frame, not the last painted one.
      if (pending) stage.render();
      const type = blobOptions?.type ?? 'image/png';
      if (blobOptions?.region != null || blobOptions?.scale != null) {
        return await exportRegion(blobOptions, type);
      }
      return await surfaceToBlob(canvas, type, blobOptions?.quality);
    },
    get visibleRect() {
      return visibleRect();
    },
    get width() {
      return width;
    },
  };
  return stage;
}
