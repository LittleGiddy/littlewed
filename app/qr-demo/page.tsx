'use client';

import { useMemo, useState } from 'react';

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
    <main style={{ maxWidth: 760, margin: '40px auto', padding: 24, fontFamily: 'sans-serif' }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>QR Logo Demo</h1>
      <p style={{ color: '#555', marginBottom: 24 }}>
        Generates a scannable QR with <code>public/QR Logo-01.jpg</code> centered.
      </p>

      <div style={{ display: 'grid', gap: 12, marginBottom: 20 }}>
        <label>
          <div>QR data</div>
          <input
            value={data}
            onChange={(e) => setData(e.target.value)}
            style={{ width: '100%', padding: 10, border: '1px solid #ccc', borderRadius: 8 }}
          />
        </label>
        <label>
          <div>Size: {size}px</div>
          <input type="range" min={240} max={900} value={size} onChange={(e) => setSize(Number(e.target.value))} style={{ width: '100%' }} />
        </label>
        <label>
          <div>Color</div>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        </label>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => { setData(randomData()); setNonce((n) => n + 1); }} style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid #111', background: '#111', color: '#fff' }}>
            Random QR
          </button>
          <button onClick={() => setNonce((n) => n + 1)} style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid #ccc', background: '#fff' }}>
            Refresh
          </button>
          <a href={src} download="qr-logo-demo.png" style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid #ccc', textDecoration: 'none', color: '#111' }}>
            Download
          </a>
        </div>
      </div>

      <div style={{ padding: 16, border: '1px solid #eee', borderRadius: 12, display: 'inline-block', background: '#fff' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="QR demo" width={Math.min(size, 520)} height={Math.min(size, 520)} style={{ display: 'block' }} />
      </div>
    </main>
  );
}
