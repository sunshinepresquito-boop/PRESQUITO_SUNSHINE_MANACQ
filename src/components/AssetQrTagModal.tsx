import React, { useState } from 'react';
import { Asset } from '../types';
import { ChmsuSeal } from './ChmsuSeal';
import { AssetQrCode } from './AssetQrCode';
import { getAssetQrPayload, downloadAssetQrPng } from '../utils/qrHelper';
import { formatCurrency } from '../utils/calculations';

interface AssetQrTagModalProps {
  isOpen: boolean;
  asset: Asset | null;
  ppeThreshold?: number;
  onClose: () => void;
  onPrinted?: (assetId: string) => void;
  onViewInRegister?: (assetId: string) => void;
}

export const AssetQrTagModal: React.FC<AssetQrTagModalProps> = ({
  isOpen,
  asset,
  ppeThreshold = 50000,
  onClose,
  onPrinted,
  onViewInRegister,
}) => {
  const [showPayload, setShowPayload] = useState(false);

  if (!isOpen || !asset) return null;

  const qrPayload = getAssetQrPayload(asset);
  const isCapital = asset.cost >= ppeThreshold;

  const handlePrint = () => {
    if (onPrinted) {
      onPrinted(asset.id);
    }
    window.print();
  };

  const handleDownload = async () => {
    await downloadAssetQrPng(asset);
  };

  return (
    <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white border border-[#e2e8f0] rounded-lg max-w-md w-full shadow-2xl overflow-hidden text-[#161c26]">
        {/* Top bar */}
        <div className="px-5 py-3 bg-[#f8fafc] border-b border-[#e2e8f0] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#007528] text-[18px]">qr_code_2</span>
            <span className="text-xs font-bold text-[#161c26]">Automated Asset QR Tag</span>
            <span className="px-2 py-0.5 text-[10px] font-bold bg-[#eaf5ee] text-[#007528] rounded border border-[#007528]/20">
              {asset.qrTagPrinted ? 'Printed' : 'Auto-Generated'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-[#5b6472] hover:text-[#161c26] hover:bg-[#e2e8f0] rounded transition-colors cursor-pointer"
            title="Close QR Tag"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Printable Property Tag Sticker */}
        <div className="p-6 space-y-4">
          <div className="border-2 border-dashed border-[#161c26] rounded-md p-4 bg-[#f8fafc] space-y-3">
            {/* University Header */}
            <div className="flex items-center justify-center gap-2.5 border-b border-[#e2e8f0] pb-2.5">
              <ChmsuSeal size={36} />
              <div className="text-left">
                <div className="text-[10px] font-extrabold tracking-wider text-[#007528] uppercase leading-tight">
                  Carlos Hilado Memorial<br />State University
                </div>
                <div className="text-[9px] font-bold text-[#5b6472] uppercase tracking-widest mt-0.5">
                  Government Property Tag • {isCapital ? 'PPE (PAR)' : 'Semi-Exp (ICS)'}
                </div>
              </div>
            </div>

            {/* Real Scannable QR Code + Key Details */}
            <div className="flex items-center gap-4 bg-white p-3 rounded border border-[#e2e8f0]">
              <AssetQrCode
                value={qrPayload}
                size={120}
                className="shrink-0"
                alt={`QR Code for ${asset.assetNo}`}
              />
              <div className="text-left space-y-1 min-w-0 flex-1">
                <div className="font-mono text-sm font-black text-[#007528] truncate">
                  {asset.assetNo}
                </div>
                <div className="text-xs font-bold text-[#161c26] leading-snug line-clamp-2">
                  {asset.name}
                </div>
                <div className="text-[10px] text-[#5b6472] font-mono truncate">
                  S/N: {asset.serialNo || 'N/A'}
                </div>
                <div className="text-[10px] text-[#5b6472] truncate">
                  {asset.campus} • {asset.room || 'Unassigned'}
                </div>
                <div className="text-[10px] font-semibold text-[#161c26] truncate pt-0.5 border-t border-[#f1f5f9]">
                  {asset.custodian}
                </div>
              </div>
            </div>

            {/* Footer bar */}
            <div className="flex items-center justify-between text-[10px] text-[#5b6472] pt-1">
              <span>Acquired: {asset.acquisitionDate}</span>
              <span className="font-mono font-semibold text-[#161c26]">{formatCurrency(asset.cost)}</span>
            </div>
          </div>

          {/* Toggle to inspect scannable payload */}
          <div className="text-left">
            <button
              type="button"
              onClick={() => setShowPayload(!showPayload)}
              className="text-[11px] font-semibold text-[#007528] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[14px]">
                {showPayload ? 'expand_less' : 'qr_code_scanner'}
              </span>
              {showPayload ? 'Hide encoded QR payload' : 'Inspect encoded QR data (scannable text)'}
            </button>

            {showPayload && (
              <pre className="mt-2 p-2.5 bg-[#f8fafc] border border-[#e2e8f0] rounded text-[10px] font-mono text-[#161c26] whitespace-pre-wrap leading-relaxed">
                {qrPayload}
              </pre>
            )}

            {asset.qrGeneratedAt && (
              <p className="text-[10px] text-[#5b6472] mt-1.5">
                Auto-generated upon acquisition: <span className="font-mono">{asset.qrGeneratedAt}</span>
              </p>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 bg-[#f8fafc] border-t border-[#e2e8f0] flex flex-wrap items-center justify-between gap-2">
          {onViewInRegister ? (
            <button
              onClick={() => {
                onViewInRegister(asset.id);
                onClose();
              }}
              className="text-xs font-semibold text-[#007528] hover:underline cursor-pointer"
            >
              View in Register &rarr;
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="px-3 py-1.5 bg-white border border-[#e2e8f0] hover:bg-[#f1f5f9] text-[#161c26] text-xs font-semibold rounded flex items-center gap-1 cursor-pointer"
              title="Download QR image as PNG"
            >
              <span className="material-symbols-outlined text-[15px]">download</span>
              PNG
            </button>
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-bold rounded flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <span className="material-symbols-outlined text-[15px]">print</span>
              Print QR Sticker
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
