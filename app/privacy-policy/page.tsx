// app/privacy-policy/page.tsx
import Link from 'next/link';
import { ArrowLeft, Shield } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy - LittleWed',
  description: 'Privacy policy for LittleWed wedding management platform',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="bg-white/90 backdrop-blur border-b border-gray-200/80">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-brand transition-colors">
            <ArrowLeft size={16} /> Back
          </Link>
          <span className="inline-flex items-center gap-2 text-sm font-bold text-brand">
            <Shield size={16} /> LittleWed
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <p className="text-[11px] font-bold tracking-[1.5px] text-brand uppercase mb-1.5">Legal</p>
        <h1 className="font-display text-3xl sm:text-4xl font-black text-gray-900 leading-tight">
          Privacy Policy
        </h1>
        <p className="text-sm text-gray-400 mt-2 pb-6 border-b border-gray-200">
          <strong className="text-gray-500">Last Updated:</strong> August 10, 2026
        </p>

        <div className="mt-8 space-y-7 text-[15px] leading-relaxed text-gray-600">
          <p>
            At <strong className="text-gray-900">LittleWed</strong>, we take your privacy seriously. This
            Privacy Policy explains how we collect, use, and protect your personal information when you use
            our wedding management platform.
          </p>

          <section>
            <h2 className="text-lg font-bold text-brand mb-2">1. Information We Collect</h2>
            <p className="mb-2">We collect the following types of information:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong className="text-gray-800">Account Information:</strong> Your name, email address, phone number, and password when you create an account.</li>
              <li><strong className="text-gray-800">Event Information:</strong> Details about your events, including guest lists, dates, venues, and invitation designs.</li>
              <li><strong className="text-gray-800">Guest Information:</strong> Names, phone numbers, and email addresses of your guests (you are responsible for obtaining their consent).</li>
              <li><strong className="text-gray-800">Communication Data:</strong> Messages sent through our platform, including WhatsApp and SMS communications.</li>
              <li><strong className="text-gray-800">Payment Information:</strong> Billing details for credit purchases (processed through our secure payment partners).</li>
              <li><strong className="text-gray-800">Technical Data:</strong> IP address, browser type, device information, and usage patterns to improve our service.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-brand mb-2">2. How We Use Your Information</h2>
            <p className="mb-2">We use your information to:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Provide and maintain our wedding management services</li>
              <li>Send event invitations and reminders via WhatsApp and SMS</li>
              <li>Process credit purchases and billing</li>
              <li>Improve and personalise your experience</li>
              <li>Provide customer support</li>
              <li>Comply with legal obligations</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-brand mb-2">3. Data Sharing and Third Parties</h2>
            <p className="mb-2">
              We share your data only with trusted third-party service providers that help us operate our platform:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong className="text-gray-800">Meta (WhatsApp):</strong> To send WhatsApp messages and process communications</li>
              <li><strong className="text-gray-800">Twilio / NextSMS:</strong> To send SMS messages</li>
              <li><strong className="text-gray-800">Stripe:</strong> To process credit card payments</li>
              <li><strong className="text-gray-800">Vercel:</strong> To host our website and store data</li>
            </ul>
            <p className="mt-2">We <strong className="text-gray-900">never</strong> sell your personal data to third parties.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-brand mb-2">4. Data Security</h2>
            <p>
              We implement industry-standard security measures to protect your data, including encryption,
              secure servers, and access controls. However, no method of transmission over the Internet is
              100% secure, and we cannot guarantee absolute security.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-brand mb-2">5. Data Retention</h2>
            <p>
              We retain your data for as long as your account is active or as needed to provide you with our
              services. You may request deletion of your data at any time by contacting us.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-brand mb-2">6. Your Rights</h2>
            <p className="mb-2">You have the right to:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Access the personal data we hold about you</li>
              <li>Request corrections to inaccurate data</li>
              <li>Request deletion of your data</li>
              <li>Object to certain data processing activities</li>
              <li>Withdraw consent at any time</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-brand mb-2">7. Cookies</h2>
            <p>
              We use cookies to enhance your experience, remember your preferences, and analyse site traffic.
              You can control cookie settings in your browser preferences.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-brand mb-2">8. Children&apos;s Privacy</h2>
            <p>
              Our services are not intended for children under 13, and we do not knowingly collect data from
              children. If you believe we have collected data from a child, please contact us immediately.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-brand mb-2">9. Changes to This Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. We will notify you of any changes by
              posting the new policy on this page and updating the &quot;Last Updated&quot; date.
            </p>
          </section>

          <section className="rounded-card border border-gray-200 bg-white p-5 sm:p-6 shadow-elev-1">
            <h2 className="text-lg font-bold text-brand mb-2">10. Contact Us</h2>
            <p className="mb-3">
              If you have any questions about this Privacy Policy or how we handle your data, please contact us:
            </p>
            <p className="text-sm">
              <strong className="text-gray-800">Email:</strong> privacy@littlewed.co.tz<br />
              <strong className="text-gray-800">Phone:</strong> +255 632 362 033<br />
              <strong className="text-gray-800">Address:</strong> Mahiri Global Ltd, Dar es Salaam, Tanzania
            </p>
          </section>
        </div>

        <div className="text-center mt-10 text-xs text-gray-400">
          © {new Date().getFullYear()} LittleWed — Beautiful weddings, perfectly managed.
        </div>
      </main>
    </div>
  );
}
