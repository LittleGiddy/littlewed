// app/check-in/success/page.tsx
import Link from 'next/link';
import { CircleCheck } from 'lucide-react';

export default async function CheckInSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string }>;
}) {
  const { name } = await searchParams;

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-600 via-brand-dark to-brand-deep flex items-center justify-center p-4">
      <div className="bg-white rounded-blob shadow-elev-3 max-w-md w-full p-8 sm:p-10 text-center animate-fade-rise">
        <div className="w-20 h-20 mx-auto rounded-full bg-success-soft grid place-items-center">
          <CircleCheck size={48} className="text-success" aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-2xl font-black text-gray-900 tracking-tight">You&apos;re checked in</h1>
        <p className="mt-2 text-gray-600">
          {name ? (
            <>
              Welcome, <span className="font-semibold text-gray-900">{name}</span>!
            </>
          ) : (
            'Your card has been accepted.'
          )}
        </p>
        <p className="mt-6 text-sm text-gray-500">Please keep this screen for the event staff.</p>
        <Link
          href="/"
          className="mt-8 inline-flex items-center justify-center rounded-tap bg-brand px-6 py-3 font-semibold text-white transition hover:bg-brand-800 shadow-brand-sm"
        >
          Done
        </Link>
      </div>
    </div>
  );
}
