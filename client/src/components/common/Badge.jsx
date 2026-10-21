import React from 'react';

export function Badge({ children, variant = 'indigo', className = '', size = 'sm' }) {
  const variants = {
    brand: 'bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30 shadow-2xs',
    indigo: 'bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30 shadow-2xs',
    violet: 'bg-violet-50 text-violet-700 border border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30 shadow-2xs',
    emerald: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 shadow-2xs',
    amber: 'bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 shadow-2xs',
    rose: 'bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30 shadow-2xs',
    slate: 'bg-slate-100 text-slate-700 border border-slate-200/80 dark:bg-slate-800/80 dark:text-slate-300 dark:border-white/10 shadow-2xs',
    sky: 'bg-sky-50 text-sky-700 border border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30 shadow-2xs',
    cyan: 'bg-cyan-50 text-cyan-700 border border-cyan-200/80 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30 shadow-2xs',
  };

  const sizes = {
    xs: 'px-2 py-0.5 text-[10px] font-semibold gap-1',
    sm: 'px-2.5 py-0.5 text-xs font-semibold gap-1.5',
    md: 'px-3.5 py-1 text-sm font-semibold gap-2',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium transition-colors ${variants[variant] || variants.indigo} ${sizes[size] || sizes.sm} ${className}`}
    >
      {children}
    </span>
  );
}

export default Badge;
