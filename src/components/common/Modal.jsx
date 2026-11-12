/**
 * LAYER 1 — PRESENTATION MODAL DIALOG
 * Quiet Luxury Design: Card White (#FFFCF7) / Dark Card (#241E1B), Soft borders, Deep Wine accents.
 */

import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export function Modal({ isOpen, onClose, title, children, maxWidth = "max-w-md" }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111318]/50 backdrop-blur-xs transition-opacity duration-200">
      <div
        className={`w-full ${maxWidth} bg-[#FFFCF7] dark:bg-[#1B2026] rounded-2xl border border-[#DED8CF] dark:border-[#30383A] shadow-2xl p-6 sm:p-7 relative animate-in fade-in zoom-in-95 duration-150`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#DED8CF] dark:border-[#30383A]">
          <h3 className="font-heading font-bold text-xl font-bold text-[#111318] dark:text-[#F5EDE3] tracking-tight">{title}</h3>
          <button
            onClick={onClose}
            className="text-[#555D59] hover:text-[#111318] dark:hover:text-[#F5EDE3] p-1.5 rounded-lg hover:bg-[#C7A86B]/30 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div>
          {children}
        </div>
      </div>
    </div>
  );
}

export default Modal;
