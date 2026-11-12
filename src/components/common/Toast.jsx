/**
 * LAYER 1 — PRESENTATION TOAST NOTIFICATION
 * Purpose: Editorial luxury notification pill with Deep Wine / Warm Sand accents.
 */

import React from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export function Toast() {
  const { toast } = useAuth();

  if (!toast) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-toast">
      <div className="bg-[#38302C] text-[#F7F4EE] text-xs font-medium px-4.5 py-3 rounded-xl shadow-xl flex items-center gap-3 border border-[#514640] select-none">
        <span className="w-2 h-2 rounded-full bg-[#5D735C] flex-shrink-0 animate-pulse" />
        <span className="tracking-wide">{toast.message}</span>
      </div>
    </div>
  );
}

export default Toast;
