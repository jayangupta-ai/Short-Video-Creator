import type { ReactNode } from 'react';

const TONES: Record<string, string> = {
  gray: 'bg-white/8 text-gray-300 border border-white/10',
  pink: 'bg-pink-500/15 text-pink-300 border border-pink-500/30',
  green: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
  amber: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
  blue: 'bg-sky-500/15 text-sky-300 border border-sky-500/30',
  red: 'bg-red-500/15 text-red-300 border border-red-500/30',
};

export function Badge({
  tone = 'gray',
  children,
  className = '',
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}
