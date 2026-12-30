import * as React from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getActiveMode } from "@/actions/mode.actions";
import {
  MarketingHeaderClient,
  type HeaderUser,
} from "./marketing-header-client";

export async function MarketingHeader() {
  await connection();

  const [user, activeMode] = await Promise.all([
    getCurrentUser().catch(() => null),
    getActiveMode().catch(() => "client" as const),
  ]);

  const isAdmin =
    user?.role === "admin" ||
    user?.email?.toLowerCase() === "admin@task4cash.com.ng";

  const headerUser: HeaderUser | null = user
    ? {
        id: user.id,
        name: user.name ?? null,
        email: user.email ?? null,
        role: isAdmin ? "admin" : (user.role ?? "customer"),
      }
    : null;

  return (
    <MarketingHeaderClient
      user={headerUser}
      initialMode={activeMode}
    />
  );
}

export default MarketingHeader;