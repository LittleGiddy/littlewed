// lib/image-storage.ts - Updated with Cloudinary storage
import './fonts';
import { v2 as cloudinary } from 'cloudinary';
import { prisma } from './prisma';
import { generateQRWithLogo } from './qr';
import { guestTypeLabel } from './guestTypes';
import { textSvg } from './cardFonts';
import sharp from 'sharp';

// ─── Cloudinary Configuration ──────────────────────────────────────────
cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ─── Constants ──────────────────────────────────────────────────────────
/**
 * The canvas width the card designers lay out against. Font sizes are stored
 * in these units and scaled to the real card width at render time, so the same
 * design works for an 800px upload and a 1080px one. The designer's canvas
 * height follows the template's aspect ratio, so width-only scaling keeps the
 * generated card pixel-identical to what the tenant sees on screen.
 */
export const DESIGNER_WIDTH = 800;
const DESIGNER_HEIGHT = 1200;

// ─── Type definitions ─────────────────────────────────────────────────────
interface EventLike {
  tenantId: string;
  templateCardUrl: string | null;
  qrPlacementX: number | null;
  qrPlacementY: number | null;
  qrSize: number | null;
  qrRotation: number | null;
  qrColor: string | null;
  includeName: boolean | null;
  namePlacementX: number | null;
  namePlacementY: number | null;
  nameFontSize: number | null;
  nameFontColor: string | null;
  nameFontFamily: string | null;
  overlayColor: string | null;
  overlayOpacity: number | null;
  designLayers: any;
  name?: string | null;
  venue?: string | null;
  date?: string | Date | null;
}

function getGuestFullName(guest: any): string {
  const name = guest?.name || '';
  const title = guest?.title || '';
  if (!name && !title) return 'Unknown Guest';
  return title ? `${title} ${name}`.trim() : name.trim();
}

// Composes the display name for a card. For a shared DOUBLE card (multiple
// guests sharing a cardGroupId), join the members' names with " & ".
export function composeCardName(guest: any, groupMembers: any[] = []): string {
  const primaryName = getGuestFullName(guest);

  if ((!guest.checkInGroupId && !guest.cardGroupId) || groupMembers.length === 0) {
    return primaryName;
  }

  // Order members deterministically (insertion order, then id) so every card
  // generated for the same group composes the SAME name string. Previously the
  // generating guest was forced first, so generating for Marco produced
  // "Marco & Tumaini" and generating for Tumaini produced "Tumaini & Marco" -
  // the two shared cards disagreed.
  const memberNames = groupMembers
    .slice()
    .sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (ta !== tb) return ta - tb;
      return String(a.id).localeCompare(String(b.id));
    })
    .map((m) => getGuestFullName(m));

  const unique = Array.from(new Set(memberNames));
  if (unique.length === 1) {
    return unique[0];
  }
  return unique.join(' & ');
}

