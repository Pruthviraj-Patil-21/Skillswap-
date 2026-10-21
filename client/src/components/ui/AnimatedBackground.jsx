import React from 'react';

/**
 * AnimatedBackground Component
 * Provides an atmospheric, elegant background with subtle dot/grid pattern
 * and soft ambient glow that adapts naturally to light and dark themes.
 */
export function AnimatedBackground({
  children,
  className = '',
  pattern = 'grid', // 'grid' | 'dots'
}) {
  return (
    <div className={`relative w-full overflow-hidden transition-colors duration-200 ${className}`}>
      {/* Pattern Overlay for Light Mode */}
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-40 dark:hidden"
        style={{
          backgroundImage:
            pattern === 'dots'
              ? 'radial-gradient(rgba(99, 102, 241, 0.18) 1px, transparent 1px)'
              : 'linear-gradient(to right, rgba(99, 102, 241, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(99, 102, 241, 0.08) 1px, transparent 1px)',
          backgroundSize: pattern === 'dots' ? '24px 24px' : '48px 48px',
          maskImage: 'radial-gradient(ellipse 70% 60% at 50% 10%, #000 60%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 70% 60% at 50% 10%, #000 60%, transparent 100%)',
        }}
        aria-hidden="true"
      />

      {/* Pattern Overlay for Dark Mode */}
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-25 hidden dark:block"
        style={{
          backgroundImage:
            pattern === 'dots'
              ? 'radial-gradient(rgba(255, 255, 255, 0.25) 1px, transparent 1px)'
              : 'linear-gradient(to right, rgba(255, 255, 255, 0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.07) 1px, transparent 1px)',
          backgroundSize: pattern === 'dots' ? '24px 24px' : '48px 48px',
          maskImage: 'radial-gradient(ellipse 70% 60% at 50% 10%, #000 60%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 70% 60% at 50% 10%, #000 60%, transparent 100%)',
        }}
        aria-hidden="true"
      />

      {/* Primary Radiant Ambient Glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[450px] rounded-full blur-[130px] opacity-25 dark:opacity-40 z-0"
        style={{
          background: 'radial-gradient(circle, #6366f1 0%, #4338ca 40%, transparent 80%)',
        }}
        aria-hidden="true"
      />

      {/* Secondary Ambient Glow */}
      <div
        className="pointer-events-none absolute top-10 right-[10%] w-[500px] h-[400px] rounded-full blur-[120px] opacity-20 dark:opacity-35 z-0"
        style={{
          background: 'radial-gradient(circle, #8b5cf6 0%, #38bdf8 40%, transparent 80%)',
        }}
        aria-hidden="true"
      />

      {/* Subtle Bottom Accent Glow */}
      <div
        className="pointer-events-none absolute -bottom-20 left-[10%] w-[500px] h-[300px] rounded-full blur-[120px] opacity-15 dark:opacity-25 z-0"
        style={{
          background: 'radial-gradient(circle, #4f46e5 0%, #06b6d4 50%, transparent 80%)',
        }}
        aria-hidden="true"
      />

      {/* Content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export default AnimatedBackground;
