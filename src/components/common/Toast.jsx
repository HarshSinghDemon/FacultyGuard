import React from 'react';
import { useAuth } from '../../context/AuthContext.jsx';

export function Toast() {
  const { toast } = useAuth();

  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div className="fixed bottom-6 right-6 z-50 t-stack-banner">
      <div
        className={`text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 border select-none ${
          isError
            ? 'bg-[#FAEBE6] text-[#A84E32] border-[#C96A4B]/30'
            : 'bg-[#353528] text-[#FFFCF6] border-[#4A4938]'
        }`}
      >
        <span
          className={`w-2 h-2 rounded-full flex-shrink-0 ${
            isError ? 'bg-[#C96A4B]' : 'bg-[#9BAE78]'
          }`}
        />
        <span>{toast.message}</span>
      </div>
    </div>
  );
}

export default Toast;
