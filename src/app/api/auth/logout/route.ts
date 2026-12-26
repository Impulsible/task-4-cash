/* eslint-disable @typescript-eslint/no-unused-vars */
// src/app/api/auth/logout/route.ts
import { NextRequest, NextResponse } from "next/server";

const COOKIES_TO_CLEAR = [
  "session_user_id",
  "user_id",
  "userId",
  "auth_user_id",
  "session_user_role",
  "task4cash_role",
  "session_token",
  "session",
  "auth_token",
  "authjs.session-token",
  "authjs.csrf-token",
  "authjs.callback-url",
  "next-auth.session-token",
  "next-auth.csrf-token",
  "next-auth.callback-url",
  "__Secure-next-auth.session-token",
  "__Secure-authjs.session-token",
  "__Host-next-auth.csrf-token",
  "__Host-authjs.csrf-token",
];

function clearAllAuthCookies(response: NextResponse) {
  const isProduction = process.env.NODE_ENV === "production";

  for (const cookieName of COOKIES_TO_CLEAR) {
    // 1. Delete standard cookie
    response.cookies.delete(cookieName);

    // 2. Explicitly overwrite with expired timestamp
    response.cookies.set(cookieName, "", {
      path: "/",
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 0,
      expires: new Date(0),
    });

    // 3. Clear non-httpOnly variant (e.g. task4cash_role)
    response.cookies.set(cookieName, "", {
      path: "/",
      httpOnly: false,
      secure: isProduction,
      sameSite: "lax",
      maxAge: 0,
      expires: new Date(0),
    });
  }
}

// Handle fetch/axios POST requests from buttons or menus
export async function POST(req: NextRequest) {
  try {
    const response = NextResponse.json(
      {
        success: true,
        message: "Logged out successfully",
        redirectUrl: "/login",
      },
      { status: 200 }
    );

    clearAllAuthCookies(response);
    return response;
  } catch (error) {
    console.error("[LOGOUT_POST_ERROR]:", error);
    const fallbackResponse = NextResponse.json(
      { success: false, message: "Error during logout" },
      { status: 500 }
    );
    clearAllAuthCookies(fallbackResponse);
    return fallbackResponse;
  }
}

// Handle direct browser GET navigation (e.g. clicking <a href="/api/auth/logout">)
export async function GET(req: NextRequest) {
  const loginUrl = new URL("/login", req.url);
  loginUrl.searchParams.set("logged_out", "true");

  const response = NextResponse.redirect(loginUrl);
  clearAllAuthCookies(response);
  return response;
}