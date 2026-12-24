'use client';

import { smsUnits, SMS_MAX_CHARS_PER_PART } from '@/lib/sms/units';

export default function SmsCounter({
  text,
  className = '',
  maxParts = null,
}: {
  text: string;
  className?: string;
  maxParts?: number | null;
}) {
  const { chars, parts } = smsUnits(text);
  const over = maxParts != null && parts > maxParts;
  return (
    <span
      className={`text-[12px] tabular-nums ${over ? 'text-warn font-semibold' : 'text-gray-500'} ${className}`.trim()}
      title={`NextSMS counts ${SMS_MAX_CHARS_PER_PART} characters per SMS${
        maxParts != null ? ` - max ${maxParts} SMS per guest on your plan` : ''
      }`}
    >
      {chars.toLocaleString()} characters · {parts > 0 ? `${parts} SMS` : '0 SMS'}
      {over ? ` (max ${maxParts} on your plan)` : ''}
    </span>
  );
}
