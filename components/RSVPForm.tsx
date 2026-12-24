'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { PartyPopper, Frown, CircleHelp } from 'lucide-react'
import toast from 'react-hot-toast'
import { buttonClasses } from '@/components/ui'

export default function RSVPForm({ guestId, currentStatus, primaryColor, secondaryColor }: { guestId: string; currentStatus: string; primaryColor?: string; secondaryColor?: string }) {
  const router = useRouter()
  const [status, setStatus] = useState(currentStatus)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/rsvp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guestId, status })
      })
      const data = await res.json()
      if (res.ok) {
        toast.success('Thank you! Your RSVP has been saved.')
        router.refresh()
      } else {
        toast.error(data.error || 'Failed to save your RSVP. Please try again.')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const options = [
    { value: 'yes', label: "Yes, I'll attend", icon: PartyPopper, active: 'bg-success text-white border-success' },
    { value: 'no', label: 'Sadly, no', icon: Frown, active: 'bg-danger text-white border-danger' },
    { value: 'pending', label: 'Maybe', icon: CircleHelp, active: 'bg-gray-700 text-white border-gray-700' },
  ] as const

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <p className="block text-[13px] font-semibold text-gray-700 mb-3">Will you be attending?</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {options.map((option) => {
            const Icon = option.icon
            const selected = status === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setStatus(option.value)}
                className={[
                  'inline-flex min-h-[44px] items-center justify-center gap-2 px-4 py-2.5 rounded-tap border text-sm font-semibold transition-all duration-150 ease-soft',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                  selected ? option.active : 'bg-white border-gray-200 text-gray-700 hover:border-brand/30 hover:bg-brand-50/40',
                ].join(' ')}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{option.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className={buttonClasses({ variant: 'primary', fullWidth: true, size: 'lg', className: 'disabled:opacity-50' })}
        style={
          primaryColor && secondaryColor
            ? { backgroundImage: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`, backgroundColor: primaryColor }
            : undefined
        }
      >
        {loading ? 'Saving...' : 'Submit RSVP'}
      </button>
    </form>
  )
}
