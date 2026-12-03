import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface AssetQrCodeProps {
  value: string;
  size?: number;
  className?: string;
  alt?: string;
}

export const AssetQrCode: React.FC<AssetQrCodeProps> = ({
  value,
  size = 144,
  className = '',
  alt = 'CHMSU Asset QR Code',
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value || 'CHMSU-ASSET', {
      width: Math.max(size * 2, 240),
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#161c26',
        light: '#ffffff',
      },
    })
      .then(url => {
        if (active) setDataUrl(url);
      })
      .catch(err => {
        console.warn('QR generation warning:', err);
      });

    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`bg-white border border-[#e2e8f0] rounded flex items-center justify-center text-[#5b6472] ${className}`}
      >
        <span className="material-symbols-outlined text-2xl animate-pulse">qr_code_2</span>
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={alt}
      className={`block bg-white rounded border border-[#e2e8f0] p-1 ${className}`}
    />
  );
};
