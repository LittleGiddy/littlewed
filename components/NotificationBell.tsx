'use client';
import { useEffect, useState, useRef } from 'react';
import { Bell, BellOff, CheckCircle, XCircle, Info, AlertTriangle } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useReducedMotion } from '@/lib/motion';

interface Notification {
  id: string;
  title: string;
  message: string | null;
  type: 'info' | 'success' | 'warning' | 'alert';
  link: string | null;
  createdAt: string;
  isRead: boolean;
}

const TYPE_ICON: Record<string, { Icon: typeof Info; cls: string; bg: string }> = {
  success: { Icon: CheckCircle, cls: 'text-success', bg: 'bg-success-soft' },
  warning: { Icon: AlertTriangle, cls: 'text-warn', bg: 'bg-warn-soft' },
  alert: { Icon: XCircle, cls: 'text-danger', bg: 'bg-danger-soft' },
  CREDIT_GRANTED: { Icon: CheckCircle, cls: 'text-brand', bg: 'bg-brand-soft' },
  CREDIT_REQUEST: { Icon: Info, cls: 'text-warn', bg: 'bg-warn-soft' },
  CREDIT_REJECTED: { Icon: XCircle, cls: 'text-danger', bg: 'bg-danger-soft' },
  GUEST_EDIT_REQUEST: { Icon: AlertTriangle, cls: 'text-warn', bg: 'bg-warn-soft' },
  info: { Icon: Info, cls: 'text-brand', bg: 'bg-brand-soft' },
};

export default function NotificationBell() {
  const { data: session } = useSession();
  const reduced = useReducedMotion();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchNotifications = async () => {
    if (!session) return;
    try {
      const res = await fetch('/api/notifications', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (error) {
      console.error('Failed to fetch notifications', error);
    }
  };

  useEffect(() => {
    void fetchNotifications();
    intervalRef.current = setInterval(() => void fetchNotifications(), 15000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [session]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAsRead = async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: 'PATCH', credentials: 'include' });
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (error) {
      console.error('Failed to mark as read', error);
    }
  };

  const markAllAsRead = async () => {
    if (notifications.length === 0) return;
    try {
      await Promise.all(notifications.map(n =>
        fetch(`/api/notifications/${n.id}/read`, { method: 'PATCH', credentials: 'include' })
      ));
      setNotifications([]);
    } catch (error) {
      console.error('Failed to mark all as read', error);
    }
  };

  const unreadCount = notifications.length;

  if (!session) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={isOpen}
        className="relative h-10 w-10 rounded-full flex items-center justify-center text-gray-600 hover:bg-brand-soft hover:text-brand transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-danger rounded-full border-2 border-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: reduced ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 mt-2 w-[min(calc(100vw-2rem),24rem)] bg-white rounded-card shadow-elev-3 border border-gray-200/80 overflow-hidden z-50 animate-fade-rise"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-gray-900 text-sm">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="inline-flex items-center rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand">
                    {unreadCount}
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllAsRead()}
                  className="text-xs font-semibold text-brand hover:text-brand-800 transition-colors"
                >
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
              {notifications.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <div className="w-12 h-12 rounded-blob bg-brand-soft text-brand grid place-items-center mx-auto mb-3">
                    <BellOff className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-semibold text-gray-800">All caught up!</p>
                  <p className="text-xs text-gray-400 mt-1">No new notifications</p>
                </div>
              ) : (
                notifications.map((n) => {
                  const st = TYPE_ICON[n.type] ?? TYPE_ICON.info;
                  const Icon = st.Icon;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      className="w-full px-4 py-3 hover:bg-gray-50 active:bg-brand-50 transition-colors text-left flex items-start gap-3"
                      onClick={() => {
                        void markAsRead(n.id);
                        if (n.link) window.location.href = n.link;
                      }}
                    >
                      <span className={`w-8 h-8 rounded-tap shrink-0 mt-0.5 flex items-center justify-center ${st.bg} ${st.cls}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-semibold text-gray-900 truncate">{n.title}</span>
                        {n.message && <span className="block text-xs text-gray-500 truncate mt-0.5">{n.message}</span>}
                        <span className="block text-[10px] text-gray-400 mt-1">
                          {new Date(n.createdAt).toLocaleString()}
                        </span>
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {notifications.length > 0 && (
              <div className="border-t border-gray-100 px-4 py-2.5 text-center">
                <Link
                  href={(session.user as { role?: string })?.role === 'SUPER_ADMIN' ? '/admin/notifications' : '/client/notifications'}
                  className="text-xs font-semibold text-brand hover:text-brand-800 transition-colors"
                >
                  View all notifications
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
