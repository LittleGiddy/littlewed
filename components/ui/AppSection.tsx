import type { ElementType, HTMLAttributes, ReactNode } from 'react';

type AppSectionProps = {
  title?: ReactNode;
  description?: ReactNode;
  eyebrow?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  as?: ElementType;
};

export function AppSection({
  title,
  description,
  eyebrow,
  action,
  children,
  className = '',
  bodyClassName = '',
  as,
}: AppSectionProps) {
  const Tag = (as ?? 'section') as ElementType;

  return (
    <Tag className={className}>
      {title || description || eyebrow || action ? (
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-4">
          <div className="min-w-0">
            {eyebrow ? (
              <p className="text-[11px] font-bold tracking-[1.5px] text-brand uppercase mb-1">
                {eyebrow}
              </p>
            ) : null}
            {title ? (
              <h2 className="text-[17px] font-bold text-gray-900 leading-tight tracking-tight">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="text-[13px] text-gray-400 mt-1 leading-snug">{description}</p>
            ) : null}
          </div>
          {action ? <div className="shrink-0 flex items-center gap-2">{action}</div> : null}
        </div>
      ) : null}
      <div className={bodyClassName}>{children}</div>
    </Tag>
  );
}

type AppStatTone = 'brand' | 'success' | 'warn' | 'danger' | 'neutral' | 'info';

const STAT_TONES: Record<AppStatTone, { icon: string; value: string }> = {
  brand: { icon: 'bg-brand-soft text-brand', value: 'text-gray-900' },
  success: { icon: 'bg-success-soft text-success', value: 'text-gray-900' },
  warn: { icon: 'bg-warn-soft text-warn', value: 'text-gray-900' },
  danger: { icon: 'bg-danger-soft text-danger', value: 'text-gray-900' },
  neutral: { icon: 'bg-gray-100 text-gray-500', value: 'text-gray-900' },
  info: { icon: 'bg-blue-50 text-blue-600', value: 'text-gray-900' },
};

type AppStatProps = {
  label: ReactNode;
  value: ReactNode;
  icon?: ReactNode;
  hint?: ReactNode;
  tone?: AppStatTone;
  className?: string;
};

export function AppStat({ label, value, icon, hint, tone = 'brand', className = '' }: AppStatProps) {
  const styles = STAT_TONES[tone];

  return (
    <div
      className={`rounded-card border border-gray-200/80 bg-white p-4 shadow-elev-1 ${className}`}
    >
      <div className="flex items-start gap-3">
        {icon ? (
          <span className={`w-10 h-10 rounded-tap grid place-items-center shrink-0 ${styles.icon}`}>
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <p className={`text-[22px] font-black leading-none tracking-tight tabular-nums ${styles.value}`}>
            {value}
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.6px] text-gray-400 mt-1.5">
            {label}
          </p>
          {hint ? <p className="text-[11px] text-gray-400 mt-0.5 leading-snug">{hint}</p> : null}
        </div>
      </div>
    </div>
  );
}

type AppToolbarProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
};

export function AppToolbar({ children, className = '', ...rest }: AppToolbarProps) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center gap-2.5 ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

type AppTableShellProps = {
  children: ReactNode;
  className?: string;
  /** Optional sticky header / footer areas. */
  header?: ReactNode;
  footer?: ReactNode;
};

export function AppTableShell({ children, className = '', header, footer }: AppTableShellProps) {
  return (
    <div className={`rounded-card border border-gray-200/80 bg-white shadow-elev-1 overflow-hidden ${className}`}>
      {header ? <div className="px-4 sm:px-5 py-3.5 border-b border-gray-100">{header}</div> : null}
      <div className="overflow-x-auto">{children}</div>
      {footer ? <div className="px-4 sm:px-5 py-3 border-t border-gray-100">{footer}</div> : null}
    </div>
  );
}

export function AppTableHead({ children }: { children: ReactNode }) {
  return (
    <thead>
      <tr className="border-b border-gray-100 bg-gray-50/40">{children}</tr>
    </thead>
  );
}

export function AppTableTh({
  children,
  align = 'left',
  className = '',
}: {
  children?: ReactNode;
  align?: 'left' | 'right' | 'center';
  className?: string;
}) {
  const alignClass = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';
  return (
    <th
      className={`px-4 sm:px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.6px] text-gray-400 ${alignClass} ${className}`}
    >
      {children}
    </th>
  );
}

export function AppTableTd({
  children,
  align = 'left',
  className = '',
}: {
  children?: ReactNode;
  align?: 'left' | 'right' | 'center';
  className?: string;
}) {
  const alignClass = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';
  return <td className={`px-4 sm:px-5 py-3.5 text-sm text-gray-600 ${alignClass} ${className}`}>{children}</td>;
}
