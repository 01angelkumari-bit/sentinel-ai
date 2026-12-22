"use client";

import Link from "next/link";

export default function DashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#070c14] px-6 text-slate-100">
      <section role="alert" className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#101722] p-6">
        <h1 className="text-xl font-semibold">Dashboard temporarily unavailable</h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          The dashboard could not load its data. Retry the request or return to dataset management.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button onClick={reset} className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium">Try again</button>
          <Link href="/onboarding?manage=1" className="rounded-lg border border-slate-700 px-4 py-2 text-sm">Manage datasets</Link>
        </div>
      </section>
    </main>
  );
}
