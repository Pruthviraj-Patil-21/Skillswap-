import React, { useState } from 'react';
import { motion } from 'framer-motion';

/**
 * LiquidMetalButton Component (Vengeance UI Inspiration: vengenceui.com)
 * A distinctive, ultra-premium animated primary call-to-action button.
 *
 * Features:
 * - Iridescent liquid-metal reflection with animated chrome highlight waves
 * - Micro-interaction spring on hover & click
 * - Accessible native <button> with full keyboard focus support
 * - Clean loading spinner and disabled state handling
 */
export function LiquidMetalButton({
  children,
  onClick,
  icon,
  size = 'lg',
  className = '',
  disabled = false,
  loading = false,
  type = 'button',
  ...props
}) {
  const [isHovered, setIsHovered] = useState(false);

  const sizeClasses = {
    sm: 'px-4 py-2 text-xs rounded-xl',
    md: 'px-5 py-2.5 text-sm rounded-xl',
    lg: 'px-7 py-3.5 text-base rounded-2xl',
  };

  return (
    <motion.button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileHover={{ scale: disabled || loading ? 1 : 1.025 }}
      whileTap={{ scale: disabled || loading ? 1 : 0.975 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className={`group relative inline-flex items-center justify-center font-bold text-white overflow-hidden shadow-xl focus:outline-none focus:ring-2 focus:ring-brand-400 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses[size] || sizeClasses.lg} ${className}`}
      style={{
        background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 35%, #4338ca 70%, #1e1b4b 100%)',
        boxShadow: isHovered
          ? '0 10px 30px -4px rgba(79, 70, 229, 0.6), inset 0 1px 2px 0 rgba(255, 255, 255, 0.5)'
          : '0 4px 20px -2px rgba(79, 70, 229, 0.4), inset 0 1px 1px 0 rgba(255, 255, 255, 0.35)',
      }}
      {...props}
    >
      {/* Liquid Metal Animated Border Ring */}
      <span
        className="absolute inset-0 rounded-[inherit] p-[1.5px] pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, rgba(255,255,255,0.8), rgba(165,180,252,0.4), rgba(129,140,248,0.9), rgba(255,255,255,0.8))',
          backgroundSize: '200% 200%',
          mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
          maskComposite: 'exclude',
          WebkitMaskComposite: 'xor',
          animation: 'liquid-metal-flow 3s ease infinite',
        }}
      />

      {/* Fluid Metallic Wave Sheen */}
      <motion.span
        className="absolute -inset-full pointer-events-none opacity-40 group-hover:opacity-75 transition-opacity"
        animate={{
          x: isHovered ? ['-100%', '100%'] : '0%',
        }}
        transition={{
          repeat: Infinity,
          repeatType: 'mirror',
          duration: 3,
          ease: 'easeInOut',
        }}
        style={{
          background: 'radial-gradient(circle, rgba(255,255,255,0.45) 0%, rgba(139,92,246,0.3) 35%, transparent 70%)',
          transform: 'rotate(25deg)',
        }}
      />

      {/* Button Content */}
      <span className="relative z-10 flex items-center justify-center gap-2.5 tracking-wide text-white drop-shadow-sm">
        {loading ? (
          <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
          </svg>
        ) : (
          <>
            <span>{children}</span>
            {icon && (
              <span className="transition-transform duration-200 group-hover:translate-x-1">
                {icon}
              </span>
            )}
          </>
        )}
      </span>
    </motion.button>
  );
}
