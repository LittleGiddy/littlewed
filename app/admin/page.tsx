import { getServerSession } from '@/lib/authGuard';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';
import {
  Building2, Users, CreditCard, UserCheck, UserCog,
  TrendingUp, ArrowUpRight, ChevronRight, Activity, Bell, AlertTriangle,
} from 'lucide-react';
import Link from 'next/link';
import { ActivityFeed } from './components/ActivityFeed';
import AppPageHeader from '@/components/ui/AppPageHeader';
import AppCard, { AppCardTitle } from '@/components/ui/AppCard';
import AppChip from '@/components/ui/AppChip';
import { AppStat } from '@/components/ui/AppSection';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
  const session = await getServerSession(authOptions);
  if (!session || session.user?.role !== 'SUPER_ADMIN') redirect('/login');

  const [tenants, pendingUsers, totalStaff, totalCredits, messageFailure24h, pendingCreditRequests, pushSubscribers, todayCheckIns] = await Promise.all([
    prisma.tenant.findMany({
      include: { users: true },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.user.count({ where: { isActive: false, role: 'CLIENT' } }),
    prisma.user.count({ where: { role: 'STAFF' } }),
    prisma.tenant.aggregate({ _sum: { credits: true } }),
    prisma.messageLog.count({
      where: {
        status: { in: ['FAILED', 'REJECTED'] },
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
    }),
    prisma.creditRequest.count({ where: { status: 'PENDING' } }),
    prisma.pushSubscription.count(),
    prisma.guest.count({ where: { checkedInAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } } }),
  ]);

  const activeSubscriptions = tenants.filter(t => t.subscriptionStatus === 'active').length;
  const totalUsers = tenants.reduce((acc, t) => acc + t.users.length, 0);
  const totalCreditsSum = totalCredits._sum?.credits ?? 0;
  const inactiveTenants = tenants.length - activeSubscriptions;
  const lowCreditTenants = tenants.filter(t => (t.credits ?? 0) <= 0).length;

  const stats = [
    { label: 'Tenants', value: tenants.length, icon: <Building2 size={18} />, tone: 'brand' as const, hint: 'Organisations' },
    { label: 'Active Subs', value: activeSubscriptions, icon: <TrendingUp size={18} />, tone: 'success' as const, hint: inactiveTenants > 0 ? `${inactiveTenants} inactive` : 'All active' },
    { label: 'Total Users', value: totalUsers, icon: <Users size={18} />, tone: 'info' as const, hint: 'Across all tenants' },
    { label: 'Pending', value: pendingUsers, icon: <UserCheck size={18} />, tone: 'warn' as const, hint: pendingUsers > 0 ? 'Needs review' : 'All clear' },
    { label: 'Staff', value: totalStaff, icon: <UserCog size={18} />, tone: 'neutral' as const, hint: 'Staff accounts' },
    { label: 'Credits', value: totalCreditsSum.toLocaleString(), icon: <CreditCard size={18} />, tone: 'brand' as const, hint: 'Total pool' },
    { label: 'Push Subscribers', value: pushSubscribers, icon: <Bell size={18} />, tone: 'info' as const, hint: 'Web push devices' },
    { label: 'Check-ins Today', value: todayCheckIns, icon: <UserCheck size={18} />, tone: 'success' as const, hint: 'Across all events' },
  ];

  const quickActions = [
    { href: '/admin/tenants', icon: Building2, label: 'Manage Tenants', meta: `${tenants.length} organisations` },
    { href: '/admin/users', icon: Users, label: 'Manage Users', meta: `${pendingUsers} pending activation` },
    { href: '/admin/staff', icon: UserCog, label: 'Staff Members', meta: `${totalStaff} staff accounts` },
    { href: '/admin/templates', icon: CreditCard, label: 'Templates', meta: 'Invitation templates' },
    { href: '/admin/logs', icon: Activity, label: 'Message Logs', meta: `${messageFailure24h} failures in last 24h` },
  ];

  return (
    <div className="space-y-8">
      <AppPageHeader
        eyebrow="Admin Panel"
        title="Dashboard"
        description="Platform overview and quick management."
      />

      {messageFailure24h > 0 && (
        <Link
          href="/admin/logs"
          className="flex items-start gap-3 bg-danger-soft border border-danger-border rounded-card px-4 py-3 hover:brightness-[0.98] transition group"
        >
          <AlertTriangle size={18} className="text-danger flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-danger">
              {messageFailure24h} message{messageFailure24h > 1 ? 's' : ''} failed in the last 24 hours
            </p>
            <p className="text-xs text-danger/80 mt-0.5">Review message logs and identify tenants with delivery problems.</p>
          </div>
          <ArrowUpRight size={16} className="text-danger/60 group-hover:text-danger transition" />
        </Link>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {stats.map((stat) => (
          <AppStat
            key={stat.label}
            label={stat.label}
            value={stat.value}
            icon={stat.icon}
            tone={stat.tone}
            hint={stat.hint}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-sm font-bold text-gray-900">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {quickActions.map((action) => (
              <Link key={action.href} href={action.href} className="group block">
                <AppCard interactive padded={false} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-tap bg-brand-soft text-brand grid place-items-center shrink-0">
                      <action.icon size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{action.label}</p>
                      <p className="text-xs text-gray-400 truncate">{action.meta}</p>
                    </div>
                  </div>
                  <ArrowUpRight size={16} className="text-gray-300 group-hover:text-brand group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                </AppCard>
              </Link>
            ))}
          </div>
        </div>

        <AppCard padded={false} className="overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <AppCardTitle title="Recent Activity" />
          </div>
          <div className="p-5">
            <ActivityFeed />
          </div>
        </AppCard>
      </div>

      <AppCard padded={false} className="overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-warn" />
            <h2 className="text-sm font-bold text-gray-900">Needs Attention</h2>
          </div>
          <p className="text-xs text-gray-400 mt-0.5">Actionable items across the platform</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 sm:p-5">
          {[
            { href: '/admin/credit-requests', value: pendingCreditRequests, label: 'Pending credit requests', tone: 'warn' as const, cta: 'Review now' },
            { href: '/admin/tenants', value: lowCreditTenants, label: 'Tenants with 0 credits', tone: 'danger' as const, cta: 'May be blocked' },
            { href: '/admin/users', value: pendingUsers, label: 'Unactivated users', tone: 'info' as const, cta: 'Awaiting approval' },
            { href: '/admin/tenants', value: inactiveTenants, label: 'Inactive tenants', tone: 'warn' as const, cta: 'Subscription lapsed' },
            { href: '/admin/logs', value: messageFailure24h, label: 'Msg failures (24h)', tone: 'danger' as const, cta: 'Check delivery' },
          ].map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`rounded-card border p-4 transition-all hover:shadow-elev-1 ${
                item.value > 0
                  ? item.tone === 'danger'
                    ? 'border-danger-border bg-danger-soft/60'
                    : item.tone === 'info'
                      ? 'border-blue-200 bg-blue-50/60'
                      : 'border-warn-border bg-warn-soft/60'
                  : 'border-gray-100 bg-gray-50/60'
              }`}
            >
              <p className="text-2xl font-black text-gray-900 tabular-nums">{item.value}</p>
              <p className="text-xs font-semibold text-gray-500 mt-0.5">{item.label}</p>
              {item.value > 0 && (
                <p className={`text-[11px] mt-1 font-medium ${
                  item.tone === 'danger' ? 'text-danger' : item.tone === 'info' ? 'text-blue-600' : 'text-warn'
                }`}>
                  {item.cta}
                </p>
              )}
            </Link>
          ))}
        </div>
      </AppCard>

      <AppCard padded={false} className="overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <AppCardTitle title="Recent Tenants" subtitle="Latest organisations to join" />
          <Link
            href="/admin/tenants"
            className="text-xs font-semibold text-brand hover:text-brand-dark flex items-center gap-1 transition-colors"
          >
            View all <ChevronRight size={14} />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/40">
                <th className="px-5 py-3 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-[0.6px]">Organisation</th>
                <th className="px-5 py-3 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-[0.6px]">Plan</th>
                <th className="px-5 py-3 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-[0.6px]">Status</th>
                <th className="px-5 py-3 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-[0.6px]">Users</th>
                <th className="px-5 py-3 text-right text-[11px] font-semibold text-gray-400 uppercase tracking-[0.6px]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {tenants.slice(0, 5).map((tenant) => (
                <tr key={tenant.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-tap bg-brand-soft text-brand grid place-items-center shrink-0">
                        <Building2 size={15} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{tenant.name}</p>
                        <p className="text-[11px] text-gray-400 font-mono truncate">{tenant.subdomain}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <AppChip tone="neutral">{tenant.plan}</AppChip>
                  </td>
                  <td className="px-5 py-3.5">
                    <AppChip tone={tenant.subscriptionStatus === 'active' ? 'success' : 'danger'}>
                      {tenant.subscriptionStatus === 'active' ? 'Active' : 'Inactive'}
                    </AppChip>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1.5 text-sm text-gray-500">
                      <Users size={13} className="text-gray-400" />
                      {tenant.users.length}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/admin/tenants/${tenant.id}`}
                      className="text-xs font-semibold text-brand hover:text-brand-dark transition-colors"
                    >
                      Manage
                    </Link>
                  </td>
                </tr>
              ))}
              {tenants.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-12 h-12 rounded-tap bg-gray-100 grid place-items-center">
                        <Building2 size={24} className="text-gray-300" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">No tenants yet</p>
                        <p className="text-xs text-gray-400 mt-1">Create your first organisation to get started</p>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </AppCard>
    </div>
  );
}
