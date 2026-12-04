'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { CalendarPlus } from 'lucide-react'
import { AppButton, AppInput, AppPageHeader, AppTextarea } from '@/components/ui'

export default function NewEventPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    date: '',
    venue: '',
    address: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    let res
    let errorText = 'Failed to create event'
    try {
      res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        if (data?.error) errorText = data.error
      }
    } catch {
      errorText = 'Network error. Please try again.'
    }

    if (res?.ok) {
      toast.success('Event created')
      router.push('/events')
    } else {
      toast.error(errorText)
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <AppPageHeader
        eyebrow="Create"
        title="Create New Event"
        description="Set the date, venue and address for your celebration."
        className="mb-6"
      />
      <form onSubmit={handleSubmit} className="bg-white rounded-card border border-gray-200/80 shadow-elev-1 p-5 sm:p-6 space-y-4">
        <AppInput
          label="Event Name"
          type="text"
          required
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        />
        <AppInput
          label="Event Date"
          type="datetime-local"
          required
          className="min-w-0"
          value={formData.date}
          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
        />
        <AppInput
          label="Venue Name"
          type="text"
          required
          value={formData.venue}
          onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
        />
        <AppTextarea
          label="Venue Address"
          required
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          rows={3}
        />
        <AppButton type="submit" fullWidth loading={loading} loadingText="Creating..." icon={<CalendarPlus size={16} />}>
          Create Event
        </AppButton>
      </form>
    </div>
  )
}
