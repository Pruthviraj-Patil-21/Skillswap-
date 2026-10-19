import React from 'react';

export function Badge({ children, variant = 'indigo', className = '', size = 'sm' }) {
  const variants = {
    indigo: 'bg-brand-50 text-brand-700 border border-brand-200',
    violet: 'bg-violet-50 text-violet-700 border border-violet-200',
    emerald: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border border-amber-200',
    rose: 'bg-rose-50 text-rose-700 border border-rose-200',
    slate: 'bg-slate-100 text-slate-700 border border-slate-200',
    sky: 'bg-sky-50 text-sky-700 border border-sky-200',
  };

  const sizes = {
    xs: 'px-1.5 py-0.5 text-[10px]',
    sm: 'px-2.5 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full ${variants[variant] || variants.indigo} ${sizes[size] || sizes.sm} ${className}`}
    >
      {children}
    </span>
  );
}
