'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[var(--background)] p-6 text-[var(--foreground)]">
        <div className="max-w-xl rounded-[28px] border border-[var(--border)] bg-white p-8 shadow-xl">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--brand)]">Application error</p>
          <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-semibold text-slate-950">
            Something went wrong.
          </h1>
          <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{error.message}</p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 inline-flex rounded-full bg-[var(--brand)] px-5 py-3 text-sm font-semibold text-white"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
