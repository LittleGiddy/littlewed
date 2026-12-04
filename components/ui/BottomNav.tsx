// components/ui/BottomNav.tsx
'use client';

import { useState, type ComponentType } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { MoreHorizontal } from 'lucide-react';
import { useReducedMotion } from '@/lib/motion';
import AppBottomSheet from './AppBottomSheet';

export type BottomNavItem = {
  path: string;
  icon: ComponentType<{ size?: number | string; className?: string; strokeWidth?: number }>;
  label: string;
};

/**
 * Mobile tab bar, shown only below the `lg` breakpoint where the sidebar
 * drawer takes over. All destinations remain reachable.
 */
export default function BottomNav({
  items,
  primaryCount = 4,
}: {
  items: BottomNavItem[];
  /** How many items fit comfortably as tabs (4 is the safe maximum). */
  primaryCount?: number;
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const reduced = useReducedMotion();

  if (items.length === 0) return null;

  const isActive = (path: string) =>
    pathname === path || (pathname.startsWith(`${path}/`) && path !== '/client/dashboard');

  const primary = items.slice(0, primaryCount);
  const overflow = items.slice(primaryCount);
  const overflowActive = overflow.some((item) => isActive(item.path));

  return (
    <>
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200/80 bg-white/96 backdrop-blur-xl lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <ul className="mx-auto flex h-[60px] max-w-3xl items-stretch px-1">
          {primary.map((item) => {
            const active = isActive(item.path);
            return (
              <li key={item.path} className="flex-1">
                <Link
                  href={item.path}
                  aria-current={active ? 'page' : undefined}
                  className="group flex h-full flex-col items-center justify-center gap-1 no-underline transition-colors duration-150"
                >
                  <span className="relative grid h-7 w-11 place-items-center">
                    {active ? (
                      <motion.span
                        layoutId="bottom-nav-pill"
                        aria-hidden="true"
                        className="absolute inset-x-0 -bottom-0.5 top-0 rounded-lg bg-brand/[0.08]"
                        transition={
                          reduced ? { duration: 0 } : { type: 'spring', damping: 28, stiffness: 360 }
                        }
                      />
                    ) : null}
                    <item.icon
                      size={20}
                      strokeWidth={active ? 2.1 : 1.8}
                      className={`relative z-10 transition-colors duration-150 ${
                        active ? 'text-brand' : 'text-gray-400 group-hover:text-gray-600'
                      }`}
                    />
                  </span>
                  <span
                    className={`relative z-10 text-[10px] font-semibold leading-none tracking-[0.01em] transition-colors duration-150 ${
                      active ? 'text-brand' : 'text-gray-400 group-hover:text-gray-600'
                    }`}
                  >
                    {item.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 h-[2px] w-4 rounded-full transition-colors ${
                      active ? 'bg-brand' : 'bg-transparent'
                    }`}
                  />
                </Link>
              </li>
            );
          })}

          {overflow.length > 0 ? (
            <li className="flex-1">
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                aria-expanded={moreOpen}
                aria-haspopup="dialog"
                className="group flex h-full w-full flex-col items-center justify-center gap-1 transition-colors duration-150"
              >
                <span className="relative grid h-7 w-11 place-items-center">
                  {overflowActive ? (
                    <span aria-hidden="true" className="absolute inset-x-0 -bottom-0.5 top-0 rounded-lg bg-brand/[0.08]" />
                  ) : null}
                  <MoreHorizontal
                    size={20}
                    strokeWidth={1.8}
                    className={`relative z-10 transition-colors ${
                      overflowActive ? 'text-brand' : 'text-gray-400 group-hover:text-gray-600'
                    }`}
                  />
                </span>
                <span
                  className={`relative z-10 text-[10px] font-semibold leading-none tracking-[0.01em] transition-colors ${
                    overflowActive ? 'text-brand' : 'text-gray-400 group-hover:text-gray-600'
                  }`}
                >
                  More
                </span>
                <span
                  aria-hidden="true"
                  className={`mt-0.5 h-[2px] w-4 rounded-full transition-colors ${
                    overflowActive ? 'bg-brand' : 'bg-transparent'
                  }`}
                />
              </button>
            </li>
          ) : null}
        </ul>
      </nav>

      <AppBottomSheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        title="More"
        description="Everything else in your workspace."
      >
        <ul className="-mx-1 space-y-1">
          {overflow.map((item) => {
            const active = isActive(item.path);
            return (
              <li key={item.path}>
                <Link
                  href={item.path}
                  onClick={() => setMoreOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[52px] items-center gap-3.5 rounded-xl px-3 no-underline transition-colors duration-150 ${
                    active ? 'bg-brand-soft text-brand' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-xl ${
                      active ? 'bg-brand text-white' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    <item.icon size={18} strokeWidth={1.8} />
                  </span>
                  <span className="text-[15px] font-semibold">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </AppBottomSheet>
    </>
  );
}
