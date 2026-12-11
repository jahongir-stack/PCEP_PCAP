import crypto from "crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

const SESSION_COOKIE_NAME = "pycert_session";
const GUEST_COOKIE_NAME = "pycert_guest";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
const GUEST_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getJwtSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET environment variable must be set (min 16 chars) in production.");
    }
    return new TextEncoder().encode("dev-only-insecure-secret-change-in-production");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export interface SessionPayload {
  userId: string;
  role: "USER" | "ADMIN";
  username: string;
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    role: payload.role,
    username: payload.username,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId === "string" &&
      (payload.role === "USER" || payload.role === "ADMIN") &&
      typeof payload.username === "string"
    ) {
      return {
        userId: payload.userId,
        role: payload.role,
        username: payload.username,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function setSessionCookie(token: string) {
  cookies().set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie() {
  cookies().set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser() {
  const token = cookies().get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      isActive: true,
      emailVerified: true,
      createdAt: true,
    },
  });

  if (!user || !user.isActive) return null;
  return user;
}

/**
 * Returns the logged-in user if present, otherwise returns the signed guest user
 * from the `pycert_guest` cookie (or creates one when `createIfMissing` is true).
 * Allows taking exams and viewing results without requiring registration/login.
 */
export async function getExamActor(createIfMissing = false) {
  const loggedIn = await getCurrentUser();
  if (loggedIn) return loggedIn;

  const guestToken = cookies().get(GUEST_COOKIE_NAME)?.value;
  if (guestToken) {
    const payload = await verifySessionToken(guestToken);
    if (payload) {
      const existingGuest = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          isActive: true,
          emailVerified: true,
          createdAt: true,
        },
      });
      if (existingGuest && existingGuest.isActive) {
        return existingGuest;
      }
    }
  }

  if (!createIfMissing) return null;

  const suffix = crypto.randomBytes(6).toString("hex");
  const guestUsername = `guest_${suffix}`;
  const guestEmail = `guest_${suffix}@guest.local`;
  const randomPasswordHash = await bcrypt.hash(crypto.randomBytes(24).toString("hex"), 10);

  const guest = await prisma.user.create({
    data: {
      username: guestUsername,
      email: guestEmail,
      passwordHash: randomPasswordHash,
      role: "USER",
      isActive: true,
    },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      isActive: true,
      emailVerified: true,
      createdAt: true,
    },
  });

  const token = await signSessionToken({
    userId: guest.id,
    role: "USER",
    username: guest.username,
  });

  cookies().set(GUEST_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: GUEST_MAX_AGE_SECONDS,
  });

  return guest;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    throw new Error("FORBIDDEN");
  }
  return user;
}
