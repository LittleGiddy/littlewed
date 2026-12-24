'use client';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { confirmToast } from '@/lib/confirmToast';
import { buttonClasses } from '@/components/ui';

export default function DeleteEventButton({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const ok = await confirmToast({
      title: 'Delete this event?',
      message: 'This action cannot be undone. All guests will be permanently removed.',
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/events/${eventId}`, { method: 'DELETE', credentials: 'include' });
      if (res.ok) {
        toast.success('Event deleted successfully');
        router.push('/client/events');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to delete event');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={deleting}
      aria-label={deleting ? 'Deleting event' : 'Delete event'}
      className={buttonClasses({
        variant: 'danger',
        size: 'md',
        className: 'w-11 h-11 !px-0 sm:w-auto sm:!px-4 sm:gap-2 flex-shrink-0',
      })}
      title="Delete event"
    >
      <Trash2 size={16} aria-hidden="true" />
      <span className="hidden sm:inline">{deleting ? 'Deleting...' : 'Delete Event'}</span>
    </button>
  );
}
