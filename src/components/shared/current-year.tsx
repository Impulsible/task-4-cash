"use client";

import * as React from "react";

function subscribe() {
  return () => {};
}

function getClientYear() {
  return new Date().getFullYear();
}

export function CurrentYear({ fallback = 2026 }: { fallback?: number }) {
  const year = React.useSyncExternalStore(
    subscribe,
    getClientYear,
    () => fallback
  );

  return <span suppressHydrationWarning>{year}</span>;
}