import React from 'react';

export function LoadingSpinner({ size = 'md', message = 'Loading...', fullPage = false }) {
  const sizes = {
    sm: 'w-5 h-5 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  };

  const spinner = (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        className={`${sizes[size] || sizes.md} rounded-full border-black/15 border-t-black dark:border-white/20 dark:border-t-white animate-spin`}
      />
      {message && <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">{message}</p>}
    </div>
  );

  if (fullPage) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center w-full">
        {spinner}
      </div>
    );
  }

  return <div className="py-8 flex justify-center w-full">{spinner}</div>;
}