export async function fetchTemplateBuffer(templateCardUrl: string): Promise<Buffer> {
  const response = await fetch(templateCardUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch template card: ${response.statusText}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function renderTextSvg(
  text: string,
  options: {
    fontSize: number;
    fontFamily: string;
    color: string;
    width: number;
    height: number;
    x: number;
    y: number;
    rotation: number;
    shadow?: boolean;
    textAlign?: 'left' | 'center' | 'right';
    maxWidth?: number;
  }
): Promise<Buffer> {
  const svg = textSvg({
    text,
    fontSize: options.fontSize,
    fontFamily: options.fontFamily,
    color: options.color,
    width: options.width,
    height: options.height,
    x: options.x,
    y: options.y,
    rotation: options.rotation,
    shadow: options.shadow,
    textAlign: options.textAlign,
    maxWidth: options.maxWidth,
  });

  return await sharp(Buffer.from(svg)).png().toBuffer();
}

/** Parse a CSS-ish colour (hex or rgb/rgba) into sharp's RGBA form. */
function parseColorToRgba(input: string): { r: number; g: number; b: number; alpha: number } {
  const str = (input || '').trim();

  const hex = str.match(/^#?([0-9a-f]{3,8})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length <= 4) h = h.split('').map((c) => c + c).join('');
    return {
      r: parseInt(h.slice(0, 2), 16) || 0,
      g: parseInt(h.slice(2, 4), 16) || 0,
      b: parseInt(h.slice(4, 6), 16) || 0,
      alpha: h.length >= 8 ? (parseInt(h.slice(6, 8), 16) || 0) / 255 : 1,
    };
  }

  const rgb = str.match(/rgba?\(([^)]+)\)/i);
  if (rgb) {
    const parts = rgb[1].split(',').map((s) => parseFloat(s.trim()));
    return {
      r: Math.min(255, Math.max(0, parts[0] || 0)),
      g: Math.min(255, Math.max(0, parts[1] || 0)),
      b: Math.min(255, Math.max(0, parts[2] || 0)),
      alpha: parts.length > 3 && !isNaN(parts[3]) ? Math.min(1, Math.max(0, parts[3])) : 1,
    };
  }

  return { r: 0, g: 0, b: 0, alpha: 1 };
}

async function applyOverlay(
  cardBuffer: Buffer,
  overlayColor: string,
  overlayOpacity: number
): Promise<Buffer> {
  if (!overlayColor || !overlayOpacity || overlayOpacity <= 0) {
    return cardBuffer;
  }

  const metadata = await sharp(cardBuffer).metadata();
  const width = metadata.width || 800;
  const height = metadata.height || 1200;

  // Honour the opacity slider. Previously the overlay was always composited at
  // full strength, so the designer preview and the generated card disagreed.
  const base = parseColorToRgba(overlayColor);
  const overlayBuffer = await sharp({
    create: {
      width: width,
      height: height,
      channels: 4,
      background: {
        ...base,
        alpha: base.alpha * Math.min(1, Math.max(0, overlayOpacity)),
      },
    },
  })
    .png()
    .toBuffer();

  return await sharp(cardBuffer)
    .composite([
      {
        input: overlayBuffer,
        top: 0,
        left: 0,
        blend: 'overlay',
      },
    ])
    .png()
    .toBuffer();
}

// ─── Save to Cloudinary ────────────────────────────────────────────────
async function saveToCloudinary(buffer: Buffer, filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    // The upload_stream method is used for server-side uploads from a buffer
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: filePath.split('/')[0], // Organize by tenant/event (e.g., "guests/tenant123")
        public_id: filePath.split('/')[1].split('.')[0], // Use guest ID as public ID
        format: 'png',
        overwrite: true, // Overwrite if the guest card is regenerated
        use_filename: true,
        unique_filename: false,
      },
      (error, result) => {
        if (error) {
          console.error('[Cloudinary] Upload error:', error);
          reject(error);
        } else if (!result?.secure_url) {
          // Never resolve with an empty URL - treat it as a failure so callers
          // don't persist blank card URLs and strand guests with no card.
          const err = new Error(`[Cloudinary] Upload returned no secure_url for ${filePath}`);
          console.error(err.message);
          reject(err);
        } else {
          resolve(result.secure_url);
        }
      }
    );
    
    uploadStream.end(buffer);
  });
}

