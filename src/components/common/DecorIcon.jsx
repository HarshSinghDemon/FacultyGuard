import React from 'react';
import { cn } from '@/src/lib/utils';

export function DecorIcon({ position = 'top-left', className = '', ...props }) {
  const posClasses = {
    'top-left': 'top-0 left-0 -translate-x-[calc(50%+0.5px)] -translate-y-[calc(50%+0.5px)]',
    'top-right': 'top-0 right-0 translate-x-[calc(50%+0.5px)] -translate-y-[calc(50%+0.5px)]',
    'bottom-right': 'right-0 bottom-0 translate-x-[calc(50%+0.5px)] translate-y-[calc(50%+0.5px)]',
    'bottom-left': 'bottom-0 left-0 -translate-x-[calc(50%+0.5px)] translate-y-[calc(50%+0.5px)]',
  }[position] || 'top-0 left-0';

  return (
    <svg
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute z-10 size-4 shrink-0 stroke-[1.5] stroke-[#838780] dark:stroke-[#767E80]',
        posClasses,
        className
      )}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  );
}
