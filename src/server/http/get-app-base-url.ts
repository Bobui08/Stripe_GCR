import 'server-only';

import { headers } from 'next/headers';

import { env } from '@/server/env/env';

export async function getAppBaseUrl() {
  const headerStore = await headers();
  const host = headerStore.get('x-forwarded-host') ?? headerStore.get('host');
  const protocol = headerStore.get('x-forwarded-proto') ?? 'http';

  if (host) {
    return `${protocol}://${host}`;
  }

  return env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
}