export async function generateCardForGuest(
  guest: any,
  event: EventLike,
  cardBuffer: Buffer,
  displayNameOverride?: string
): Promise<string> {
  // ─── 1. Get actual image dimensions ──────────────────────────────────
  const metadata = await sharp(cardBuffer).metadata();
  const actualWidth = metadata.width || 800;
  const actualHeight = metadata.height || 1200;

  // ─── 2. Calculate scale factor ──────────────────────────────────────
  // Cards are designed on an 800px-wide canvas whose height follows the
  // template's aspect ratio, so font sizes scale by WIDTH alone. That makes
  // the rendered text the same size the designer shows at DESIGNER_WIDTH, for
  // any template ratio. Vertical positions are percentages and need no scale.
  const scaleFactor = actualWidth / DESIGNER_WIDTH;

  console.log('[CardGen] Scaling:', {
    designerSize: `${DESIGNER_WIDTH}x${DESIGNER_HEIGHT}`,
    actualSize: `${actualWidth}x${actualHeight}`,
    scaleFactor: scaleFactor.toFixed(2)
  });

  // ─── 3. Apply overlay ──────────────────────────────────────────────────
  let processedBuffer = cardBuffer;
  
  if (event.overlayColor && event.overlayOpacity && event.overlayOpacity > 0) {
    processedBuffer = await applyOverlay(
      processedBuffer,
      event.overlayColor,
      event.overlayOpacity
    );
  }

  // ─── 4. Parse design layers ────────────────────────────────────────────
  let designLayers: any[] = [];
  try {
    if (event.designLayers) {
      if (typeof event.designLayers === 'string') {
        const parsed = JSON.parse(event.designLayers);
        if (Array.isArray(parsed)) designLayers = parsed;
      } else if (Array.isArray(event.designLayers)) {
        designLayers = event.designLayers;
      }
    }
  } catch (e) {
    console.warn('Failed to parse designLayers:', e);
    designLayers = [];
  }

  // Guard against malformed stored layers (null elements) so one bad layer
  // can never crash card generation.
  designLayers = (designLayers || []).filter((l) => l && typeof l === 'object');

  console.log('[CardGen] Design layers count:', designLayers.length);

  // ─── 5. Add ALL text layers from design ──────────────────────────────
  const textComposites: sharp.OverlayOptions[] = [];
  
  if (designLayers.length > 0) {
    const textLayers = designLayers.filter(l => l.type === 'text');
    
    const guestFullName = displayNameOverride || getGuestFullName(guest);
    const guestTitle = guest?.title || '';
    const cardNumber = guest?.cardNumber || '';
    // FAMILIA/WAKWE render with their group count, e.g. "Familia 30".
    const guestType = guestTypeLabel(guest?.guestType, guest?.groupTotal ?? guest?.guestCount);
    const eventName = event?.name || '';
    const eventDate = event?.date ? new Date(event.date).toLocaleDateString('sw-TZ', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }) : '';
    const venue = event?.venue || '';

    for (const layer of textLayers) {
      if (!layer || layer.visible === false) continue;
      
      let text = layer.text || '';
      
      if (layer.isGuestName) {
        text = guestFullName;
      } else if (layer.isGuestType) {
        text = guestType;
      } else if (layer.isCardNumber) {
        text = cardNumber;
      } else {
        text = String(text)
          .replace(/{guestName}/g, guestFullName)
          .replace(/{guestTitle}/g, guestTitle)
          .replace(/{cardNumber}/g, cardNumber)
          .replace(/{eventName}/g, eventName)
          .replace(/{eventDate}/g, eventDate)
          .replace(/{venue}/g, venue)
          .replace(/{guestType}/g, guestType);
      }

      if (!text || text.trim() === '') continue;

      // Position using percentage of actual dimensions
      const x = ((layer.x || 50) / 100) * actualWidth;
      const y = ((layer.y || 50) / 100) * actualHeight;
      
      // Scale font size from designer to actual card size
      const fontSize = Math.round((layer.fontSize || 24) * scaleFactor);
      
      // Get text alignment from layer, default to 'left'
      const textAlign = layer.textAlign || 'left';
      
      console.log('[CardGen] Layer:', {
        text: text.substring(0, 20),
        textAlign: textAlign,
        layerX: layer.x,
        layerY: layer.y,
        convertedX: Math.round(x),
        convertedY: Math.round(y),
        designerFontSize: layer.fontSize,
        scaledFontSize: fontSize,
        fontFamily: layer.fontFamily
      });
      
      try {
        const textImage = await renderTextSvg(text, {
          fontSize: fontSize,
          fontFamily: layer.fontFamily || 'Playfair Display',
          color: layer.color || '#ffffff',
          width: actualWidth,
          height: actualHeight,
          x: x,
          y: y,
          rotation: layer.rotation || 0,
          shadow: !!layer.shadow,
          textAlign: textAlign,
          // Long guest names (or a shared DOUBLE card joined with " & ") are
          // capped at 96% of the card width and shrink in font size, so the
          // run is never clipped at the card edge.
          maxWidth: actualWidth * 0.96,
        });

        textComposites.push({
          input: textImage,
          top: 0,
          left: 0,
        });
      } catch (layerError) {
        console.error(`Failed to render text layer: ${text}`, layerError);
      }
    }
  }

  if (textComposites.length > 0) {
    processedBuffer = await sharp(processedBuffer)
      .composite(textComposites)
      .png()
      .toBuffer();
  }

  // ─── 6. Add QR code ──────────────────────────────────────────────────
  const qrSize = Math.round((event.qrSize || 150) * scaleFactor);
  const qrX = event.qrPlacementX ?? 85;
  const qrY = event.qrPlacementY ?? 85;
  const qrColor = event.qrColor || '#0D4B4B';
  const qrRotation = event.qrRotation || 0;
  const cardNumber = guest.cardNumber || '00000';

  const qrCenterX = (qrX / 100) * actualWidth;
  const qrCenterY = (qrY / 100) * actualHeight;
  const margin = Math.round(20 * scaleFactor);

  // Place a box of `size` so its centre lands on `center`, keeping it inside
  // the card. If it is bigger than the usable card it is centred instead of
  // clamped to a corner.
  const clampTopLeft = (center: number, size: number, max: number) => {
    if (size + margin * 2 >= max) return (max - size) / 2;
    return Math.min(max - size - margin, Math.max(margin, center - size / 2));
  };

  console.log('[CardGen] QR:', {
    designerSize: event.qrSize || 150,
    scaledSize: qrSize,
    qrX: qrX,
    qrY: qrY,
    centerX: Math.round(qrCenterX),
    centerY: Math.round(qrCenterY),
  });

  let finalBuffer = processedBuffer;

  // QR generation is isolated so an invalid QR color / oversized card number
  // degrades to "no QR on this card" instead of aborting card generation.
  try {
    let qrBuffer: Buffer;
    try {
      qrBuffer = await generateQRWithLogo(cardNumber, qrSize, qrColor, '#FFFFFF');
    } catch (colorError) {
      // Fall back to the default QR color once before giving up.
      console.error('[CardGen] QR color invalid, retrying with default:', colorError);
      qrBuffer = await generateQRWithLogo(cardNumber, qrSize, '#0D4B4B', '#FFFFFF');
    }

    let qrToComposite = qrBuffer;
    let qrWidth = qrSize;
    let qrHeight = qrSize;
    try {
      if (qrRotation !== 0) {
        // Rotate around the centre (transparent padding) so the QR pivots on
        // the same point the designer preview uses.
        qrToComposite = await sharp(qrBuffer)
          .rotate(qrRotation, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .png()
          .toBuffer();
        const rotatedMeta = await sharp(qrToComposite).metadata();
        qrWidth = rotatedMeta.width || qrSize;
        qrHeight = rotatedMeta.height || qrSize;
      }

      const left = clampTopLeft(qrCenterX, qrWidth, actualWidth);
      const top = clampTopLeft(qrCenterY, qrHeight, actualHeight);

      finalBuffer = await sharp(processedBuffer)
        .composite([
          {
            input: qrToComposite,
            top: Math.round(top),
            left: Math.round(left),
          },
        ])
        .png()
        .toBuffer();
    } catch (qrError) {
      console.error('Failed to composite QR code:', qrError);
    }
  } catch (qrGenError) {
    console.error('QR generation failed entirely - card saved without QR:', qrGenError);
  }

  // ─── 7. Save to Cloudinary ──────────────────────────────────────────
  const filePath = `${event.tenantId}/${guest.id}`;
  const publicUrl = await saveToCloudinary(finalBuffer, filePath);

  console.log('[CardGen] ✅ Card saved to Cloudinary:', publicUrl);
  return publicUrl;
}

