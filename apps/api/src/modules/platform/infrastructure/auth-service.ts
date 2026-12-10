import crypto from "node:crypto";
import type { AuthUser } from "@flowsync/shared-types";
import { PlatformError } from "../domain/errors.js";

const DEFAULT_DEV_SECRET = "flowsync-dev-only-jwt-secret-change-in-production";

export function hashPassword(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plainPassword, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(
  plainPassword: string,
  storedHash: string,
): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(plainPassword, salt, 64);
  const expected = Buffer.from(keyHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(input: string): string {
  const padLen = (4 - (input.length % 4)) % 4;
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(padLen);
  return Buffer.from(normalized, "base64").toString("utf8");
}

export interface VerifiedSession {
  userId: string;
  email: string;
  provider: "local_jwt" | "supabase_jwt";
}

export class AuthService {
  private readonly jwtSecret: string;
  private readonly supabaseUrl?: string;
  private readonly supabaseAnonKey?: string;

  constructor(options?: {
    jwtSecret?: string;
    supabaseUrl?: string;
    supabaseAnonKey?: string;
  }) {
    this.jwtSecret =
      options?.jwtSecret ?? process.env.JWT_SECRET ?? DEFAULT_DEV_SECRET;
    this.supabaseUrl = options?.supabaseUrl ?? process.env.SUPABASE_URL;
    this.supabaseAnonKey =
      options?.supabaseAnonKey ?? process.env.SUPABASE_ANON_KEY;
  }

  issueLocalToken(user: Pick<AuthUser, "id" | "email">, ttlSeconds = 60 * 60 * 12): string {
    const now = Math.floor(Date.now() / 1000);
    const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const payload = base64UrlEncode(
      JSON.stringify({
        sub: user.id,
        email: user.email,
        iss: "flowsync-platform",
        iat: now,
        exp: now + ttlSeconds,
      }),
    );
    const signature = crypto
      .createHmac("sha256", this.jwtSecret)
      .update(`${header}.${payload}`)
      .digest();

    return `${header}.${payload}.${base64UrlEncode(signature)}`;
  }

  async verifyBearerToken(rawToken: string): Promise<VerifiedSession> {
    // 1. Try local HS256 JWT first
    const localSession = this.tryVerifyLocalJwt(rawToken);
    if (localSession) return localSession;

    // 2. Fallback to Supabase Auth verification when configured
    if (
      this.supabaseUrl &&
      this.supabaseAnonKey &&
      !this.supabaseAnonKey.startsWith("your-")
    ) {
      const response = await fetch(`${this.supabaseUrl}/auth/v1/user`, {
        headers: {
          Authorization: `Bearer ${rawToken}`,
          apikey: this.supabaseAnonKey,
        },
      });
      if (response.ok) {
        const payload = (await response.json()) as {
          id?: string;
          email?: string;
        };
        if (payload.id && payload.email) {
          return {
            userId: payload.id,
            email: payload.email.toLowerCase(),
            provider: "supabase_jwt",
          };
        }
      }
    }

    throw new PlatformError(
      401,
      "UNAUTHORIZED",
      "Token de sessão inválido ou expirado.",
    );
  }

  private tryVerifyLocalJwt(token: string): VerifiedSession | null {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    if (!headerB64 || !payloadB64 || !sigB64) return null;

    const expectedSig = base64UrlEncode(
      crypto
        .createHmac("sha256", this.jwtSecret)
        .update(`${headerB64}.${payloadB64}`)
        .digest(),
    );

    const actualBuf = Buffer.from(sigB64);
    const expectedBuf = Buffer.from(expectedSig);
    if (
      actualBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(actualBuf, expectedBuf)
    ) {
      return null;
    }

    try {
      const payload = JSON.parse(base64UrlDecode(payloadB64)) as {
        sub?: string;
        email?: string;
        exp?: number;
      };
      const now = Math.floor(Date.now() / 1000);
      if (!payload.sub || !payload.email) return null;
      if (typeof payload.exp === "number" && payload.exp < now) return null;

      return {
        userId: payload.sub,
        email: payload.email,
        provider: "local_jwt",
      };
    } catch {
      return null;
    }
  }
}
