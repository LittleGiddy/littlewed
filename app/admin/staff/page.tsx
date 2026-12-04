import { prisma } from '@/lib/prisma';
import { getServerSession } from '@/lib/authGuard';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { UserCog, Building2, Mail, Calendar, Users } from 'lucide-react';
import {
  AppChip,
  AppEmptyState,
  AppPageHeader,
  AppStat,
  AppTableShell,
  AppTableHead,
  AppTableTh,
  AppTableTd,
} from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function AdminStaffPage() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role !== 'SUPER_ADMIN') redirect('/login');

  const staff = await prisma.user.findMany({
    where: { role: 'STAFF' },
    include: { tenant: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const staffByTenant = staff.reduce((acc, s) => {
    const tenantName = s.tenant?.name || 'Unassigned';
    if (!acc[tenantName]) acc[tenantName] = [];
    acc[tenantName].push(s);
    return acc;
  }, {} as Record<string, typeof staff>);

  return (
    <div className="space-y-8">
      <AppPageHeader
        eyebrow="Admin Panel"
        title="Staff Members"
        description="All staff accounts across the platform."
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <AppStat label="Total Staff" value={staff.length} icon={<UserCog size={18} />} tone="brand" />
        <AppStat label="Tenants" value={Object.keys(staffByTenant).length} icon={<Building2 size={18} />} tone="info" />
        <AppStat label="Unassigned" value={staffByTenant['Unassigned']?.length || 0} icon={<Users size={18} />} tone="neutral" />
      </div>

      <AppTableShell
        header={
          <div>
            <h2 className="text-[15px] font-semibold text-gray-900">All Staff</h2>
            <p className="text-xs text-gray-400 mt-0.5">Staff members and their assigned tenants</p>
          </div>
        }
      >
        <table className="w-full min-w-[640px]">
          <AppTableHead>
            <AppTableTh>Staff Member</AppTableTh>
            <AppTableTh>Email</AppTableTh>
            <AppTableTh>Tenant</AppTableTh>
            <AppTableTh>Joined</AppTableTh>
          </AppTableHead>
          <tbody className="divide-y divide-gray-50">
            {staff.length === 0 ? (
              <tr>
                <td colSpan={4}>
                  <AppEmptyState
                    size="sm"
                    icon={<UserCog size={22} />}
                    title="No staff members"
                    description="Staff accounts will appear here."
                  />
                </td>
              </tr>
            ) : (
              staff.map((member) => (
                <tr key={member.id} className="hover:bg-gray-50/50 transition-colors">
                  <AppTableTd>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-brand flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                        {member.name?.charAt(0).toUpperCase() ?? '?'}
                      </div>
                      <span className="text-sm font-semibold text-gray-900">{member.name}</span>
                    </div>
                  </AppTableTd>
                  <AppTableTd>
                    <div className="flex items-center gap-1.5 text-sm text-gray-500">
                      <Mail size={13} className="text-gray-400" />
                      {member.email}
                    </div>
                  </AppTableTd>
                  <AppTableTd>
                    {member.tenant ? (
                      <AppChip tone="brand" icon={<Building2 size={12} />}>
                        {member.tenant.name}
                      </AppChip>
                    ) : (
                      <AppChip tone="neutral">Unassigned</AppChip>
                    )}
                  </AppTableTd>
                  <AppTableTd>
                    <div className="flex items-center gap-1.5 text-sm text-gray-500">
                      <Calendar size={13} className="text-gray-400" />
                      {new Date(member.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </div>
                  </AppTableTd>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </AppTableShell>
    </div>
  );
}
