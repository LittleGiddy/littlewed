'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { confirmToast } from '@/lib/confirmToast';
import {
  CheckCircle, Users, RefreshCw, XCircle, ShieldCheck,
  Clock, Trash2, Search,
} from 'lucide-react';
import {
  AppButton,
  AppCard,
  AppChip,
  AppEmptyState,
  AppInput,
  AppPageHeader,
  AppStat,
  AppToolbar,
} from '@/components/ui';

interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  tenant: { name: string } | null;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users', { credentials: 'include' });
      const data = await res.json();
      if (res.ok) setUsers(data);
      else toast.error(data.error || 'Failed to load users');
    } catch {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const toggleActive = async (userId: string, currentStatus: boolean) => {
    const action = currentStatus ? 'deactivate' : 'activate';
    const ok = await confirmToast({ title: `${action === 'activate' ? 'Activate' : 'Deactivate'} this user?`, confirmText: action === 'activate' ? 'Activate' : 'Deactivate' });
    if (!ok) return;
    setProcessing(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}/${action}`, {
        method: 'PATCH', credentials: 'include',
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`User ${action}d successfully`);
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, isActive: !currentStatus } : u));
      } else {
        toast.error(data.error || `Failed to ${action} user`);
      }
    } catch {
      toast.error('Network error');
    } finally {
      setProcessing(null);
    }
  };

  const deleteUser = async (userId: string, userName: string) => {
    const ok = await confirmToast({ title: `Delete user "${userName}"?`, message: 'This action cannot be undone.', confirmText: 'Delete', danger: true });
    if (!ok) return;
    setProcessing(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE', credentials: 'include',
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`User "${userName}" deleted successfully`);
        setUsers(prev => prev.filter(u => u.id !== userId));
      } else {
        toast.error(data.error || 'Failed to delete user');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setProcessing(null);
    }
  };

  const matchesSearch = (u: User) => {
    if (!search) return true;
    const q = search.toLowerCase();
    const phone = u.phone || '';
    return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || phone.toLowerCase().includes(q);
  };
  const inactiveUsers = users.filter(u => !u.isActive && matchesSearch(u));
  const activeUsers = users.filter(u => u.isActive && matchesSearch(u));

  const stats = [
    { label: 'Pending', value: inactiveUsers.length, icon: <Clock size={18} />, tone: 'warn' as const },
    { label: 'Active', value: activeUsers.length, icon: <ShieldCheck size={18} />, tone: 'success' as const },
    { label: 'Total', value: users.length, icon: <Users size={18} />, tone: 'brand' as const },
  ];

  const UserRow = ({ user, isPending }: { user: User; isPending: boolean }) => (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-4 sm:px-5 py-4 border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 ${
        isPending ? 'bg-brand' : 'bg-success'
      }`}>
        {user.name?.charAt(0).toUpperCase() ?? '?'}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
        <p className="text-xs text-gray-400 truncate">{user.email}</p>
        <p className="text-[11px] text-gray-400 mt-0.5">
          {user.phone ? `${user.phone} · ` : ''}{user.tenant?.name ?? 'No tenant'} &middot; Joined {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <AppButton
          size="sm"
          variant={isPending ? 'primary' : 'outline'}
          onClick={() => toggleActive(user.id, user.isActive)}
          disabled={processing === user.id}
          loading={processing === user.id}
          icon={isPending ? <CheckCircle size={14} /> : <XCircle size={14} />}
          className={isPending ? '' : 'text-danger border-danger-border hover:bg-danger-soft hover:text-danger hover:border-danger-border'}
        >
          {isPending ? 'Activate' : 'Deactivate'}
        </AppButton>
        <AppButton
          size="sm"
          variant="ghost"
          onClick={() => deleteUser(user.id, user.name)}
          disabled={processing === user.id}
          aria-label="Delete user"
          title="Delete user"
          className="text-gray-400 hover:text-danger hover:bg-danger-soft"
          icon={<Trash2 size={14} />}
        />
      </div>
    </div>
  );

  const SkeletonRow = () => (
    <div className="flex items-center gap-4 px-4 sm:px-5 py-4 border-b border-gray-50">
      <div className="w-10 h-10 rounded-full bg-gray-100 animate-pulse" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 bg-gray-100 rounded-full w-1/3 animate-pulse" />
        <div className="h-3 bg-gray-50 rounded-full w-1/2 animate-pulse" />
      </div>
      <div className="h-8 w-20 bg-gray-100 rounded-tap animate-pulse" />
    </div>
  );

  return (
    <div className="space-y-8">
      <AppPageHeader
        eyebrow="Admin Panel"
        title="User Management"
        description="Activate, deactivate, or remove user accounts."
        actions={
          <AppButton
            variant="outline"
            onClick={fetchUsers}
            disabled={loading}
            icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
          >
            Refresh
          </AppButton>
        }
      />

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {stats.map((stat) => (
          <AppStat
            key={stat.label}
            label={stat.label}
            value={stat.value}
            icon={stat.icon}
            tone={stat.tone}
          />
        ))}
      </div>

      <AppToolbar>
        <div className="relative w-full sm:max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <AppInput
            type="text"
            placeholder="Search users by name, email, or phone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </AppToolbar>

      <AppCard padded={false} className="overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-tap bg-warn-soft flex items-center justify-center">
              <Clock size={16} className="text-warn" />
            </span>
            <div>
              <h2 className="text-[15px] font-semibold text-gray-900">Pending Activation</h2>
              <p className="text-xs text-gray-400">Accounts awaiting approval</p>
            </div>
          </div>
          <AppChip tone="warn">{inactiveUsers.length}</AppChip>
        </div>

        {loading ? (
          [1, 2].map(i => <SkeletonRow key={i} />)
        ) : inactiveUsers.length === 0 ? (
          <AppEmptyState
            size="sm"
            icon={<CheckCircle size={22} />}
            title="All caught up"
            description="No accounts waiting for activation."
          />
        ) : (
          inactiveUsers.map(user => <UserRow key={user.id} user={user} isPending />)
        )}
      </AppCard>

      <AppCard padded={false} className="overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-tap bg-success-soft flex items-center justify-center">
              <ShieldCheck size={16} className="text-success" />
            </span>
            <div>
              <h2 className="text-[15px] font-semibold text-gray-900">Active Users</h2>
              <p className="text-xs text-gray-400">Currently active accounts</p>
            </div>
          </div>
          <AppChip tone="success">{activeUsers.length}</AppChip>
        </div>

        {loading ? (
          [1, 2, 3].map(i => <SkeletonRow key={i} />)
        ) : activeUsers.length === 0 ? (
          <AppEmptyState
            size="sm"
            icon={<Users size={22} />}
            title="No active users"
            description="Activate a pending account to get started."
          />
        ) : (
          activeUsers.map(user => <UserRow key={user.id} user={user} isPending={false} />)
        )}
      </AppCard>
    </div>
  );
}
