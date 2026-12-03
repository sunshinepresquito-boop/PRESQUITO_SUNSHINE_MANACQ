import React from 'react';
import { useApp } from '../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-14 left-6 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
      {toasts.map(toast => {
        const isSuccess = toast.type === 'success';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto p-3 rounded bg-white border border-[#e2e8f0] shadow-md flex items-start gap-2.5 text-xs text-[#161c26] transition-all"
          >
            <span
              className={`material-symbols-outlined text-[18px] shrink-0 ${
                isSuccess ? 'text-[#007528]' : 'text-[#161c26]'
              }`}
            >
              {isSuccess ? 'check_circle' : 'info'}
            </span>
            <div className="flex-1 leading-snug">{toast.message}</div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-[#5b6472] hover:text-[#161c26] text-[16px] leading-none shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        );
      })}
    </div>
  );
};
