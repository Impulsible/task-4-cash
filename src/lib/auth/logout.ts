// src/lib/auth/logout.ts
"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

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
];

export async function logoutAction() {
  const cookieStore = await cookies();

  for (const cookieName of COOKIES_TO_CLEAR) {
    try {
      cookieStore.delete(cookieName);
      cookieStore.set(cookieName, "", {
        path: "/",
        maxAge: 0,
        expires: new Date(0),
      });
    } catch {
      // Ignore errors for individual cookies
    }
  }

  redirect("/login");
}