import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { generateQRWithLogo } from '@/lib/qr';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const data = searchParams.get('data')?.trim() || `DEMO-${randomUUID()}`;
    const size = Math.min(1200, Math.max(200, Number(searchParams.get('size') || 500)));
    const color = searchParams.get('color') || '#000000';

    const png = await generateQRWithLogo(data, size, color, '#FFFFFF');
    return new NextResponse(new Uint8Array(png), {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'no-store',
        'X-QR-Data': data,
      },
    });
  } catch (error) {
    console.error('QR demo generation failed:', error);
    return NextResponse.json({ error: 'Failed to generate QR code' }, { status: 500 });
  }
}
