"use client";

import { useEffect, useState } from "react";

export function CurrentYear({ defaultYear = 2027 }: { defaultYear?: number }) {
  const [year, setYear] = useState<number>(defaultYear);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return <span suppressHydrationWarning>{year}</span>;
}