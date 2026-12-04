'use client';

import { useMemo, useState } from 'react';
import { RefreshCw, Shuffle, Download } from 'lucide-react';
import AppButton from '@/components/ui/AppButton';
import { AppField, AppInput } from '@/components/ui/AppField';

function randomData() {
  return `DEMO-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

export default function QrDemoPage() {
  const [data, setData] = useState(randomData());
  const [size, setSize] = useState(500);
  const [color, setColor] = useState('#000000');
  const [nonce, setNonce] = useState(0);

  const src = useMemo(() => {
    const params = new URLSearchParams({
      data,
      size: String(size),
      color,
      t: String(nonce),
    });
    return `/api/qr-demo?${params.toString()}`;
  }, [data, size, color, nonce]);

  return (
    <main className="min-h-screen bg-canvas">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <p className="text-[11px] font-bold tracking-[1.5px] text-brand uppercase mb-1.5">Tools</p>
        <h1 className="font-display text-3xl font-black text-gray-900">QR Logo Demo</h1>
        <p className="text-sm text-gray-500 mt-1.5">
          Generates a scannable QR with <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">public/QR Logo-01.jpg</code> centered.
        </p>

        <div className="mt-6 rounded-card border border-gray-200/80 bg-white p-5 shadow-elev-1 space-y-4">
          <AppField label="QR data">
            {(props) => (
              <AppInput {...props} value={data} onChange={(e) => setData(e.target.value)} />
            )}
          </AppField>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[13px] font-semibold text-gray-700">Size</label>
              <span className="text-[13px] font-semibold text-brand tabular-nums">{size}px</span>
            </div>
            <input type="range" min={240} max={900} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full" />
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">Color</label>
            <div className="flex items-center gap-3">
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-14 rounded-tap border border-gray-200 bg-white p-1" />
              <span className="text-sm font-medium text-gray-500 tabular-nums">{color}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <AppButton
              variant="primary"
              icon={<Shuffle size={15} />}
              onClick={() => { setData(randomData()); setNonce((n) => n + 1); }}
            >
              Random QR
            </AppButton>
            <AppButton variant="outline" icon={<RefreshCw size={15} />} onClick={() => setNonce((n) => n + 1)}>
              Refresh
            </AppButton>
            <a
              href={src}
              download="qr-logo-demo.png"
              className="inline-flex items-center justify-center gap-2 h-11 px-4 text-sm font-semibold rounded-tap border border-gray-200 bg-white text-gray-700 hover:border-brand/40 hover:text-brand transition"
            >
              <Download size={15} /> Download
            </a>
          </div>
        </div>

        <div className="mt-6 inline-block rounded-card border border-gray-200 bg-white p-4 shadow-elev-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="QR demo" width={Math.min(size, 520)} height={Math.min(size, 520)} className="block" />
        </div>
      </div>
    </main>
  );
}
