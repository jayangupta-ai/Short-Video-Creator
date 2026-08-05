import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

const FIELD_BASE =
  'w-full rounded-lg border border-white/10 bg-white/6 px-3 py-2 text-sm text-gray-100 placeholder:text-gray-500 transition-colors focus:border-pink-400/60 focus:bg-white/8 focus:outline-none disabled:opacity-50';

export const TextField = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function TextField(
  { className = '', ...rest },
  ref,
) {
  return <input ref={ref} className={`${FIELD_BASE} ${className}`} {...rest} />;
});

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function TextArea(
  { className = '', ...rest },
  ref,
) {
  return <textarea ref={ref} className={`${FIELD_BASE} resize-none leading-relaxed ${className}`} {...rest} />;
});

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-baseline justify-between text-xs font-medium text-gray-400">
        <span>{label}</span>
        {hint ? <span className="text-[11px] text-gray-600">{hint}</span> : null}
      </span>
      {children}
    </label>
  );
}

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className = '', children, ...rest },
  ref,
) {
  return (
    <select ref={ref} className={`${FIELD_BASE} appearance-none bg-[length:1rem] pr-8 ${className}`} {...rest}>
      {children}
    </select>
  );
});
