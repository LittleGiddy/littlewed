'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Heart, Loader2 } from 'lucide-react'
import { buttonClasses } from '@/components/ui'

export default function WishForm({
  guestId,
  primaryColor,
  secondaryColor,
}: {
  guestId: string
  primaryColor?: string
  secondaryColor?: string
}) {
  const router = useRouter()
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = message.trim()
    if (!trimmed) {
      toast.error('Please write a short wish for the couple')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/rsvp/wish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guestId, message: trimmed }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success('Thank you! Your wish has been shared.')
        setMessage('')
        router.refresh()
      } else {
        toast.error(data.error || 'Could not save your wish. Please try again.')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="relative">
        <label htmlFor={`wish-${guestId}`} className="sr-only">Your wish for the couple</label>
        <textarea
          id={`wish-${guestId}`}
          value={message}
          onChange={e => setMessage(e.target.value)}
          rows={4}
          maxLength={500}
          placeholder="Share a wedding wish for the couple..."
          className="w-full px-4 py-3 rounded-card border border-gray-200 bg-white text-sm text-gray-700 placeholder:text-gray-400 transition-all duration-150 ease-soft focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10 resize-none min-h-[112px]"
        />
        <span className="absolute bottom-3 right-3 text-[11px] text-gray-400 tabular-nums" aria-hidden="true">{message.length}/500</span>
      </div>
      <button
        type="submit"
        disabled={loading}
        className={buttonClasses({ variant: 'primary', fullWidth: true, size: 'md' })}
        style={
          primaryColor && secondaryColor
            ? { backgroundImage: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`, backgroundColor: primaryColor }
            : undefined
        }
      >
        {loading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Heart size={16} aria-hidden="true" />}
        {loading ? 'Sharing...' : 'Share your wish'}
      </button>
    </form>
  )
}
