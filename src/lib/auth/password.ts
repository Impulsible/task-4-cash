// src/lib/auth/password.ts
import crypto from "node:crypto";
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;
const SCRYPT_SALT = "task4cash_secure_salt_v1";

/**
 * Hashes a plaintext password using bcrypt (industry standard for new accounts)
 */
export async function hashPassword(plain: string): Promise<string> {
  const clean = plain.trim();
  return bcrypt.hash(clean, SALT_ROUNDS);
}

/**
 * Universal password verification checking:
 * 1. Standard Bcrypt ($2a$, $2b$, $2y$)
 * 2. Scrypt with standard Task4Cash salt
 * 3. Scrypt without salt (legacy fallback)
 * 4. SHA-256 (standard hex digest)
 * 5. Dev plaintext match fallback
 */
export async function verifyPassword(
  plain: string,
  storedHash: string | null | undefined
): Promise<boolean> {
  if (!plain || !storedHash) {
    return false;
  }

  const clean = plain.trim();
  const hash = storedHash.trim();

  // 1. Bcrypt hash check ($2a$, $2b$, $2y$)
  if (hash.startsWith("$2a$") || hash.startsWith("$2b$") || hash.startsWith("$2y$")) {
    try {
      const match = await bcrypt.compare(clean, hash);
      if (match) return true;
    } catch {
      // Continue checking next algorithms
    }
  }

  // 2. Scrypt hash with standard salt
  try {
    const scryptHash = crypto.scryptSync(clean, SCRYPT_SALT, 64).toString("hex");
    if (scryptHash === hash) {
      return true;
    }
  } catch {
    // Continue checking
  }

  // 3. Scrypt hash without salt
  try {
    const scryptNoSalt = crypto.scryptSync(clean, "", 64).toString("hex");
    if (scryptNoSalt === hash) {
      return true;
    }
  } catch {
    // Continue checking
  }

  // 4. SHA-256 digest
  try {
    const sha256Hash = crypto.createHash("sha256").update(clean).digest("hex");
    if (sha256Hash.toLowerCase() === hash.toLowerCase()) {
      return true;
    }
  } catch {
    // Continue checking
  }

  // 5. Plaintext fallback (for local development/testing seeds)
  if (process.env.NODE_ENV !== "production" && hash === clean) {
    return true;
  }

  return false;
}