// ─── Exports ──────────────────────────────────────────────────────────────
export async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await fn(items[current]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

export async function generateAndStoreCardForGuest(guestId: string): Promise<string> {
  const guest = await prisma.guest.findUnique({
    where: { id: guestId },
    include: { event: true },
  });

  if (!guest) {
    throw new Error('Guest not found');
  }

  const event = guest.event;
  if (!event.templateCardUrl) {
    throw new Error('No invitation card template configured for this event');
  }

  const cardBuffer = await fetchTemplateBuffer(event.templateCardUrl);

  // ─── Group-aware shared DOUBLE card ─────────────────────────────────
  // If this guest is part of a shared card group, generate ONE composed
  // image (both names) and store the same URL on every group member.
  const groupMembers = guest.checkInGroupId
    ? await prisma.guest.findMany({
        where: {
          eventId: guest.eventId,
          checkInGroupId: guest.checkInGroupId,
        },
      })
    : guest.cardGroupId
      ? await prisma.guest.findMany({
          where: {
            eventId: guest.eventId,
            cardGroupId: guest.cardGroupId,
          },
        })
      : [];

  const displayName = composeCardName(guest, groupMembers);
  const imageUrl = await generateCardForGuest(guest, event, cardBuffer, displayName);

  if (groupMembers.length > 0) {
    const memberIds = groupMembers.map((m) => m.id);
    await prisma.guest.updateMany({
      where: { id: { in: memberIds } },
      data: { invitationCard: imageUrl },
    });
  } else {
    await prisma.guest.update({
      where: { id: guest.id },
      data: { invitationCard: imageUrl },
    });
  }

  return imageUrl;
}

export async function generateAndStoreCardImage(guestId: string): Promise<string> {
  return generateAndStoreCardForGuest(guestId);
}

// ─── Reminder card composition ────────────────────────────────────────────
// Composes the WhatsApp reminder card for a single guest: the uploaded
// background with the guest's name drawn using the saved designer settings
// (position, size, color, alignment, font). Stores the result to Cloudinary
// under the tenant/guest and returns the URL.
export async function generateReminderCardForGuest(
  guest: { id?: string; title?: string | null; name: string },
  event: EventLike & {
    reminderCardUrl: string | null;
    reminderCardNameX?: number | null;
    reminderCardNameY?: number | null;
    reminderCardNameSize?: number | null;
    reminderCardNameColor?: string | null;
    reminderCardNameAlign?: string | null;
    reminderCardNameFont?: string | null;
  }
): Promise<string> {
  if (!event.reminderCardUrl) {
    throw new Error('No reminder card configured for this event');
  }

  const cardBuffer = await fetchTemplateBuffer(event.reminderCardUrl);

  // Reminder cards scale their name by width, matching the designer's 1cqw
  // units. Height is resolved inside composeReminderCard from the same buffer,
  // so the two cannot drift.
  const { width = DESIGNER_WIDTH } = await sharp(cardBuffer).metadata();
  const scaleFactor = width / DESIGNER_WIDTH;

  // ─── Guest name ──────────────────────────────────────────────────────
  const name = getGuestFullName(guest);
  if (!name) {
    throw new Error('Guest has no name');
  }

  // Left unrounded on purpose. The designer sizes the name with
  // `size / 8 * 1cqw`, which is fractional, and a rounded server font size
  // changes the run width by up to half a pixel - enough to shift a centred
  // name visibly off the position that was approved.
  const fontSize = (event.reminderCardNameSize ?? 34) * scaleFactor;
  const finalBuffer = await composeReminderCard(cardBuffer, name, {
    fontSize,
    fontFamily: event.reminderCardNameFont || 'Playfair Display',
    color: event.reminderCardNameColor || '#ffffff',
    align: normaliseReminderAlign(event.reminderCardNameAlign),
    // Percentages are resolved against the card's real pixel dimensions, so a
    // 1080x1620 upload lands the name in the same spot as an 800x1200 one.
    xPct: event.reminderCardNameX ?? 50,
    yPct: event.reminderCardNameY ?? 40,
  });

  const filePath = `${event.tenantId}/${guest.id}-reminder`;
  const publicUrl = await saveToCloudinary(finalBuffer, filePath);

  console.log('[ReminderCard] ✅ Saved:', publicUrl);
  return publicUrl;
}

export interface ReminderCardNameSettings {
  fontSize: number;
  fontFamily: string;
  color: string;
  align: 'left' | 'center' | 'right';
  /** Percentage from the card's left edge. */
  xPct: number;
  /** Percentage from the card's top edge. */
  yPct: number;
}

export function normaliseReminderAlign(value: string | null | undefined): 'left' | 'center' | 'right' {
  return value === 'left' || value === 'right' ? value : 'center';
}

/**
 * Draws the guest name onto a reminder card at the position the designer chose.
 *
 * Kept separate from `generateReminderCardForGuest` so the preview endpoint can
 * produce the exact bytes that would be sent, without uploading anything. If
 * the placement math changes here it changes for both, so the preview can never
 * drift from the delivered card.
 */
export async function composeReminderCard(
  cardBuffer: Buffer,
  name: string,
  settings: ReminderCardNameSettings
): Promise<Buffer> {
  const metadata = await sharp(cardBuffer).metadata();
  const actualWidth = metadata.width || 800;
  const actualHeight = metadata.height || 1200;

  const textImage = await renderTextSvg(name, {
    fontSize: settings.fontSize,
    fontFamily: settings.fontFamily,
    color: settings.color,
    width: actualWidth,
    height: actualHeight,
    x: (settings.xPct / 100) * actualWidth,
    y: (settings.yPct / 100) * actualHeight,
    rotation: 0,
    shadow: false,
    textAlign: settings.align,
  });

  return sharp(cardBuffer).composite([{ input: textImage, top: 0, left: 0 }]).png().toBuffer();
}