/**
 * PasswordInput.jsx — Accessible Institutional Password Field (Theme C)
 * Supports normal keyboard input, paste, password managers, native autocomplete, and show/hide toggle.
 */

import React, { useState, forwardRef } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { cn } from '@/src/lib/utils';

export const PasswordInput = forwardRef(function PasswordInput(
  {
    id,
    name = 'password',
    value = '',
    onChange,
    onBlur,
    onFocus,
    placeholder = 'Enter your password',
    required = false,
    disabled = false,
    autoComplete = 'current-password',
    hasError = false,
    className = '',
    inputClassName = '',
    showIcon = true,
    ...props
  },
  ref
) {
  const [showPassword, setShowPassword] = useState(false);

  const toggleVisibility = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setShowPassword((prev) => !prev);
  };

  return (
    <div className={cn('relative w-full flex items-center', className)}>
      {showIcon && (
        <Lock
          aria-hidden="true"
          className="w-4 h-4 text-[#928A79] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10"
        />
      )}

      <input
        ref={ref}
        id={id}
        name={name}
        type={showPassword ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        onFocus={onFocus}
        required={required}
        disabled={disabled}
        autoComplete={autoComplete}
        placeholder={placeholder}
        spellCheck="false"
        autoCapitalize="none"
        autoCorrect="off"
        className={cn(
          'w-full py-2.5 rounded-xl border text-sm transition-all outline-none',
          'bg-[#FFFFFF] text-[#353528] placeholder:text-[#928A79]',
          showIcon ? 'pl-10' : 'pl-3.5',
          'pr-11',
          hasError
            ? 'border-[#C96A4B] ring-2 ring-[#C96A4B]/20 focus:border-[#C96A4B]'
            : 'border-[#E5DDD0] focus:border-[#68744E] focus:ring-2 focus:ring-[#68744E]/15',
          disabled && 'opacity-60 cursor-not-allowed bg-[#F9F6EF]',
          inputClassName
        )}
        style={{ pointerEvents: disabled ? 'none' : 'auto' }}
        {...props}
      />

      <button
        type="button"
        tabIndex={-1}
        onClick={toggleVisibility}
        disabled={disabled}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        title={showPassword ? 'Hide password' : 'Show password'}
        className={cn(
          'absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg',
          'text-[#716F5C] hover:text-[#353528] hover:bg-[#E9EBDD] transition-colors cursor-pointer',
          'focus:outline-none focus:ring-1 focus:ring-[#68744E]',
          disabled && 'cursor-not-allowed opacity-50'
        )}
      >
        {showPassword ? (
          <EyeOff className="w-4 h-4 stroke-[1.75]" />
        ) : (
          <Eye className="w-4 h-4 stroke-[1.75]" />
        )}
      </button>
    </div>
  );
});

export default PasswordInput;
