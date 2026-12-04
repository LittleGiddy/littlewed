'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

export default function InvitationDesignerSimple({ params }: { params: Promise<{ eventId: string }> }) {
  const router = useRouter();
  const [eventId, setEventId] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [qrPosition, setQrPosition] = useState({ x: 80, y: 300, size: 120 });
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    params.then(({ eventId }) => setEventId(eventId));
  }, [params]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !eventId) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('image', selectedFile);
    formData.append('eventId', eventId);
    const res = await fetch('/api/upload-base-card', {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    if (res.ok) {
      setUploadedUrl(data.url);
      toast.success('Base card uploaded successfully!');
    } else {
      toast.error('Upload failed: ' + data.error);
    }
    setUploading(false);
  };

  const handleGenerate = async () => {
    if (!uploadedUrl) return;
    setGenerating(true);
    const genRes = await fetch('/api/invitations/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId, qrPosition, baseCardUrl: uploadedUrl }),
    });
    if (genRes.ok) {
      router.push(`/send-invitations-server/${eventId}`);
    } else {
      const err = await genRes.json();
      toast.error('Generation failed: ' + err.error);
    }
    setGenerating(false);
  };

  return (
    <div className="min-h-screen bg-canvas py-8 sm:py-12 px-3 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8 sm:mb-12">
          <p className="text-[11px] font-bold tracking-[1.5px] text-brand uppercase mb-1.5">Invitations</p>
          <h1 className="font-display text-2xl sm:text-4xl font-black text-gray-900">Design Invitation</h1>
          <p className="text-gray-500 text-sm sm:text-base mt-2">Upload your card, then position QR code</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-12">
          {/* Left side */}
          <div className="space-y-4 sm:space-y-6 min-w-0">
            <div className="bg-white rounded-card border border-gray-200/80 shadow-elev-1 p-5 sm:p-6">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-800 mb-4">1. Upload Card Design</h2>
              <input
                type="file"
                accept="image/png,image/jpeg"
                onChange={handleFileChange}
                className="mb-3 block w-full text-sm text-gray-500 file:mr-3 file:rounded-tap file:border-0 file:bg-brand-soft file:px-3 file:py-2 file:text-sm file:font-semibold file:text-brand hover:file:bg-brand-100"
              />
              <button
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
                className="w-full bg-brand text-white py-2.5 rounded-tap font-semibold hover:bg-brand-800 transition disabled:opacity-45 disabled:pointer-events-none"
              >
                {uploading ? 'Uploading...' : 'Upload Card'}
              </button>
              {uploadedUrl && (
                <p className="text-success text-sm mt-2">✓ Card uploaded successfully</p>
              )}
            </div>

            {uploadedUrl && (
              <div className="bg-white rounded-card border border-gray-200/80 shadow-elev-1 p-5 sm:p-6">
                <h2 className="text-lg sm:text-xl font-semibold text-gray-800 mb-4">2. QR Code Settings</h2>
                <div>
                  <label className="block text-[13px] font-semibold text-gray-700">QR Size (px)</label>
                  <input
                    type="range" min="60" max="200" value={qrPosition.size}
                    onChange={(e) => setQrPosition({ ...qrPosition, size: Number(e.target.value) })}
                    className="w-full mt-2"
                  />
                  <span className="text-sm text-gray-500">{qrPosition.size}px</span>
                </div>
                <button
                  onClick={handleGenerate}
                  disabled={generating}
                  className="w-full mt-4 bg-brand text-white py-3 rounded-tap font-semibold shadow-brand-sm hover:bg-brand-800 transition disabled:opacity-45 disabled:pointer-events-none"
                >
                  {generating ? 'Generating QR codes...' : '✨ Generate QR Codes for All Guests'}
                </button>
              </div>
            )}
          </div>

          {/* Right side: preview */}
          <div className="bg-white rounded-card border border-gray-200/80 shadow-elev-1 p-5 sm:p-6 lg:sticky lg:top-8 min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-800 mb-4">Preview</h2>
            {previewUrl ? (
              <div className="relative">
                <img src={previewUrl} alt="Card preview" className="w-full rounded-tap" draggable={false} />
                <div
                  className="absolute border-2 border-white rounded-tap bg-black/30 flex items-center justify-center text-white text-xs font-mono"
                  style={{
                    width: qrPosition.size,
                    height: qrPosition.size,
                    left: qrPosition.x,
                    top: qrPosition.y,
                  }}
                  draggable
                  onDragEnd={(e) => {
                    const rect = e.currentTarget.parentElement?.getBoundingClientRect();
                    if (rect) {
                      let newX = e.clientX - rect.left - qrPosition.size / 2;
                      let newY = e.clientY - rect.top - qrPosition.size / 2;
                      newX = Math.min(Math.max(0, newX), rect.width - qrPosition.size);
                      newY = Math.min(Math.max(0, newY), rect.height - qrPosition.size);
                      setQrPosition({ ...qrPosition, x: newX, y: newY });
                    }
                  }}
                >
                  QR
                </div>
              </div>
            ) : (
              <div className="aspect-[3/4] bg-gray-100 rounded-tap flex items-center justify-center text-gray-400 text-sm text-center px-4">
                Upload a card to see preview
              </div>
            )}
            <p className="text-xs text-gray-400 text-center mt-4">Drag the QR box to reposition (desktop only)</p>
          </div>
        </div>
      </div>
    </div>
  );
}