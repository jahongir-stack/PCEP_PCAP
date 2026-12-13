import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_STATE_COOKIE,
  getAllowedAdminEmail,
  isGoogleOAuthConfigured,
  signAdminToken,
} from "@/lib/admin-auth";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || url.origin;

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(`${origin}/admin?error=oauth_not_configured`);
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expectedState = cookies().get(ADMIN_STATE_COOKIE)?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${origin}/admin?error=invalid_state`);
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}/admin?error=token_exchange_failed`);
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${origin}/admin?error=token_missing`);
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userRes.ok) {
      return NextResponse.redirect(`${origin}/admin?error=userinfo_failed`);
    }

    const userInfo = (await userRes.json()) as {
      email?: string;
      email_verified?: boolean;
    };

    const email = (userInfo.email || "").trim().toLowerCase();
    if (!userInfo.email_verified || email !== getAllowedAdminEmail()) {
      const denied = NextResponse.redirect(
        `${origin}/admin?error=unauthorized&email=${encodeURIComponent(email)}`
      );
      denied.cookies.delete(ADMIN_STATE_COOKIE);
      return denied;
    }

    const jwt = await signAdminToken(email);
    const res = NextResponse.redirect(`${origin}/admin`);
    res.cookies.delete(ADMIN_STATE_COOKIE);
    res.cookies.set(ADMIN_COOKIE_NAME, jwt, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });
    return res;
  } catch {
    return NextResponse.redirect(`${origin}/admin?error=oauth_error`);
  }
}
