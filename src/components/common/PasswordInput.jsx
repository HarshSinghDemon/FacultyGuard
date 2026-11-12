/**
 * PasswordInput.jsx — Robust, Accessible Institutional Password Field
 * Fulfills all Priority 1 requirements:
 * 1. Accepts normal keyboard input.
 * 2. Accepts pasted passwords.
 * 3. Supports browser password managers (Chrome, Edge, 1Password, Bitwarden).
 * 4. Supports native autocomplete (current-password / new-password).
 * 5. Maintains controlled React state cleanly without interception.
 * 6. Displays masked characters by default.
 * 7. Functional show/hide password toggle button with tabIndex={-1}.
 * 8. Clear focus and error rings adhering to the Sage & Tomato palette.
 * 9. Remains editable unless explicitly disabled.
 * 10. Works in Microsoft Edge and Chrome without duplicate icons.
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
    placeholder = '••••••••••••',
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
          className="w-4 h-4 text-[#7D8678] dark:text-[#8E9888] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10"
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
          'bg-[#FFFFFF] dark:bg-[#30382F]',
          'text-[#242922] dark:text-[#F7F5EF]',
          'placeholder:text-[#7D8678]/60 dark:placeholder:text-[#8E9888]/60',
          showIcon ? 'pl-10' : 'pl-3.5',
          'pr-11', // generous padding so text never underlaps the eye button
          hasError
            ? 'border-[#E85D3F] ring-2 ring-[#E85D3F]/20 focus:border-[#E85D3F]'
            : 'border-[#DDE2D7] dark:border-[#424A40] focus:border-[#9CAF88] focus:ring-2 focus:ring-[#9CAF88]/20',
          disabled && 'opacity-60 cursor-not-allowed bg-[#E9EDE4]/40 dark:bg-[#272E26]/40',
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
          'text-[#7D8678] dark:text-[#8E9888] hover:text-[#242922] dark:hover:text-[#F7F5EF]',
          'hover:bg-[#E9EDE4] dark:hover:bg-[#384237] transition-colors cursor-pointer',
          'focus:outline-none focus:ring-1 focus:ring-[#9CAF88]',
          disabled && 'cursor-not-allowed opacity-50'
        )}
      >
        {showPassword ? (
          <EyeOff className="w-4 h-4 stroke-[1.8]" />
        ) : (
          <Eye className="w-4 h-4 stroke-[1.8]" />
        )}
      </button>
    </div>
  );
});

export default PasswordInput;
