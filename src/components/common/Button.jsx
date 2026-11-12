/**
 * FACULTY GUARD INSTITUTIONAL BUTTON COMPONENT
 * Mandatory Colour System:
 * Primary Light: Primary Green (#245B45), Hover (#194735), Text (#FFFFFF)
 * Primary Dark: Primary Green (#78A88B), Hover (#91B99F), Text (#151B18)
 * Secondary Light: Card (#FFFFFF), Border (#DCE5DA), Text (#17251E)
 * Secondary Dark: Card (#222E27), Border (#35443A), Text (#F0F4EE)
 * Accent: Warm Accent (#C49A54), Dark (#D5B477)
 */

import React from 'react';
import { motion } from 'motion/react';

export function Button({
  children,
  variant = 'primary', // 'primary' | 'secondary' | 'accent' | 'outline' | 'dangerOutline' | 'ghost' | 'disabled'
  size = 'default',   // 'small' | 'default' | 'large'
  disabled = false,
  className = '',
  onClick,
  type = 'button',
  ...props
}) {
  const sizeStyles = {
    small: 'px-3 py-1.5 text-xs font-medium rounded-md',
    default: 'px-4 py-2 text-xs sm:text-sm font-medium rounded-lg',
    large: 'px-5 py-2.5 text-sm sm:text-base font-medium rounded-lg',
  };

  const variantStyles = {
    primary:
      'bg-[#245B45] text-white hover:bg-[#194735] active:bg-[#123628] dark:bg-[#78A88B] dark:text-[#151B18] dark:hover:bg-[#91B99F] border border-transparent shadow-xs transition-colors',
    secondary:
      'bg-[#FFFFFF] text-[#17251E] border border-[#DCE5DA] hover:bg-[#F5F7F3] hover:border-[#CBD7C8] dark:bg-[#222E27] dark:text-[#F0F4EE] dark:border-[#35443A] dark:hover:bg-[#2B3A31] shadow-2xs transition-colors',
    accent:
      'bg-[#C49A54] text-[#17251E] hover:bg-[#B38944] dark:bg-[#D5B477] dark:text-[#151B18] dark:hover:bg-[#E3C68E] border border-transparent shadow-xs transition-colors font-medium',
    outline:
      'bg-transparent text-[#245B45] dark:text-[#78A88B] border border-[#245B45]/30 dark:border-[#78A88B]/40 hover:bg-[#EAF0E7]/60 dark:hover:bg-[#222E27] hover:border-[#245B45] dark:hover:border-[#78A88B] transition-colors',
    dangerOutline:
      'bg-transparent text-[#B3261E] dark:text-[#F87171] border border-[#B3261E]/30 dark:border-[#F87171]/40 hover:bg-[#FCE9E7] dark:hover:bg-[#3A1A18] transition-colors',
    ghost:
      'bg-transparent text-[#245B45] dark:text-[#78A88B] hover:text-[#194735] dark:hover:text-[#91B99F] hover:bg-[#EAF0E7]/50 dark:hover:bg-[#222E27] p-1.5 rounded-md transition-colors',
    disabled:
      'bg-[#DCE5DA]/50 text-[#87948A] dark:bg-[#222E27] dark:text-[#849489] border border-transparent cursor-not-allowed shadow-none',
  };

  const effectiveVariant = disabled ? 'disabled' : variant;

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      whileHover={!disabled ? { y: -1, transition: { duration: 0.12 } } : undefined}
      whileTap={!disabled ? { scale: 0.98, transition: { duration: 0.08 } } : undefined}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#245B45]/25 dark:focus:ring-[#78A88B]/30 cursor-pointer disabled:cursor-not-allowed ${sizeStyles[size]} ${variantStyles[effectiveVariant]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export default Button;
