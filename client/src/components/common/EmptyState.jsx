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
    <div className={`flex flex-col items-center justify-center text-center p-8 sm:p-12 bg-[#dedad1]/85 backdrop-blur-md rounded-[28px] sm:rounded-[36px] border border-black/[0.08] shadow-sm text-neutral-950 ${className}`}>
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-[#ebe8e2] border border-black/10 flex items-center justify-center text-neutral-900 mb-4 shadow-2xs">
          <Icon className="w-7 h-7" />
        </div>
      )}
      <h3 className="text-base sm:text-lg font-bold text-neutral-950 font-display tracking-tight">{title}</h3>
      {description && <p className="mt-1.5 text-xs sm:text-sm text-neutral-600 max-w-sm leading-relaxed">{description}</p>}
      {actionLabel && onAction && (
        <div className="mt-5">
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-black text-white hover:bg-neutral-800 text-xs font-semibold tracking-wide transition-all shadow-xs cursor-pointer"
          >
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}
