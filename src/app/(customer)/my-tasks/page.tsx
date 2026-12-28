import { redirect } from 'next/navigation';

interface MyTasksRedirectProps {
  searchParams: Promise<{
    tab?: string;
    status?: string;
    q?: string;
  }>;
}

export default async function MyTasksPage({ searchParams }: MyTasksRedirectProps) {
  const params = await searchParams;
  const query = new URLSearchParams();

  // Map legacy 'status' or 'tab' params to the dashboard's tab filter
  const activeTab = params.tab || params.status;
  if (activeTab) {
    query.set('tab', activeTab);
  }

  if (params.q?.trim()) {
    query.set('q', params.q.trim());
  }

  const queryString = query.toString();
  const destination = queryString ? `/dashboard?${queryString}` : '/dashboard';

  redirect(destination);
}