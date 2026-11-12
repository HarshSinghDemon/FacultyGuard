/**
 * FACULTY GUARD INSTITUTIONAL BUTTON COMPONENT
 * Mandatory Colour System:
 * Primary Light: Primary Green (#263B37), Hover (#1D302C), Text (#FFFFFF)
 * Primary Dark: Primary Green (#7AA88E), Hover (#91B99F), Text (#111318)
 * Secondary Light: Card (#FFFFFF), Border (#DDD8CE), Text (#111318)
 * Secondary Dark: Card (#1B2026), Border (#30383A), Text (#F0ECE5)
 * Accent: Warm Accent (#C7A86B), Dark (#C7A86B)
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
      'bg-[#263B37] text-white hover:bg-[#1D302C] active:bg-[#123628] dark:bg-[#7AA88E] dark:text-[#111318] dark:hover:bg-[#91B99F] border border-transparent shadow-xs transition-colors',
    secondary:
      'bg-[#FFFFFF] text-[#111318] border border-[#DDD8CE] hover:bg-[#F0ECE5] hover:border-[#CBD7C8] dark:bg-[#1B2026] dark:text-[#F0ECE5] dark:border-[#30383A] dark:hover:bg-[#232A30] shadow-2xs transition-colors',
    accent:
      'bg-[#C7A86B] text-[#111318] hover:bg-[#B38944] dark:bg-[#C7A86B] dark:text-[#111318] dark:hover:bg-[#E3C68E] border border-transparent shadow-xs transition-colors font-medium',
    outline:
      'bg-transparent text-[#263B37] dark:text-[#7AA88E] border border-[#263B37]/30 dark:border-[#7AA88E]/40 hover:bg-[#E8E4DA]/60 dark:hover:bg-[#1B2026] hover:border-[#263B37] dark:hover:border-[#7AA88E] transition-colors',
    dangerOutline:
      'bg-transparent text-[#B3261E] dark:text-[#F87171] border border-[#B3261E]/30 dark:border-[#F87171]/40 hover:bg-[#FCE9E7] dark:hover:bg-[#3A1A18] transition-colors',
    ghost:
      'bg-transparent text-[#263B37] dark:text-[#7AA88E] hover:text-[#1D302C] dark:hover:text-[#91B99F] hover:bg-[#E8E4DA]/50 dark:hover:bg-[#1B2026] p-1.5 rounded-md transition-colors',
    disabled:
      'bg-[#DDD8CE]/50 text-[#838780] dark:bg-[#1B2026] dark:text-[#767E80] border border-transparent cursor-not-allowed shadow-none',
  };

  const effectiveVariant = disabled ? 'disabled' : variant;

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      whileHover={!disabled ? { y: -1, transition: { duration: 0.12 } } : undefined}
      whileTap={!disabled ? { scale: 0.98, transition: { duration: 0.08 } } : undefined}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#263B37]/25 dark:focus:ring-[#7AA88E]/30 cursor-pointer disabled:cursor-not-allowed ${sizeStyles[size]} ${variantStyles[effectiveVariant]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export default Button;
