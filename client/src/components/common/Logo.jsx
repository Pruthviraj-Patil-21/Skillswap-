import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext.jsx';

/**
 * Skillswap Campus - Official Brand Mark and Identity Component
 *
 * Distinctive geometric dual-loop emblem representing reciprocal student skill exchange
 * with an intersecting spark/node of collaborative learning.
 *
 * Variants:
 *  - 'full': Icon mark + styled 'SkillSwap' wordmark + 'CAMPUS' pill badge
 *  - 'icon': Standalone vector mark in rounded protective frame
 *  - 'compact': Icon + bold title only (no pill)
 *
 * Themes:
 *  - 'light': Dark text for light background surfaces (navbars, landing light sections)
 *  - 'dark': White/light text for dark hero, auth panels, and dark surfaces
 */
export function LogoIcon({ size = 36, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 transition-transform duration-200 group-hover:scale-105 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ss-logo-grad-primary" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="50%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
        <linearGradient id="ss-logo-grad-accent" x1="10" y1="38" x2="38" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>

      {/* Teacher flow arc */}
      <path
        d="M13 14.5C13 10.3579 16.3579 7 20.5 7H31C36.5228 7 41 11.4772 41 17C41 21.611 37.8863 25.5 33.5 26.6V26.6C30.5 27.3 28 29.5 28 32.5V33"
        stroke="url(#ss-logo-grad-primary)"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Learner reciprocal arc */}
      <path
        d="M35 33.5C35 37.6421 31.6421 41 27.5 41H17C11.4772 41 7 36.5228 7 31C7 26.389 10.1137 22.5 14.5 21.4V21.4C17.5 20.7 20 18.5 20 15.5V15"
        stroke="url(#ss-logo-grad-accent)"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Reciprocal intersection node */}
      <circle cx="24" cy="24" r="3.2" fill="#4F46E5" />
      <circle cx="24" cy="24" r="1.6" fill="#FFFFFF" />

      {/* Subtle terminus accents */}
      <circle cx="13" cy="14.5" r="2.2" fill="#8B5CF6" />
      <circle cx="35" cy="33.5" r="2.2" fill="#06B6D4" />
    </svg>
  );
}

export function Logo({
  variant = 'full',
  theme = 'auto',
  size = 'md',
  to = '/',
  clickable = true,
  className = '',
}) {
  let isContextDark = false;
  try {
    const themeContext = useTheme();
    isContextDark = themeContext.isDark;
  } catch (e) {
    // fallback if used outside ThemeProvider
    isContextDark = false;
  }

  const isDark = theme === 'auto' ? isContextDark : theme === 'dark';

  const iconSizes = {
    sm: 28,
    md: 34,
    lg: 42,
    xl: 52,
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-xl',
    xl: 'text-2xl',
  };

  const badgeSizes = {
    sm: 'text-[9px] px-1.5 py-0.2',
    md: 'text-[10px] px-2 py-0.5',
    lg: 'text-[11px] px-2.5 py-0.5',
    xl: 'text-xs px-3 py-1',
  };

  const content = (
    <div className={`inline-flex items-center gap-2.5 group select-none ${className}`}>
      {/* Icon Frame */}
      <div
        className={`relative flex items-center justify-center rounded-xl transition-all duration-200 ${
          isDark
            ? 'bg-slate-900/90 border border-slate-700/80 shadow-md shadow-indigo-950/40 group-hover:border-indigo-500/50'
            : 'bg-white border border-slate-200/90 shadow-2xs group-hover:border-indigo-300'
        } p-1.5`}
      >
        <LogoIcon size={iconSizes[size] || 34} />
      </div>

      {variant !== 'icon' && (
        <div className="flex items-center tracking-tight">
          <span
            className={`font-black ${textSizes[size] || 'text-lg'} transition-colors ${
              isDark
                ? 'text-white group-hover:text-indigo-300'
                : 'text-slate-900 group-hover:text-indigo-600'
            }`}
          >
            Skill<span className="text-indigo-600 dark:text-indigo-400">swap</span>
          </span>

          {variant === 'full' && (
            <span
              className={`ml-1.5 font-bold uppercase tracking-wider rounded-md border ${
                badgeSizes[size] || 'text-[10px]'
              } ${
                isDark
                  ? 'bg-indigo-950/80 text-indigo-300 border-indigo-700/50'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200/80'
              }`}
            >
              Campus
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (clickable && to) {
    return (
      <Link to={to} className="inline-flex focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl">
        {content}
      </Link>
    );
  }

  return content;
}

export default Logo;
