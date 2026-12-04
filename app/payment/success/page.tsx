import Link from 'next/link';
import { CheckCircle } from 'lucide-react';

export const metadata = {
  title: 'Payment Successful — LittleWed',
};

export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-600 via-brand-dark to-brand-deep flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-blob shadow-elev-3 p-8 text-center animate-fade-rise">
        <div className="w-16 h-16 mx-auto rounded-full bg-success-soft flex items-center justify-center mb-5">
          <CheckCircle size={32} className="text-success" />
        </div>
        <p className="text-[11px] font-bold tracking-[1.5px] text-brand uppercase mb-1.5">Payment</p>
        <h1 className="font-display text-2xl font-black text-gray-900 mb-2">
          Payment Successful
        </h1>
        <p className="text-sm text-gray-500 leading-relaxed mb-6">
          Thank you! Your credits have been added to your account. It may take a
          moment to reflect in your balance.
        </p>
        <Link
          href="/client/dashboard"
          className="block w-full bg-brand hover:bg-brand-800 text-white text-sm font-bold py-3 px-6 rounded-tap transition-colors shadow-brand-sm"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
