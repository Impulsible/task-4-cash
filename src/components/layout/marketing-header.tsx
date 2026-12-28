import * as React from "react";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  MarketingHeaderClient,
  type HeaderUser,
} from "./marketing-header-client";

export async function MarketingHeader() {
  // Opts this component into request-time streaming within Suspense
  await connection();

  const user = await getCurrentUser().catch(() => null);

  const headerUser: HeaderUser | null = user
    ? {
        id: user.id,
        name: user.name ?? null,
        email: user.email ?? null,
        role: user.role ?? "customer",
      }
    : null;

  return <MarketingHeaderClient user={headerUser} />;
}

export default MarketingHeader;