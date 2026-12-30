"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  MODE_COOKIE_NAME,
  MODE_COOKIE_MAX_AGE,
  UserMode,
} from "@/lib/constants/mode";

export async function getActiveMode(): Promise<UserMode> {
  const cookieStore = await cookies();
  const rawMode = cookieStore.get(MODE_COOKIE_NAME)?.value?.toLowerCase();
  if (rawMode === "tasker") return "tasker";
  return "client";
}

export async function switchModeAction(
  newMode: UserMode | "customer"
): Promise<{ success: boolean; mode: UserMode; redirectUrl: string }> {
  const normalized: UserMode = newMode === "tasker" ? "tasker" : "client";
  const cookieStore = await cookies();

  // 1. Primary mode cookie
  cookieStore.set(MODE_COOKIE_NAME, normalized, {
    maxAge: MODE_COOKIE_MAX_AGE,
    path: "/",
    sameSite: "lax",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
  });

  // 2. Compatibility cookies
  const roleVal = normalized === "client" ? "customer" : "tasker";
  cookieStore.set("task4cash_role", roleVal, {
    maxAge: MODE_COOKIE_MAX_AGE,
    path: "/",
    sameSite: "lax",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
  });

  cookieStore.set("session_user_role", roleVal, {
    maxAge: MODE_COOKIE_MAX_AGE,
    path: "/",
    sameSite: "lax",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
  });

  revalidatePath("/", "layout");

  const redirectUrl =
    normalized === "tasker" ? "/tasker/dashboard" : "/dashboard";

  return { success: true, mode: normalized, redirectUrl };
}