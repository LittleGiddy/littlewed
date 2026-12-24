'use client';
import { motion } from 'framer-motion';
import { Heart, Mail, Phone, Calendar, Users, QrCode, MessageCircle, Shield, Award, Clock } from 'lucide-react';
import Link from 'next/link';
import { AppCard, useReducedMotion } from '@/components/ui';

export default function AboutPage() {
  const reduce = useReducedMotion();
  const features = [
    {
      icon: <MessageCircle className="w-6 h-6" />,
      title: 'WhatsApp & SMS Invitations',
      description: 'Send beautiful invitations via WhatsApp or SMS with real-time delivery tracking.',
    },
    {
      icon: <QrCode className="w-6 h-6" />,
      title: 'QR Code Check-In',
      description: 'Guests check in instantly using unique QR codes - no paper lists, no delays.',
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: 'Guest Management',
      description: 'Import, segment, and manage your guest list with ease. Track RSVPs and dietary preferences.',
    },
    {
      icon: <Calendar className="w-6 h-6" />,
      title: 'Event Dashboard',
      description: 'Real-time overview of check-ins, guest counts, and event analytics at a glance.',
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: 'Secure & Private',
      description: 'Your data is encrypted and stored securely. Only you and your team have access.',
    },
    {
      icon: <Award className="w-6 h-6" />,
      title: 'Custom Invitation Cards',
      description: 'Design personalized digital cards that match your wedding theme perfectly.',
    },
  ];

  const fade = (delay = 0) =>
    reduce
      ? {}
      : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, delay } };

  return (
    <div className="min-h-screen bg-canvas">
      <div className="relative overflow-hidden bg-gradient-to-br from-brand via-brand-dark to-brand-deep text-white">
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="absolute top-16 left-8 w-72 h-72 bg-white/10 rounded-full blur-3xl" />
          <div className="absolute bottom-8 right-8 w-96 h-96 bg-brand-500/30 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-24 text-center">
          <motion.div {...fade(0)}>
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 mb-6 border border-white/10">
              <Heart className="w-4 h-4 text-white/90" />
              <span className="text-sm font-medium">Built for Tanzanian weddings</span>
            </div>
            <img
              src="/_Little Wed Logo.svg"
              alt="Little Wed"
              className="h-20 md:h-24 w-auto mx-auto mb-5"
            />
            <p className="text-base md:text-lg text-white/80 max-w-2xl mx-auto leading-relaxed">
              The complete wedding management platform for modern couples and event planners.
            </p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
        <motion.div {...fade(0.1)} className="text-center mb-16">
          <p className="text-[11px] font-bold tracking-[1.5px] text-brand uppercase mb-2">Our Mission</p>
          <h2 className="font-display text-3xl md:text-4xl font-black text-gray-900 mb-4">
            Planning that feels <span className="text-brand">effortless</span>
          </h2>
          <div className="w-16 h-1 bg-brand rounded-full mx-auto mb-6" />
          <p className="text-gray-600 max-w-3xl mx-auto text-base md:text-lg leading-relaxed">
            We believe every couple deserves a stress-free wedding planning experience.
            LittleWed brings together guest management, invitations, and real-time check-ins
            into one beautiful platform - so you can focus on what truly matters.
          </p>
        </motion.div>

        <div className="mb-16">
          <div className="text-center mb-10">
            <p className="text-[11px] font-bold tracking-[1.5px] text-brand uppercase mb-2">Features</p>
            <h2 className="font-display text-3xl md:text-4xl font-black text-gray-900">
              What you get
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((feature, idx) => (
              <motion.div
                key={feature.title}
                {...(reduce ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, delay: idx * 0.04 } })}
              >
                <AppCard className="h-full hover:shadow-elev-2 transition-shadow duration-150">
                  <div className="w-12 h-12 rounded-tap bg-brand-soft flex items-center justify-center text-brand mb-4">
                    {feature.icon}
                  </div>
                  <h3 className="text-base font-bold text-gray-900 mb-2">{feature.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{feature.description}</p>
                </AppCard>
              </motion.div>
            ))}
          </div>
        </div>

        <motion.div {...fade(0.2)}>
          <AppCard padded={false} className="overflow-hidden">
            <div className="grid md:grid-cols-2 gap-0">
              <div className="bg-gradient-to-br from-brand to-brand-700 p-8 md:p-10 text-white">
                <p className="text-[11px] font-bold tracking-[1.5px] text-white/70 uppercase mb-2">Support</p>
                <h3 className="font-display text-2xl font-black mb-3">Need Help?</h3>
                <p className="text-white/80 mb-6 leading-relaxed text-sm">
                  Our support team is here to assist you with any questions about the platform, event setup, or technical issues.
                </p>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-tap bg-white/10 flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <p className="text-xs text-white/60">Call / WhatsApp</p>
                      <p className="font-medium text-sm">+255 769 999 902</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-tap bg-white/10 flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <p className="text-xs text-white/60">Email</p>
                      <p className="font-medium text-sm">hello@littlewed.com</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-8 md:p-10 bg-white">
                <h3 className="font-display text-2xl font-black text-gray-900 mb-3">Get in Touch</h3>
                <p className="text-gray-600 mb-6 text-sm leading-relaxed">
                  Whether you&apos;re planning your own wedding or helping clients, we&apos;d love to hear from you.
                </p>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <Clock className="w-5 h-5 text-brand flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-gray-600">
                      <span className="font-semibold text-gray-800">Response time:</span> Within 24 hours on business days.
                    </p>
                  </div>
                </div>
                <div className="mt-6 pt-6 border-t border-gray-100">
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 text-brand font-semibold hover:gap-3 transition-all text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand rounded-tap"
                  >
                    Send us a message &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </AppCard>
        </motion.div>

        <div className="text-center mt-10 text-xs text-gray-400">
          <p>&copy; {new Date().getFullYear()} LittleWed - Beautiful weddings, perfectly managed.</p>
        </div>
      </div>
    </div>
  );
}
