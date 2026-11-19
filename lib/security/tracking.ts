// ==============================================================================
// DR's Coffee — Tracking Token & Cryptographic Utilities
// File: lib/security/tracking.ts
// Handles generation and SHA-256 hashing of customer order tracking tokens.
// ==============================================================================

import crypto from 'crypto';

/**
 * Generates a secure, URL-safe random tracking token.
 * Contains 32 bytes of cryptographically strong randomness.
 */
export function generateTrackingToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

/**
 * Computes the SHA-256 hash of a tracking token for secure database storage.
 * The raw token is delivered to the customer; only the hash is persisted.
 */
export function hashTrackingToken(token: string): string {
  if (!token || typeof token !== 'string') {
    throw new Error('Tracking token must be a non-empty string.');
  }
  return crypto.createHash('sha256').update(token.trim()).digest('hex');
}

/**
 * Verifies a customer-provided token against the stored hash in constant time.
 */
export function verifyTrackingToken(token: string, storedHash: string): boolean {
  if (!token || !storedHash) return false;
  try {
    const computedHash = hashTrackingToken(token);
    const bufA = Buffer.from(computedHash, 'hex');
    const bufB = Buffer.from(storedHash, 'hex');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}
