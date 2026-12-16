/** Observer registry shared by both Workers: pre-aborted signals are inert and observer errors never propagate. */
export interface TapRegistry<T> {
  emit(event: T): void;
  hasListeners(): boolean;
  tap(handler: (event: T) => void, options?: { readonly signal?: AbortSignal }): () => void;
}

export function createTapRegistry<T>(): TapRegistry<T> {
  const tappers = new Set<(event: T) => void>();
  return {
    emit(event) {
      if (tappers.size === 0) return;
      for (const tapper of tappers) {
        try {
          tapper(event);
        } catch {
          // Observability must never affect request or scheduled outcomes.
        }
      }
    },
    hasListeners() {
      return tappers.size > 0;
    },
    tap(handler, options) {
      const signal = options?.signal;
      if (signal?.aborted) return () => {};
      const off = () => {
        tappers.delete(handler);
        signal?.removeEventListener('abort', off);
      };
      tappers.add(handler);
      signal?.addEventListener('abort', off, { once: true });
      return off;
    },
  };
}
