import React from 'react';

interface ChmsuSealProps {
  className?: string;
  size?: number;
}

export const ChmsuSeal: React.FC<ChmsuSealProps> = ({ className = '', size = 56 }) => {
  return (
    <img
      src="/assets/aistudio/image_45dcb8b8.png"
      alt="Carlos Hilado Memorial State University Official Seal"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-full object-contain aspect-square select-none ${className}`}
      loading="eager"
    />
  );
};

