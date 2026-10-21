import React from 'react';

export function Card({ children, className = '', hover = false, glow = false, onClick, ...props }) {
  return (
    <div
      onClick={onClick}
      className={`relative bg-white dark:bg-slate-900/80 backdrop-blur-xl rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-white/10 shadow-sm dark:shadow-xl p-5 sm:p-6 transition-all duration-300 text-slate-900 dark:text-slate-100 ${
        hover ? 'hover:border-indigo-400 dark:hover:border-indigo-500/40 hover:shadow-xl hover:shadow-indigo-500/10 hover:-translate-y-1 cursor-pointer' : ''
      } ${glow ? 'ring-1 ring-indigo-500/30 shadow-glow' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return <div className={`pb-4 border-b border-slate-100 dark:border-white/10 ${className}`}>{children}</div>;
}

export function CardContent({ children, className = '' }) {
  return <div className={`pt-4 ${className}`}>{children}</div>;
}
