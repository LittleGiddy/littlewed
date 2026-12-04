'use client'

import { useCallback, useRef, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { AnimatePresence } from 'framer-motion'
import { CircleCheck, Loader2, TriangleAlert } from 'lucide-react'
import ScanResultCard, { type ScanResultCardGuest } from '@/app/components/ScanResultCard'
import { useReducedMotion } from '@/lib/motion'
import { AppButton } from '@/components/ui'

function playHaptic(type: 'success' | 'fail') {
  try {
    if (typeof navigator === 'undefined' || !('vibrate' in navigator)) return
    navigator.vibrate(type === 'success' ? [18, 60, 18] : [45, 70, 45])
  } catch {
    /* vibration is a nicety */
  }
}

function CheckInContent() {
  const searchParams = useSearchParams()
  const eventId = searchParams.get('event')
  const reducedMotion = useReducedMotion()
  const inputRef = useRef<HTMLInputElement>(null)

  const [code, setCode] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [guest, setGuest] = useState<ScanResultCardGuest | null>(null)
  const [doubleBusy, setDoubleBusy] = useState(false)

  // Dismiss the result card and hand the operator straight back to the input so
  // the next card number can be typed without a tap.
  const closeResult = useCallback(() => {
    setGuest(null)
    setError('')
    inputRef.current?.focus()
  }, [])

  const handleCheckIn = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      if (!code) return

      setLoading(true)
      setNotice('')
      setError('')

      const res = await fetch('/api/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        // The API reads `cardNumber` (5 digits). This page used to send
        // `smsCode`, which the API has never looked at, so every submission
        // came back "Guest not found".
        body: JSON.stringify({ cardNumber: code.trim().padStart(5, '0') }),
      })

      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        playHaptic('success')
        setGuest(data.guest)
        setCode('')
        new Audio('/beep.mp3').play().catch(() => {})
      } else {
        playHaptic('fail')
        setGuest(null)
        setError(data.error || 'Check-in failed')
      }
      setLoading(false)
    },
    [code]
  )

  // Same "both arrived together" shortcut as the main station.
  const handleMarkAsDouble = async () => {
    if (!guest) return
    setDoubleBusy(true)
    try {
      const res = await fetch(`/api/guests/${guest.id}/checkin`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ checkedIn: true, allGroup: true, label: 'double' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Could not mark as double')
      playHaptic('success')
      setNotice(data.message || 'Marked as arrived')
      closeResult()
    } catch (err) {
      playHaptic('fail')
      setError(err instanceof Error ? err.message : 'Network error')
    } finally {
      setDoubleBusy(false)
    }
  }

  const handleMarkAllAsGroup = async () => {
    if (!guest) return
    setDoubleBusy(true)
    try {
      const res = await fetch(`/api/guests/${guest.id}/checkin`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ checkedIn: true, allGroup: true, label: 'group' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Could not mark the group')
      playHaptic('success')
      setNotice(data.message || 'Marked as arrived')
      closeResult()
    } catch (err) {
      playHaptic('fail')
      setError(err instanceof Error ? err.message : 'Network error')
    } finally {
      setDoubleBusy(false)
    }
  }

  const handleUndo = async () => {
    if (!guest) return
    setDoubleBusy(true)
    try {
      const res = await fetch(`/api/guests/${guest.id}/checkin`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ undo: true }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Could not undo')
      setNotice(data.message || 'Scan undone')
      closeResult()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error')
    } finally {
      setDoubleBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-deep via-brand-dark to-brand flex items-center justify-center p-4 py-8">
      <div className="bg-white rounded-blob shadow-elev-3 max-w-md w-full p-6 sm:p-8">
        <div className="text-center mb-6">
          <p className="text-[11px] font-bold tracking-[1.5px] text-brand uppercase mb-1.5">Welcome Desk</p>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-gray-900">Venue Check-In</h1>
          {eventId && <p className="text-center text-gray-400 text-sm mt-1 break-all">Event ID: {eventId}</p>}
        </div>

        <form onSubmit={handleCheckIn} className="space-y-6">
          <div>
            <label className="block text-[13px] font-semibold text-gray-700 mb-2 text-center">
              Enter the 5-digit card number
            </label>
            <input
              ref={inputRef}
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
              className="w-full p-4 text-3xl text-center font-mono tracking-widest bg-white border border-gray-200 rounded-tap text-gray-900 placeholder:text-gray-300 focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10 transition-all duration-150"
              placeholder="00000"
              maxLength={5}
              inputMode="numeric"
              autoFocus
            />
          </div>

          <AppButton
            type="submit"
            size="lg"
            fullWidth
            disabled={code.length !== 5}
            loading={loading}
            loadingText="Checking..."
            icon={<CircleCheck size={20} />}
          >
            Check In
          </AppButton>
        </form>

        {error && (
          <div className="mt-6 p-4 rounded-tap text-center font-semibold bg-danger-soft text-danger border border-danger-border flex items-center justify-center gap-2 text-sm">
            <TriangleAlert size={18} /> {error}
          </div>
        )}

        {notice && !error && (
          <div className="mt-6 p-4 rounded-tap text-center font-semibold bg-success-soft text-success border border-success-border text-sm">
            {notice}
          </div>
        )}
      </div>

      <AnimatePresence>
        {guest ? (
          <ScanResultCard
            key={guest.id}
            guest={guest}
            reducedMotion={reducedMotion}
            doubleBusy={doubleBusy}
            onClose={closeResult}
            onMarkDouble={() => void handleMarkAsDouble()}
            onMarkGroup={() => void handleMarkAllAsGroup()}
            onUndo={() => void handleUndo()}
          />
        ) : null}
      </AnimatePresence>
    </div>
  )
}

// ✅ Wrap in Suspense to fix prerender error
export default function CheckInPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-brand-deep via-brand-dark to-brand flex flex-col items-center justify-center gap-3 text-white/90 px-6 text-center">
        <Loader2 size={28} className="animate-spin" aria-hidden="true" />
        <p className="text-sm">Loading check-in station…</p>
      </div>
    }>
      <CheckInContent />
    </Suspense>
  )
}
