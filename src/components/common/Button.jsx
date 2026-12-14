/**
 * FACULTY GUARD BUTTON COMPONENT
 * Theme C: Olive primary (#68744E), Sand/Ivory secondary (#FFFCF6), Terracotta restrained accent (#C96A4B).
 */

import React from 'react';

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
    small: 'px-3 py-1.5 text-xs font-medium rounded-lg',
    default: 'px-4 py-2 text-xs sm:text-sm font-medium rounded-lg',
    large: 'px-5 py-2.5 text-sm font-medium rounded-xl',
  };

  const variantStyles = {
    primary:
      'bg-[#68744E] text-white hover:bg-[#56603F] border border-transparent shadow-2xs',
    secondary:
      'bg-[#FFFCF6] text-[#353528] border border-[#E5DDD0] hover:bg-[#F9F6EF] hover:border-[#D4C8B6] shadow-2xs',
    accent:
      'bg-[#C96A4B] text-white hover:bg-[#B45A3D] border border-transparent shadow-2xs',
    sand:
      'bg-[#E8D2B5] text-[#353528] hover:bg-[#DEC29E] border border-[#D9C09E] shadow-2xs',
    outline:
      'bg-transparent text-[#68744E] border border-[#68744E]/40 hover:bg-[#E9EBDD] hover:border-[#68744E]',
    dangerOutline:
      'bg-transparent text-[#A84E32] border border-[#C96A4B]/40 hover:bg-[#FAEBE6]',
    ghost:
      'bg-transparent text-[#716F5C] hover:text-[#353528] hover:bg-[#E9EBDD]/60',
    disabled:
      'bg-[#E5DDD0]/60 text-[#928A79] border border-transparent cursor-not-allowed shadow-none',
  };

  const effectiveVariant = disabled ? 'disabled' : variant;

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#68744E]/25 cursor-pointer disabled:cursor-not-allowed ${sizeStyles[size] || sizeStyles.default} ${variantStyles[effectiveVariant] || variantStyles.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;
