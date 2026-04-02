import Link from 'next/link';

import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { routes } from '@/shared/constants/routes';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-96px)] max-w-6xl items-center px-6 py-16">
      <div className="space-y-8">
        <PageHeader
          eyebrow="404"
          title="This route does not exist yet."
          description="The sandbox only includes the core routes needed to test local development, Stripe, and Cloud Run deployment."
        />
        <Link href={routes.home}>
          <Button>Back to overview</Button>
        </Link>
      </div>
    </div>
  );
}
