'use client'

import { useState, use } from 'react'
import { useRouter } from 'next/navigation'
import Papa from 'papaparse'
import toast from 'react-hot-toast'
import { FileSpreadsheet, Upload } from 'lucide-react'
import {
  AppButton,
  AppPageHeader,
  AppTableHead,
  AppTableShell,
  AppTableTd,
  AppTableTh,
} from '@/components/ui'

interface GuestRow {
  name: string
  email: string
  phone: string
  table?: string
}

export default function ImportGuestsPage({ params }: { params: Promise<{ eventId: string }> }) {
  const router = useRouter()
  const { eventId } = use(params)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<GuestRow[]>([])
  const [importing, setImporting] = useState(false)
  const [dragActive, setDragActive] = useState(false)

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile && droppedFile.type === 'text/csv') {
      setFile(droppedFile)
      parseCSV(droppedFile)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      parseCSV(selectedFile)
    }
  }

  const parseCSV = (file: File) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const data = results.data as GuestRow[]
        setPreview(data.slice(0, 5)) // Show first 5 rows
      }
    })
  }

  const handleImport = async () => {
    if (!file) return
    setImporting(true)

    const formData = new FormData()
    formData.append('file', file)
    formData.append('eventId', eventId)

    const res = await fetch('/api/guests/import', {
      method: 'POST',
      body: formData
    })

    if (res.ok) {
      router.push(`/guests/${eventId}`)
    } else {
      toast.error('Import failed')
      setImporting(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-6 sm:py-8">
      <AppPageHeader
        eyebrow="Guests"
        title="Import Guests"
        description="Upload a CSV file with guest names, emails, and phone numbers."
        className="mb-6"
      />

      <div className="bg-white rounded-card border border-gray-200/80 shadow-elev-1 overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-gray-100 bg-brand-50/60">
          <h2 className="text-[15px] font-semibold text-gray-900">CSV Format Requirements</h2>
          <p className="text-sm text-gray-500 mt-1">Your CSV should have these columns:</p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <code className="bg-white px-2 py-1 rounded-tap border border-gray-200 text-gray-600">name</code>
            <code className="bg-white px-2 py-1 rounded-tap border border-gray-200 text-gray-600">email</code>
            <code className="bg-white px-2 py-1 rounded-tap border border-gray-200 text-gray-600">phone</code>
            <code className="bg-white px-2 py-1 rounded-tap border border-gray-200 text-gray-600">table (optional)</code>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {/* Drag & Drop Zone */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-card p-6 sm:p-8 text-center transition ${
              dragActive ? 'border-brand bg-brand-soft' : 'border-gray-200 bg-gray-50/60'
            }`}
          >
            <div className="flex flex-col items-center">
              <span className="grid place-items-center w-14 h-14 rounded-blob bg-brand-soft text-brand mb-3">
                <Upload size={24} />
              </span>
              <p className="text-gray-600">Drag & drop your CSV file here</p>
              <p className="text-sm text-gray-400 mt-1">or</p>
              <label className="mt-3 cursor-pointer">
                <span className="inline-flex items-center gap-2 bg-brand text-white px-4 py-2.5 rounded-tap text-sm font-semibold hover:bg-brand-800 transition shadow-brand-sm">
                  <FileSpreadsheet size={15} /> Browse Files
                </span>
                <input type="file" accept=".csv" onChange={handleFileSelect} className="hidden" />
              </label>
            </div>
          </div>

          {/* Preview */}
          {preview.length > 0 && (
            <div className="mt-6">
              <h3 className="text-[15px] font-semibold text-gray-900 mb-3">Preview (first 5 rows)</h3>
              <AppTableShell>
                <table className="w-full min-w-[520px] text-sm">
                  <AppTableHead>
                    <AppTableTh>Name</AppTableTh>
                    <AppTableTh>Email</AppTableTh>
                    <AppTableTh>Phone</AppTableTh>
                    <AppTableTh>Table</AppTableTh>
                  </AppTableHead>
                  <tbody className="divide-y divide-gray-100">
                    {preview.map((row, idx) => (
                      <tr key={idx}>
                        <AppTableTd className="text-gray-800">{row.name}</AppTableTd>
                        <AppTableTd>{row.email}</AppTableTd>
                        <AppTableTd>{row.phone}</AppTableTd>
                        <AppTableTd>{row.table || '-'}</AppTableTd>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </AppTableShell>
            </div>
          )}

          {/* Import Button */}
          {file && (
            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-3">
              <AppButton variant="outline" onClick={() => setFile(null)}>
                Cancel
              </AppButton>
              <AppButton
                onClick={handleImport}
                loading={importing}
                loadingText="Importing..."
                icon={<FileSpreadsheet size={16} />}
              >
                {`Import ${preview.length} guests`}
              </AppButton>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}