/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import * as React from "react";

export function CurrentYear({ fallback = 2025 }: { fallback?: number }) {
  const [year, setYear] = React.useState<number>(fallback);

  React.useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return <span suppressHydrationWarning>{year}</span>;
}