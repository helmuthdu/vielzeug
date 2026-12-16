import { type JWTVerifyGetKey, jwtVerify } from 'jose';
import {
  ARCHIVE_OPERATOR_ROLE,
  isWellFormedText,
  OPERATOR_SESSION_MAX_AGE_SECONDS,
  SESSION_MAX_AGE_SECONDS,
} from '../contract';
import { unauthenticated } from './http';

export const SESSION_JWT_CLOCK_TOLERANCE_SECONDS = 5;
const SUBJECT_MAX_CHARS = 256;

export interface VerifiedSessionClaims {
  issuer: string;
  operator: boolean;
  sessionVersion: number;
  subject: string;
}

/**
 * Verifies an RS256 session JWT's signature and claim invariants shared by both
 * the catalog Worker and the identity issuer. Throws JOSE errors for signature/JWKS
 * faults (callers map provider outages vs token errors) and ApiError(401) for
 * invalid claim values.
 */
export async function verifySessionJwt(
  token: string,
  keySet: JWTVerifyGetKey,
  options: { audience: string; issuer: string },
): Promise<VerifiedSessionClaims> {
  const { payload } = await jwtVerify(token, keySet, {
    algorithms: ['RS256'],
    audience: options.audience,
    clockTolerance: SESSION_JWT_CLOCK_TOLERANCE_SECONDS,
    issuer: options.issuer,
    maxTokenAge: SESSION_MAX_AGE_SECONDS,
    requiredClaims: ['sub', 'iss', 'aud', 'iat', 'exp', 'sessionVersion'],
  });
  const subject = payload.sub;
  const issuer = payload.iss;
  const iat = payload.iat;
  const version = payload.sessionVersion;
  if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 0) throw unauthenticated();
  if (
    typeof subject !== 'string' ||
    subject.length === 0 ||
    subject.length > SUBJECT_MAX_CHARS ||
    !isWellFormedText(subject)
  ) {
    throw unauthenticated();
  }
  if (typeof issuer !== 'string') throw unauthenticated();
  if (typeof iat !== 'number' || iat * 1000 > Date.now() + SESSION_JWT_CLOCK_TOLERANCE_SECONDS * 1000) {
    throw unauthenticated();
  }
  // Least authority: a malformed roles claim grants nothing, and operator authority
  // only ever comes from this verified, audience- and issuer-checked token.
  const operator = Array.isArray(payload.roles) && payload.roles.includes(ARCHIVE_OPERATOR_ROLE);
  if (
    operator &&
    (typeof payload.exp !== 'number' ||
      payload.exp - iat > OPERATOR_SESSION_MAX_AGE_SECONDS ||
      Date.now() / 1000 - iat > OPERATOR_SESSION_MAX_AGE_SECONDS + SESSION_JWT_CLOCK_TOLERANCE_SECONDS)
  ) {
    throw unauthenticated();
  }
  return { issuer, operator, sessionVersion: version, subject };
}
