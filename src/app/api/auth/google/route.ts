import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import {
  ADMIN_STATE_COOKIE,
  getAllowedAdminEmail,
  isGoogleOAuthConfigured,
} from "@/lib/admin-auth";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || url.origin;

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(`${origin}/admin?error=oauth_not_configured`);
  }

  const state = randomBytes(24).toString("hex");
  const redirectUri = `${origin}/api/auth/google/callback`;

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
    login_hint: getAllowedAdminEmail(),
    state,
  });

  const res = NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
  res.cookies.set(ADMIN_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 10,
  });
  return res;
}
