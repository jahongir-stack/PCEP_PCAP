import crypto from "crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

const GUEST_COOKIE_NAME = "pycert_guest";
const GUEST_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getJwtSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      return new TextEncoder().encode("pycert-guest-fallback-secret-key-change-me");
    }
    return new TextEncoder().encode("dev-only-insecure-secret-change-in-production");
  }
  return new TextEncoder().encode(secret);
}

interface GuestTokenPayload {
  userId: string;
  role: "USER";
  username: string;
}

async function signGuestToken(payload: GuestTokenPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    role: payload.role,
    username: payload.username,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${GUEST_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecret());
}

async function verifyGuestToken(token: string): Promise<GuestTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (typeof payload.userId === "string" && typeof payload.username === "string") {
      return {
        userId: payload.userId,
        role: "USER",
        username: payload.username,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Returns the signed guest user from the `pycert_guest` cookie
 * (or creates one when `createIfMissing` is true).
 * Allows taking exams and viewing results without requiring registration/login.
 */
export async function getExamActor(createIfMissing = false) {
  const guestToken = cookies().get(GUEST_COOKIE_NAME)?.value;
  if (guestToken) {
    const payload = await verifyGuestToken(guestToken);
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

  const token = await signGuestToken({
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
