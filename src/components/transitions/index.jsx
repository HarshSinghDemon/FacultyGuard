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
  placeholder = 'Search...',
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
    }, 250);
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
          'w-full bg-[#FFFFFF] dark:bg-[#232A30] text-[#111318] dark:text-[#F0ECE5] border border-[#DDD8CE] dark:border-[#30383A] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[#263B37] dark:focus:ring-[#C7A86B] pr-8 transition-colors',
          inputClassName
        )}
        {...props}
      />
      {hasValue && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-2 p-1 text-[#838780] hover:text-[#111318] dark:hover:text-[#F0ECE5] transition-colors"
          title="Clear search"
          aria-label="Clear input"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

/* 3. Shimmer text */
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
        't-toggle relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#263B37] focus:ring-offset-2',
        checked ? 'bg-[#263B37] dark:bg-[#7AA88E]' : 'bg-[#DDD8CE] dark:bg-[#30383A]',
        isInit && 'is-init',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
      data-on={checked ? 'true' : 'false'}
    >
      <span
        className={cn(
          't-toggle-thumb pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-md transform transition-transform'
        )}
      />
    </button>
  );
}

/* 6. Streaming text */
export function StreamingText({ text, speed = 40, className = '' }) {
  const words = (text || '').trim().split(/\s+/);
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
  }, [text, speed]);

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
          className="t-stack-banner pointer-events-auto rounded-lg border border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4] dark:bg-[#1B2026] p-4 shadow-lg text-sm text-[#111318] dark:text-[#F0ECE5]"
          data-depth={idx}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              {b.title && <h5 className="font-semibold text-xs uppercase tracking-wider text-[#263B37] dark:text-[#7AA88E] mb-1">{b.title}</h5>}
              <p className="text-xs text-[#555D59] dark:text-[#BBB9B0]">{b.message || b.text}</p>
            </div>
            {onDismiss && (
              <button
                type="button"
                onClick={() => onDismiss(b.id || idx)}
                className="text-[#838780] hover:text-[#111318] dark:hover:text-[#F0ECE5] text-xs font-mono"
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
  const [curr, setCurr] = useState(value);
  const [prev, setPrev] = useState(null);
  const [animating, setAnimating] = useState(false);
  const prevRef = useRef(value);

  useEffect(() => {
    if (prevRef.current !== value) {
      setPrev(prevRef.current);
      setCurr(value);
      setAnimating(true);
      const timer = setTimeout(() => {
        setAnimating(false);
        setPrev(null);
      }, 455);
      prevRef.current = value;
      return () => clearTimeout(timer);
    }
  }, [value]);

  const dir = prev !== null && value > prev ? 1 : -1;

  return (
    <span
      className={cn('t-subtle-number font-mono tabular-nums', animating && 'is-animating', className)}
      style={{ '--subtle-dir': dir }}
    >
      <span className="t-subtle-slot">
        <span className="t-subtle-new">{curr}</span>
        {animating && prev !== null && <span className="t-subtle-old">{prev}</span>}
      </span>
    </span>
  );
}

/* 9. Learn more hover */
export function LearnMoreHover({ children, href, onClick, className = '' }) {
  const Comp = href ? 'a' : 'button';
  return (
    <Comp
      href={href}
      onClick={onClick}
      className={cn(
        't-learn inline-flex items-center text-xs font-medium text-[#263B37] dark:text-[#7AA88E] hover:underline underline-offset-4 group',
        className
      )}
    >
      <span>{children}</span>
      <span className="t-learn-chevron inline-flex items-center ml-1">
        <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Comp>
  );
}

/* 10. Dropdown menu morph */
export function DropdownMenuMorph({
  isOpen,
  onClose,
  origin = 'top-right',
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
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  return (
    <div
      ref={ref}
      data-origin={origin}
      className={cn(
        't-dropdown absolute z-50 min-w-[200px] rounded-lg border border-[#DDD8CE] dark:border-[#30383A] bg-[#FAF8F4] dark:bg-[#1B2026] p-1.5 shadow-lg',
        isOpen ? 'is-open' : 'is-closing',
        className
      )}
    >
      {children}
    </div>
  );
}
