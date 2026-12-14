import React, { useState, useRef, useEffect } from 'react';
import { X, ChevronRight } from 'lucide-react';
import { cn } from '@/src/lib/utils';

/* 1. Icon swap */
export function IconSwap({ state = 'a', iconA, iconB, className = '' }) {
  return (
    <div className={cn('t-icon-swap', className)} data-state={state}>
      <span className="t-icon inline-flex items-center justify-center" data-icon="a">
        {iconA}
      </span>
      <span className="t-icon inline-flex items-center justify-center" data-icon="b">
        {iconB}
      </span>
    </div>
  );
}

/* 2. Input clear with dissolve */
export function InputClearWithDissolve({
  value,
  onChange,
  onClear,
  placeholder = 'Search',
  className = '',
  inputClassName = '',
  ...props
}) {
  const [clearing, setClearing] = useState(false);
  const inputRef = useRef(null);

  const handleClear = () => {
    if (!value) return;
    setClearing(true);
    setTimeout(() => {
      if (onClear) onClear();
      else if (onChange) onChange({ target: { value: '' } });
      setClearing(false);
      inputRef.current?.focus();
    }, 220);
  };

  const hasValue = Boolean(value && value.length > 0);

  return (
    <div
      className={cn(
        't-clear relative flex items-center w-full transition-all duration-200',
        hasValue && 'has-value',
        clearing && 'is-clearing',
        className
      )}
    >
      <input
        ref={inputRef}
        type="text"
        value={value || ''}
        onChange={onChange}
        placeholder={placeholder}
        className={cn(
          'w-full bg-[#FFFFFF] text-[#353528] border border-[#E5DDD0] rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-[#68744E] focus:ring-2 focus:ring-[#68744E]/15 pr-9 placeholder:text-[#928A79] transition-colors',
          inputClassName
        )}
        {...props}
      />
      {hasValue && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-2.5 p-1 rounded-md text-[#928A79] hover:text-[#353528] hover:bg-[#F9F6EF] transition-colors cursor-pointer"
          title="Clear"
          aria-label="Clear input"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

/* 3. Shimmer text (genuine loading state) */
export function ShimmerText({ text, className = '' }) {
  return (
    <span className={cn('t-shimmer font-medium', className)} data-text={text}>
      {text}
    </span>
  );
}

/* 4. Tooltip */
export function Tooltip({ label, children, className = '' }) {
  return (
    <span className={cn('t-tt-group relative inline-flex items-center', className)}>
      {children}
      <span className="t-tt" role="tooltip">
        {label}
      </span>
    </span>
  );
}

/* 5. Toggle switch */
export function ToggleSwitch({ checked, onChange, disabled = false, className = '' }) {
  const [isInit, setIsInit] = useState(false);

  useEffect(() => {
    setIsInit(true);
  }, []);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange && onChange(!checked)}
      className={cn(
        't-toggle relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#68744E] focus:ring-offset-2',
        checked ? 'bg-[#68744E]' : 'bg-[#E5DDD0]',
        isInit && 'is-init',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
      data-on={checked ? 'true' : 'false'}
    >
      <span className="t-toggle-thumb pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-xs transform transition-transform" />
    </button>
  );
}

/* 6. Streaming text */
export function StreamingText({ text, speed = 40, className = '' }) {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  const [visibleCount, setVisibleCount] = useState(words.length);

  useEffect(() => {
    setVisibleCount(0);
    let index = 0;
    const interval = setInterval(() => {
      index++;
      setVisibleCount(index);
      if (index >= words.length) clearInterval(interval);
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed, words.length]);

  return (
    <div className={cn('t-stream leading-relaxed', className)}>
      {words.map((word, i) => (
        <span
          key={i}
          className={cn('t-stream-w inline-block mr-1', i < visibleCount && 'is-in')}
        >
          {word}
        </span>
      ))}
    </div>
  );
}

/* 7. Banner stacking */
export function BannerStack({ banners = [], onDismiss, className = '' }) {
  if (!banners || banners.length === 0) return null;

  return (
    <div className={cn('t-stack fixed bottom-6 right-6 z-50 gap-2 max-w-md w-full pointer-events-none', className)}>
      {banners.slice(0, 3).map((b, idx) => (
        <div
          key={b.id || idx}
          className="t-stack-banner pointer-events-auto rounded-xl border border-[#E5DDD0] bg-[#FFFCF6] p-4 shadow-lg text-sm text-[#353528]"
          data-depth={idx}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              {b.title && (
                <h5 className="font-semibold text-xs text-[#68744E] mb-0.5">{b.title}</h5>
              )}
              <p className="text-xs text-[#716F5C]">{b.message || b.text}</p>
            </div>
            {onDismiss && (
              <button
                type="button"
                onClick={() => onDismiss(b.id || idx)}
                className="text-[#928A79] hover:text-[#353528] text-xs font-mono cursor-pointer"
                aria-label="Dismiss notification"
              >
                ×
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/* 8. Number subtle change */
export function NumberSubtleChange({ value, className = '' }) {
  return (
    <span
      key={value}
      className={cn('t-subtle-value tabular-nums', className)}
    >
      {value}
    </span>
  );
}

/* 9. Learn more hover */
export function LearnMoreHover({ children, href = undefined, onClick = undefined, className = '' }) {
  const Comp = href ? 'a' : 'button';
  return (
    <Comp
      href={href}
      onClick={onClick}
      className={cn(
        't-learn-more inline-flex items-center text-xs font-medium text-[#68744E] hover:text-[#56603F] hover:underline underline-offset-4 cursor-pointer',
        className
      )}
    >
      <span>{children}</span>
      <ChevronRight className="t-learn-arrow w-3.5 h-3.5" />
    </Comp>
  );
}

/* 10. Dropdown menu morph */
export function DropdownMenuMorph({
  isOpen,
  onClose,
  origin = 'top right',
  children,
  className = '',
}) {
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (isOpen && ref.current && !ref.current.contains(e.target)) {
        onClose?.();
      }
    };
    const handleEscape = (e) => {
      if (isOpen && e.key === 'Escape') {
        onClose?.();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  return (
    <div
      ref={ref}
      data-state={isOpen ? 'open' : 'closed'}
      style={{ '--dropdown-origin': origin }}
      className={cn(
        't-dropdown-panel absolute z-50 min-w-[220px] rounded-xl border border-[#E5DDD0] bg-[#FFFCF6] p-1.5 shadow-lg',
        className
      )}
    >
      {children}
    </div>
  );
}
