import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

export const instant = false;

export async function GET(request: NextRequest) {
  return purgeAllSessionCookies(request);
}

export async function POST(request: NextRequest) {
  return purgeAllSessionCookies(request);
}

async function purgeAllSessionCookies(request: NextRequest) {
  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();

  const response = NextResponse.json({ success: true, redirect: "/login" });
  const cookieNamesToClear = new Set<string>();

  // Collect all browser cookies currently sent
  for (const cookie of allCookies) {
    cookieNamesToClear.add(cookie.name);
  }

  // Include known fixed names and chunked variations
  const knownPrefixes = [
    "authjs.session-token",
    "__Secure-authjs.session-token",
    "authjs.csrf-token",
    "__Host-authjs.csrf-token",
    "authjs.callback-url",
    "next-auth.session-token",
    "__Secure-next-auth.session-token",
    "next-auth.csrf-token",
    "__Host-next-auth.csrf-token",
    "next-auth.callback-url",
    "session",
    "admin_session",
    "task4cash_session",
    "token",
  ];

  knownPrefixes.forEach((p) => {
    cookieNamesToClear.add(p);
    for (let i = 0; i < 5; i++) {
      cookieNamesToClear.add(`${p}.${i}`);
    }
  });

  for (const name of cookieNamesToClear) {
    // Clear standard cookie
    response.cookies.set(name, "", {
      path: "/",
      maxAge: 0,
      expires: new Date(0),
      httpOnly: true,
      sameSite: "lax",
    });

    // Clear secure variant
    if (name.startsWith("__Secure-") || name.startsWith("__Host-")) {
      response.cookies.set(name, "", {
        path: "/",
        maxAge: 0,
        expires: new Date(0),
        httpOnly: true,
        secure: true,
        sameSite: "lax",
      });
    }
  }

  if (request.method === "GET") {
    const redirectResponse = NextResponse.redirect(new URL("/login", request.url), {
      status: 303,
    });
    for (const cookie of response.cookies.getAll()) {
      redirectResponse.cookies.set(cookie);
    }
    return redirectResponse;
  }

  return response;
}