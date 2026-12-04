'use client'

import { useState, use } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { UserPlus } from 'lucide-react'
import { AppButton, AppInput, AppPageHeader } from '@/components/ui'

export default function AddGuestPage({ params }: { params: Promise<{ eventId: string }> }) {
  const router = useRouter()
  const { eventId } = use(params)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    let res
    let errorText = 'Failed to add guest'
    try {
      res = await fetch('/api/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, eventId })
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        if (data?.error) errorText = data.error
      }
    } catch {
      errorText = 'Network error. Please try again.'
    }
    if (res?.ok) {
      toast.success('Guest added')
      router.push(`/events/${eventId}`)
    } else {
      toast.error(errorText)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <div className="max-w-md mx-auto px-4 py-8 sm:py-12">
        <AppPageHeader
          eyebrow="Invite"
          title="Add Guest"
          description="Add a guest to this event's invitation list."
          className="mb-6"
        />
        <form onSubmit={handleSubmit} className="bg-white rounded-card border border-gray-200/80 shadow-elev-1 p-5 sm:p-6 space-y-4">
          <AppInput
            label="Name"
            type="text"
            placeholder="Guest name"
            value={name}
            onChange={e => setName(e.target.value)}
            required
          />
          <AppInput
            label="Phone"
            type="tel"
            placeholder="Phone (e.g., 0712345678)"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            required
          />
          <AppButton type="submit" fullWidth loading={loading} loadingText="Adding..." icon={<UserPlus size={16} />}>
            Add Guest
          </AppButton>
        </form>
      </div>
    </div>
  )
}
