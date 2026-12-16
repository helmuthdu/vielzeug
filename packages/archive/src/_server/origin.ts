/** Transport and exact-origin validation shared by both Worker surfaces. */
export type TransportEnv = 'local' | 'production';

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

const isLoopback = (url: URL): boolean => LOOPBACK_HOSTS.has(url.hostname);

/** Validates one trusted endpoint URL against the environment's transport rules; null if invalid. */
export function validateTransportUrl(raw: string, appEnv: TransportEnv): URL | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  // No embedded credentials or fragments can ever be part of a trusted endpoint.
  if (url.username !== '' || url.password !== '' || url.hash !== '') return null;
  const loopback = isLoopback(url);
  if (appEnv === 'local' ? url.protocol !== 'http:' || !loopback : url.protocol !== 'https:' || loopback) {
    return null;
  }
  return url;
}

/**
 * Validates one exact canonical origin: scheme + host (+port) and nothing else — no
 * wildcard, `null` origin, credentials, path, query or fragment. Returns null if invalid.
 */
export function validateExactOrigin(raw: string, appEnv: TransportEnv): string | null {
  if (raw === 'null' || raw === '*') return null;
  const url = validateTransportUrl(raw, appEnv);
  if (url === null || url.pathname !== '/' || url.search !== '' || url.origin !== raw) return null;
  return url.origin;
}
