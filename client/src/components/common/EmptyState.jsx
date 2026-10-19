import React from 'react';
import { Button } from './Button.jsx';

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div className={`flex flex-col items-center justify-center text-center p-10 bg-white/80 backdrop-blur-sm rounded-3xl border border-dashed border-slate-300/90 shadow-xs ${className}`}>
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-50 to-indigo-50 border border-brand-100/60 flex items-center justify-center text-brand-600 mb-4 shadow-sm">
          <Icon className="w-7 h-7" />
        </div>
      )}
      <h3 className="text-base font-bold text-slate-900 tracking-tight">{title}</h3>
      {description && <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-sm leading-relaxed">{description}</p>}
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button variant="primary" size="sm" onClick={onAction} className="!rounded-xl shadow-sm">
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
