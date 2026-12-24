import * as React from 'react';
import { getCurrentUser } from '@/lib/auth/session';
import { MarketingHeaderClient, type HeaderUser } from './marketing-header-client';

export async function MarketingHeader() {
  const user = await getCurrentUser();

  const headerUser: HeaderUser | null = user
    ? {
        id: user.id,
        name: user.name ?? null,
        email: user.email ?? null,
        role: user.role ?? 'customer',
      }
    : null;

  return <MarketingHeaderClient user={headerUser} />;
}

export default MarketingHeader;