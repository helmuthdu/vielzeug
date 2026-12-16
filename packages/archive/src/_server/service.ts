/** Bound the complete service exchange, including response-body decoding. */
export async function serviceRequest<T>(
  binding: { fetch(request: Request): Promise<Response> },
  request: Request,
  consume: (response: Response) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const exchange = binding.fetch(new Request(request, { signal: controller.signal })).then((response) => {
    if (controller.signal.aborted) {
      void response.body?.cancel().catch(() => undefined);
      throw new Error('Service request timed out.');
    }
    return consume(response);
  });
  // Suppress unhandled rejection when the timeout wins Promise.race before fetch settles.
  exchange.catch(() => undefined);
  try {
    return await Promise.race([
      exchange,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error('Service request timed out.'));
        }, 5000);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
