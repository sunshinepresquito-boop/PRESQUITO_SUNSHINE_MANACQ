import React from 'react';
import { useApp } from '../context/AppContext';

export const Footer: React.FC = () => {
  const { setActiveScreen } = useApp();

  return (
    <footer className="bg-white border-t border-[#E5E7EB] px-4 lg:px-8 py-3.5 text-[12px] text-[#6B7280] flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
      <p className="text-center sm:text-left">
        Carlos Hilado Memorial State University · Talisay Campus Property &amp; Supply Office
      </p>
      <div className="flex items-center gap-4">
        <button
          onClick={() => setActiveScreen('help')}
          className="hover:text-[#111827] transition-colors cursor-pointer"
        >
          Help Guide
        </button>
        <button
          onClick={() => setActiveScreen('reports')}
          className="hover:text-[#111827] transition-colors cursor-pointer"
        >
          Reports
        </button>
      </div>
    </footer>
  );
};
