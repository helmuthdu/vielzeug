import { errors } from 'jose';
import { ApiError, sessionToken, unauthenticated } from '../_server/http';
import { SESSION_JWT_CLOCK_TOLERANCE_SECONDS, type VerifiedSessionClaims, verifySessionJwt } from '../_server/jwt';
import { serviceRequest } from '../_server/service';
import { archiveErrorResponseSchema, archiveOkSchema } from '../contract';
import type { ApiConfig, ArchiveWorkerEnv } from './env';
import { databaseCall, SQL } from './sql';

/**
 * Session authentication. The Worker trusts exactly one source: the archive_session
 * HttpOnly cookie holding an RS256 JWT from the configured issuer. Tokens are verified
 * before any database read and are never echoed into DTOs; the publisher row maps the
 * opaque (issuer, subject) pair to the public publisher id. An optional `roles` claim
 * from the same trusted issuer grants operator authority (moderation routes).
 */
export interface VerifiedSubject {
  issuer: string;
  subject: string;
}

export interface Publisher {
  displayName: string;
  id: string;
}

export interface Session {
  /** True only when the verified token's `roles` claim carries the operator role. */
  operator: boolean;
  /** The registered publisher row; null while the verified user has not registered. */
  publisher: Publisher | null;
  subject: VerifiedSubject;
}

export const JWT_CLOCK_TOLERANCE_SECONDS = SESSION_JWT_CLOCK_TOLERANCE_SECONDS;

const authUnavailable = (): ApiError => new ApiError(503, 'auth-unavailable', 'Sign-in is currently unavailable.');

/**
 * Verifies the session cookie; returns null for anonymous requests.
 * Token/signature/claim problems are 401; JWKS provider faults (fetch failure,
 * timeout, undecodable document) are 503 `auth-unavailable` — an outage is not a
 * reason to treat the caller as signed out.
 */
export async function verifySession(
  request: Request,
  config: ApiConfig,
  env: ArchiveWorkerEnv,
  allowErasureRetry = false,
): Promise<Session | null> {
  const token = sessionToken(request);
  if (token === null) return null;

  let claims: VerifiedSessionClaims;
  try {
    claims = await verifySessionJwt(token, config.jwks, {
      audience: config.audience,
      issuer: config.issuer,
    });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    // Provider faults are 503: a JWKS outage must never read as a signed-out user.
    if (
      error instanceof errors.JWKSTimeout ||
      error instanceof errors.JWKSInvalid ||
      error instanceof errors.JWKSMultipleMatchingKeys
    ) {
      throw authUnavailable();
    }
    // Everything else in the JOSE family — malformed, expired, wrong alg/aud/iss,
    // bad signature, no matching key — is a token problem.
    if (error instanceof errors.JOSEError) throw unauthenticated();
    // Network fetch failures surface outside the JOSE error family.
    throw authUnavailable();
  }
  const { issuer, operator, subject } = claims;

  // Only a previously tombstoned principal can bypass live validation to finish
  // partial erasure. Its profile cannot be re-created while the tombstone lives.
  const erasureRetry =
    allowErasureRetry &&
    (await databaseCall(() => env.DB.prepare(SQL.revokedSubject).bind(issuer, subject, Date.now()).first())) !== null;
  if (!erasureRetry) {
    try {
      await serviceRequest(
        env.AUTH_ISSUER_SERVICE,
        new Request(new URL('/api/v1/auth/session', config.issuer), {
          headers: { cookie: `archive_session=${token}` },
          redirect: 'manual',
        }),
        async (response) => {
          const body: unknown = await response.json();
          if (response.status === 200 && archiveOkSchema.safeParse(body).success) return;
          const failure = archiveErrorResponseSchema.safeParse(body);
          if (response.status === 401 && failure.success && failure.data.error.code === 'unauthenticated')
            throw unauthenticated();
          throw authUnavailable();
        },
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) throw error;
      throw authUnavailable();
    }
  }
  const [revoked, row] = await Promise.all([
    allowErasureRetry
      ? Promise.resolve(null)
      : databaseCall(() => env.DB.prepare(SQL.revokedSubject).bind(issuer, subject, Date.now()).first()),
    databaseCall(() =>
      env.DB.prepare(SQL.publisher).bind(issuer, subject).first<{
        display_name: string;
        id: string;
      }>(),
    ),
  ]);
  if (revoked !== null) throw unauthenticated();
  return {
    operator,
    publisher: row === null ? null : { displayName: row.display_name, id: row.id },
    subject: { issuer, subject },
  };
}

/** Session required for private routes; anonymous gets 401. */
export function requireSession(session: Session | null): Session {
  if (session === null) throw unauthenticated();
  return session;
}
