'use client';

import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { confirmToast } from '@/lib/confirmToast';
import { AppButton } from '@/components/ui';

interface DeleteTenantButtonProps {
  tenantId: string;
  tenantName: string;
}

export default function DeleteTenantButton({ tenantId, tenantName }: DeleteTenantButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    const ok = await confirmToast({
      title: `Delete "${tenantName}"?`,
      message: 'This action cannot be undone. It will delete the tenant and ALL its data.',
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/tenants/${tenantId}/delete`, {
        method: 'POST',
      });
      if (res.ok) {
        window.location.reload();
      } else {
        const error = await res.json();
        toast.error(error.error || 'Failed to delete');
      }
    } catch {
      toast.error('Error deleting organisation');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppButton
      onClick={handleDelete}
      disabled={isDeleting}
      loading={isDeleting}
      loadingText="Deleting..."
      variant="danger"
      size="sm"
      icon={<Trash2 size={14} />}
      className="px-3"
    >
      Delete
    </AppButton>
  );
}
