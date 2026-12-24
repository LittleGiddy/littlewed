'use client';

import { useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import {
  User, Mail, Phone, Lock, Save, Eye, EyeOff,
  Camera, Shield, Calendar, Building2,
  AlertTriangle, CheckCircle, CreditCard, Palette, ArrowRight,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { AppButton, AppCard, AppPageHeader, AppField, fieldClasses } from '@/components/ui';

type SessionUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  phone?: string | null;
  role?: string | null;
  createdAt?: string | null;
  emailVerified?: string | Date | null;
  tenantId?: string | null;
};

export default function SettingsPage() {
  const { data: session, update } = useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(session?.user?.name || '');
  const [email, setEmail] = useState(session?.user?.email || '');
  const [phone, setPhone] = useState((session?.user as SessionUser | undefined)?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [avatarUrl, setAvatarUrl] = useState((session?.user as SessionUser | undefined)?.image || '');

  const [notifEmail, setNotifEmail] = useState(true);
  const [notifWhatsApp, setNotifWhatsApp] = useState(true);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const user = session?.user as SessionUser | undefined;
  const userInitial = (user?.name || 'U').charAt(0).toUpperCase();
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'Unknown';

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1 * 1024 * 1024) {
      toast.error('Image must be under 1MB');
      return;
    }

    setUploadingAvatar(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('avatar', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/user/upload-avatar');
    xhr.withCredentials = true;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        setUploadProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = async () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && data.avatarUrl) {
          setAvatarUrl(data.avatarUrl);
          setUploadProgress(100);
          await update();
          toast.success('Profile photo updated');
        } else {
          toast.error(data.error || 'Upload failed');
        }
      } catch {
        toast.error('Upload failed');
      } finally {
        setTimeout(() => {
          setUploadingAvatar(false);
          setUploadProgress(0);
        }, 300);
      }
    };

    xhr.onerror = () => {
      toast.error('Upload failed');
      setUploadingAvatar(false);
      setUploadProgress(0);
    };

    xhr.send(formData);
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch('/api/client/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone }),
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok) {
        setName(data.name);
        setEmail(data.email);
        setPhone(data.phone || '');
        toast.success('Profile updated successfully');
        await update();
      } else {
        toast.error(data.error || 'Update failed');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch('/api/user/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Password updated successfully');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        toast.error(data.error || 'Update failed');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setSavingPassword(false);
    }
  };

  if (!session) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-brand rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-10">
      <AppPageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your account, profile, and preferences."
        className="mb-7"
      />

      <div className="space-y-5">
        <Link
          href="/client/settings/guest-page"
          className="block bg-gradient-to-r from-brand to-brand-600 rounded-card p-5 shadow-brand-sm hover:shadow-brand transition-all duration-150 ease-soft group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-tap bg-white/10 flex items-center justify-center text-white group-hover:bg-white/20 transition-all shrink-0">
              <Palette size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-display font-extrabold m-0">Guest Page Theme</p>
              <p className="text-white/75 text-xs m-0 mt-0.5">Customize colors, font &amp; hero for your invitation link page</p>
            </div>
            <ArrowRight size={18} className="text-white/75 group-hover:text-white group-hover:translate-x-1 transition-all shrink-0" />
          </div>
        </Link>

        <AppCard padded={false} className="overflow-hidden">
          <div className="px-5 sm:px-6 py-6 border-b border-gray-100">
            <div className="flex items-center gap-5">
              <div className="relative group shrink-0">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-brand to-brand-500 flex items-center justify-center text-white font-bold text-2xl font-display shadow-brand-sm overflow-hidden ring-4 ring-white">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={name || 'Profile'} className="w-full h-full object-cover" />
                  ) : (
                    userInitial
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  aria-label="Change profile photo"
                  className="absolute inset-0 rounded-full bg-black/45 flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity border-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <Camera size={20} className="text-white" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
                {uploadingAvatar && (
                  <svg
                    className="absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] -rotate-90 pointer-events-none"
                    viewBox="0 0 88 88"
                    aria-hidden="true"
                  >
                    <circle cx="44" cy="44" r="40" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="4" />
                    <circle
                      cx="44"
                      cy="44"
                      r="40"
                      fill="none"
                      stroke="white"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 40}`}
                      strokeDashoffset={`${2 * Math.PI * 40 * (1 - uploadProgress / 100)}`}
                      className="transition-[stroke-dashoffset] duration-300 ease-out"
                    />
                  </svg>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-lg font-extrabold text-gray-900 truncate">{name || 'User'}</h2>
                <p className="text-sm text-gray-500 mt-0.5 truncate">{email}</p>
                {uploadingAvatar ? (
                  <div className="mt-2 max-w-xs">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs text-brand font-semibold m-0">Uploading...</p>
                      <p className="text-xs text-brand font-bold m-0">{uploadProgress}%</p>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-brand to-brand-500 rounded-full transition-[width] duration-300 ease-out"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 mt-1">Click photo to change</p>
                )}
              </div>
            </div>
          </div>

          <div className="px-5 sm:px-6 py-5">
            <h3 className="font-display text-lg font-extrabold text-gray-900 mb-4">Profile Information</h3>
            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <AppField label="Full Name" required>
                {({ id, ...fieldProps }) => (
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} aria-hidden="true" />
                    <input
                      id={id}
                      {...fieldProps}
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={`${fieldClasses} pl-10`}
                      required
                    />
                  </div>
                )}
              </AppField>

              <AppField label="Email Address" required>
                {({ id, ...fieldProps }) => (
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} aria-hidden="true" />
                    <input
                      id={id}
                      {...fieldProps}
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`${fieldClasses} pl-10`}
                      required
                    />
                  </div>
                )}
              </AppField>

              <AppField label="Phone Number" hint="Optional, for admin and notifications.">
                {({ id, ...fieldProps }) => (
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} aria-hidden="true" />
                    <input
                      id={id}
                      {...fieldProps}
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className={`${fieldClasses} pl-10`}
                      placeholder="e.g., +255712345678"
                    />
                  </div>
                )}
              </AppField>

              <AppButton type="submit" loading={savingProfile} loadingText="Saving..." icon={<Save size={16} />} fullWidth>
                Save Profile
              </AppButton>
            </form>
          </div>
        </AppCard>

        <AppCard padded={false} className="overflow-hidden">
          <div className="px-5 sm:px-6 py-5">
            <h3 className="font-display text-lg font-extrabold text-gray-900 mb-4">Account Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center gap-3 p-3.5 bg-gray-50/80 rounded-tap border border-gray-100">
                <div className="w-10 h-10 rounded-tap bg-brand-soft flex items-center justify-center text-brand shrink-0">
                  <Shield size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider m-0">Role</p>
                  <p className="text-sm font-bold text-gray-800 m-0 mt-0.5 truncate">
                    {user?.role === 'CLIENT' ? 'Organization Owner' : user?.role || 'User'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 bg-gray-50/80 rounded-tap border border-gray-100">
                <div className="w-10 h-10 rounded-tap bg-brand-soft flex items-center justify-center text-brand shrink-0">
                  <Calendar size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider m-0">Member Since</p>
                  <p className="text-sm font-bold text-gray-800 m-0 mt-0.5 truncate">{memberSince}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 bg-gray-50/80 rounded-tap border border-gray-100">
                <div className="w-10 h-10 rounded-tap bg-warn-soft flex items-center justify-center text-warn shrink-0">
                  <CheckCircle size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider m-0">Email Verified</p>
                  <p className="text-sm font-bold text-gray-800 m-0 mt-0.5">{user?.emailVerified ? 'Yes' : 'Not yet'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 bg-gray-50/80 rounded-tap border border-gray-100">
                <div className="w-10 h-10 rounded-tap bg-brand-soft flex items-center justify-center text-brand shrink-0">
                  <Building2 size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider m-0">Organization</p>
                  <p className="text-sm font-bold text-gray-800 m-0 mt-0.5 truncate">{user?.tenantId ? 'Active' : 'None'}</p>
                </div>
              </div>
            </div>
          </div>
        </AppCard>

        <AppCard padded={false} className="overflow-hidden">
          <div className="px-5 sm:px-6 py-5">
            <h3 className="font-display text-lg font-extrabold text-gray-900 mb-1">Notifications</h3>
            <p className="text-xs text-gray-500 mb-4">Choose how you want to be notified.</p>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4 p-4 bg-gray-50/80 rounded-tap border border-gray-100">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-tap bg-brand-soft flex items-center justify-center text-brand shrink-0">
                    <Mail size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-800 m-0">Email Notifications</p>
                    <p className="text-xs text-gray-500 m-0 mt-0.5">Receive updates via email</p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifEmail}
                  aria-label="Email notifications"
                  onClick={() => setNotifEmail((v) => !v)}
                  className={`relative w-11 h-6 rounded-full transition-colors duration-200 border-none shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${notifEmail ? 'bg-brand' : 'bg-gray-300'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${notifEmail ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 p-4 bg-gray-50/80 rounded-tap border border-gray-100">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-tap bg-success-soft flex items-center justify-center text-success shrink-0">
                    <CreditCard size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-800 m-0">WhatsApp Alerts</p>
                    <p className="text-xs text-gray-500 m-0 mt-0.5">Get important alerts on WhatsApp</p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifWhatsApp}
                  aria-label="WhatsApp alerts"
                  onClick={() => setNotifWhatsApp((v) => !v)}
                  className={`relative w-11 h-6 rounded-full transition-colors duration-200 border-none shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${notifWhatsApp ? 'bg-brand' : 'bg-gray-300'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${notifWhatsApp ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>
            </div>
          </div>
        </AppCard>

        <AppCard padded={false} className="overflow-hidden">
          <div className="px-5 sm:px-6 py-5">
            <h3 className="font-display text-lg font-extrabold text-gray-900 mb-1">Change Password</h3>
            <p className="text-xs text-gray-500 mb-4">Keep your account secure with a strong password.</p>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <AppField label="Current Password" required>
                {({ id, ...fieldProps }) => (
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} aria-hidden="true" />
                    <input
                      id={id}
                      {...fieldProps}
                      type={showPassword ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className={`${fieldClasses} pl-10 pr-11`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 bg-transparent border-none p-1 rounded-tap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                )}
              </AppField>

              <AppField label="New Password" hint="Minimum 8 characters." required>
                {({ id, ...fieldProps }) => (
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} aria-hidden="true" />
                    <input
                      id={id}
                      {...fieldProps}
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className={`${fieldClasses} pl-10`}
                      required
                      minLength={8}
                    />
                  </div>
                )}
              </AppField>

              <AppField label="Confirm New Password" required>
                {({ id, ...fieldProps }) => (
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} aria-hidden="true" />
                    <input
                      id={id}
                      {...fieldProps}
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={`${fieldClasses} pl-10`}
                      required
                    />
                  </div>
                )}
              </AppField>

              <AppButton type="submit" loading={savingPassword} loadingText="Updating..." icon={<Lock size={16} />} fullWidth>
                Change Password
              </AppButton>
            </form>
          </div>
        </AppCard>

        <AppCard padded={false} className="overflow-hidden border-danger/25">
          <div className="px-5 sm:px-6 py-5">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle size={16} className="text-danger" />
              <h3 className="font-display text-lg font-extrabold text-danger m-0">Danger Zone</h3>
            </div>
            <p className="text-xs text-gray-500 mb-4">Irreversible actions. Proceed with caution.</p>

            {!showDeleteConfirm ? (
              <AppButton variant="danger" onClick={() => setShowDeleteConfirm(true)} icon={<Trash2 size={16} />}>
                Delete Account
              </AppButton>
            ) : (
              <div className="p-4 bg-danger-soft rounded-tap border border-danger-border">
                <p className="text-sm text-danger font-medium mb-3">
                  Are you sure? This will permanently delete your account and all associated data.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <AppButton
                    variant="danger"
                    loading={deletingAccount}
                    onClick={() => {
                      toast.success('Contact support to delete your account');
                      setShowDeleteConfirm(false);
                    }}
                    icon={<Trash2 size={14} />}
                  >
                    Yes, Delete
                  </AppButton>
                  <AppButton variant="outline" onClick={() => setShowDeleteConfirm(false)}>
                    Cancel
                  </AppButton>
                </div>
              </div>
            )}
          </div>
        </AppCard>
      </div>
    </div>
  );
}
