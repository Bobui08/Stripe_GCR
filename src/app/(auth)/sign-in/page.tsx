import { PageHeader } from '@/components/common/page-header';
import { SectionCard } from '@/components/common/section-card';

export default function SignInPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <PageHeader
        eyebrow="Placeholder auth"
        title="Authentication is intentionally left minimal in this sandbox."
        description="When you are ready, this route group is where Auth.js or your chosen identity flow can be added without affecting billing or infrastructure layers."
      />

      <div className="mt-8">
        <SectionCard
          title="Why this is empty"
          description="The current goal is Stripe and Cloud Run validation. Auth is prepared as a route boundary, but not coupled into the first runnable version."
        >
          <p className="text-sm leading-6 text-slate-700">
            Keeping auth out of the first pass reduces setup noise and makes the payment flow easier to isolate.
          </p>
        </SectionCard>
      </div>
    </div>
  );
}
