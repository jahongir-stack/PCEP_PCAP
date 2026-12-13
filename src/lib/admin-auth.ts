import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

export const ADMIN_COOKIE_NAME = "pycert_admin_token";
export const ADMIN_STATE_COOKIE = "pycert_admin_oauth_state";

export function getAllowedAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || "hellojahongir@gmail.com").trim().toLowerCase();
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ||
    process.env.DATABASE_URL ||
    "pycert-admin-fallback-secret-change-in-prod-32chars";
  return new TextEncoder().encode(secret);
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export async function signAdminToken(email: string): Promise<string> {
  return new SignJWT({ email: email.toLowerCase(), role: "ADMIN" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getSecretKey());
}

export async function verifyAdminToken(token: string): Promise<{ email: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
    if (!email || email !== getAllowedAdminEmail()) {
      return null;
    }
    return { email };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<{ email: string } | null> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    if (!token) return null;
    return await verifyAdminToken(token);
  } catch {
    return null;
  }
}
