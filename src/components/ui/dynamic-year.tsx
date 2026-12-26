'use client';

import { useEffect, useState } from 'react';

export function DynamicYear({ fallback = 2025 }: { fallback?: number }) {
  const [year, setYear] = useState<number>(fallback);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setYear(new Date().getFullYear());
  }, []);

  return <span suppressHydrationWarning>{year}</span>;
}