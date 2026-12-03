import React, { useEffect, useRef, useState, useCallback } from 'react';
import jsQR from 'jsqr';
import { Asset } from '../types';
import { parseAssetQrPayload } from '../utils/qrHelper';
import { formatCurrency, calculateAssetFinancials } from '../utils/calculations';

interface QrScannerModalProps {
  isOpen: boolean;
  assets: Asset[];
  onClose: () => void;
  onInspectAsset: (assetId: string) => void;
  onReportProblem: (assetId: string) => void;
  onOpenQrTag: (assetId: string) => void;
  onVerifyPhysicalScan: (asset: Asset) => void;
}

export const QrScannerModal: React.FC<QrScannerModalProps> = ({
  isOpen,
  assets,
  onClose,
  onInspectAsset,
  onReportProblem,
  onOpenQrTag,
  onVerifyPhysicalScan,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scannedRaw, setScannedRaw] = useState<string | null>(null);
  const [matchedAsset, setMatchedAsset] = useState<Asset | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [verifiedAssetId, setVerifiedAssetId] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const resolveScannedText = useCallback(
    (rawText: string) => {
      const parsed = parseAssetQrPayload(rawText);
      const qRaw = rawText.trim().toLowerCase();
      const qAssetNo = parsed.assetNo?.toLowerCase();
      const qSerial = parsed.serialNo?.toLowerCase();

      const found =
        assets.find(
          a =>
            (qAssetNo && a.assetNo.toLowerCase() === qAssetNo) ||
            (qSerial && a.serialNo.toLowerCase() === qSerial) ||
            a.assetNo.toLowerCase() === qRaw ||
            a.serialNo.toLowerCase() === qRaw ||
            a.id.toLowerCase() === qRaw
        ) || null;

      setScannedRaw(rawText);
      setMatchedAsset(found);
      setVerifiedAssetId(null);
      stopCamera();
      setCameraState('idle');
    },
    [assets, stopCamera]
  );

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraError(null);
    setCameraState('starting');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraState('error');
      setCameraError('Camera access is not supported in this browser. You can upload a QR image or enter the Asset No. below.');
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        // Fallback to any available camera
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
      }
      setCameraState('active');

      const scanFrame = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !streamRef.current) return;

        if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert',
            });
            if (code && code.data) {
              resolveScannedText(code.data);
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };

      rafRef.current = requestAnimationFrame(scanFrame);
    } catch (err: any) {
      setCameraState('error');
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError('Camera permission was denied. Allow camera access in your browser, or upload a QR image below.');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError('No camera detected on this device. You can upload a downloaded QR PNG image or type the Asset No. below.');
      } else {
        setCameraError('Could not start camera stream. Use the Upload QR Image option or manual Asset No. lookup below.');
      }
    }
  }, [facingMode, resolveScannedText, stopCamera]);

  useEffect(() => {
    if (isOpen && !scannedRaw) {
      startCamera();
    } else if (!isOpen) {
      stopCamera();
      setScannedRaw(null);
      setMatchedAsset(null);
      setManualInput('');
      setCameraError(null);
      setVerifiedAssetId(null);
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, facingMode]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height);
        if (code && code.data) {
          resolveScannedText(code.data);
        } else {
          setCameraError('No readable QR code found in the selected image. Try a clearer CHMSU QR PNG image.');
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleManualLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    resolveScannedText(manualInput.trim());
  };

  const handleResetScan = () => {
    setScannedRaw(null);
    setMatchedAsset(null);
    setManualInput('');
    setVerifiedAssetId(null);
    startCamera();
  };

  if (!isOpen) return null;

  const financials = matchedAsset ? calculateAssetFinancials(matchedAsset) : null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white border border-[#e2e8f0] rounded-lg max-w-lg w-full shadow-2xl overflow-hidden text-[#161c26]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#007528] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">qr_code_scanner</span>
            <div>
              <h3 className="text-sm font-bold leading-tight">CHMSU Live Camera QR Scanner</h3>
              <p className="text-[11px] text-white/85">Point camera at any CHMSU Property QR Sticker</p>
            </div>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1 text-white/80 hover:text-white hover:bg-white/10 rounded transition-colors cursor-pointer"
            title="Close Scanner"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {!scannedRaw ? (
            <>
              {/* Live Camera Viewport */}
              <div className="relative rounded-md overflow-hidden bg-[#161c26] aspect-[4/3] flex items-center justify-center border border-[#e2e8f0]">
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  className={`w-full h-full object-cover ${cameraState === 'active' ? 'opacity-100' : 'opacity-0'}`}
                />
                <canvas ref={canvasRef} className="hidden" />

                {/* Viewfinder Overlay when active */}
                {cameraState === 'active' && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-52 h-52 border-2 border-white/90 rounded-lg relative shadow-[0_0_0_9999px_rgba(22,28,38,0.45)]">
                      <span className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-4 border-l-4 border-[#007528] rounded-tl" />
                      <span className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-4 border-r-4 border-[#007528] rounded-tr" />
                      <span className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-4 border-l-4 border-[#007528] rounded-bl" />
                      <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-4 border-r-4 border-[#007528] rounded-br" />
                    </div>
                  </div>
                )}

                {cameraState === 'starting' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-xs gap-2">
                    <div className="w-7 h-7 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Starting camera...</span>
                  </div>
                )}

                {cameraState === 'error' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 text-white space-y-2">
                    <span className="material-symbols-outlined text-4xl text-white/70">videocam_off</span>
                    <p className="text-xs text-white/90 leading-relaxed max-w-xs">{cameraError}</p>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="mt-1 px-3 py-1.5 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-semibold rounded cursor-pointer"
                    >
                      Retry Camera
                    </button>
                  </div>
                )}
              </div>

              {/* Camera Controls + Upload QR Image Fallback */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFacingMode(prev => (prev === 'environment' ? 'user' : 'environment'))}
                    className="px-2.5 py-1.5 bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] text-[#161c26] font-semibold rounded flex items-center gap-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">flip_camera_ios</span>
                    Switch Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1.5 bg-[#eaf5ee] hover:bg-[#d8eedf] text-[#007528] border border-[#007528]/25 font-semibold rounded flex items-center gap-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">upload_file</span>
                    Scan QR Image
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>
                <span className="text-[11px] text-[#5b6472]">Supports CHMSU QR stickers & PNGs</span>
              </div>

              {cameraError && cameraState === 'active' && (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
                  {cameraError}
                </div>
              )}

              {/* Manual Tag Lookup */}
              <form onSubmit={handleManualLookup} className="pt-3 border-t border-[#e2e8f0] space-y-1.5">
                <label className="text-[11px] font-semibold text-[#5b6472] block">
                  Or type / paste Asset Tag or Serial Number manually:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={manualInput}
                    onChange={e => setManualInput(e.target.value)}
                    placeholder="e.g. FA-2026-00001 or SN-IT-2026-9912"
                    className="flex-1 h-9 px-3 border border-[#e2e8f0] rounded text-xs font-mono focus:outline-none focus:border-[#007528]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 h-9 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-bold rounded cursor-pointer"
                  >
                    Look Up
                  </button>
                </div>
              </form>
            </>
          ) : (
            /* Scan Result View */
            <div className="space-y-4">
              {matchedAsset ? (
                <>
                  <div className="p-3.5 bg-[#eaf5ee] border border-[#007528]/30 rounded-md flex items-start gap-3">
                    <span className="material-symbols-outlined text-[#007528] text-2xl shrink-0">verified</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-extrabold text-[#007528]">
                          {matchedAsset.assetNo}
                        </span>
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-white text-[#007528] rounded border border-[#007528]/25">
                          {matchedAsset.status}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-[#161c26] mt-0.5">{matchedAsset.name}</h4>
                      <p className="text-xs text-[#5b6472] mt-0.5">
                        {matchedAsset.category} • S/N: <span className="font-mono">{matchedAsset.serialNo || 'N/A'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs bg-[#f8fafc] border border-[#e2e8f0] rounded-md p-3.5">
                    <div>
                      <span className="text-[11px] text-[#5b6472] block">Location</span>
                      <span className="font-semibold text-[#161c26]">
                        {matchedAsset.campus} — {matchedAsset.building}
                      </span>
                      <span className="text-[11px] text-[#007528] font-semibold block">
                        Room: {matchedAsset.room || 'Unassigned'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#5b6472] block">Accountable Custodian</span>
                      <span className="font-semibold text-[#161c26]">{matchedAsset.custodian}</span>
                      <span className="text-[11px] text-[#5b6472] block">{matchedAsset.department}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#5b6472] block">Acquisition Cost</span>
                      <span className="font-mono font-semibold text-[#161c26]">{formatCurrency(matchedAsset.cost)}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#5b6472] block">Current Book Value</span>
                      <span className="font-mono font-semibold text-[#007528]">
                        {formatCurrency(financials?.bookValue || 0)}
                      </span>
                    </div>
                  </div>

                  {/* Quick Field Actions */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <button
                      onClick={() => {
                        onInspectAsset(matchedAsset.id);
                        onClose();
                      }}
                      className="px-3 py-2 bg-[#007528] hover:bg-[#005c20] text-white font-bold rounded flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">inventory_2</span>
                      Open Asset Record
                    </button>
                    <button
                      onClick={() => {
                        onVerifyPhysicalScan(matchedAsset);
                        setVerifiedAssetId(matchedAsset.id);
                      }}
                      disabled={verifiedAssetId === matchedAsset.id}
                      className="px-3 py-2 bg-[#eaf5ee] hover:bg-[#d8eedf] disabled:opacity-60 text-[#007528] border border-[#007528]/30 font-bold rounded flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">fact_check</span>
                      {verifiedAssetId === matchedAsset.id ? 'Audit Logged' : 'Log Physical Check'}
                    </button>
                    <button
                      onClick={() => {
                        onReportProblem(matchedAsset.id);
                        onClose();
                      }}
                      className="px-3 py-2 bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] text-[#161c26] font-semibold rounded flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">build</span>
                      Report Problem
                    </button>
                    <button
                      onClick={() => {
                        onOpenQrTag(matchedAsset.id);
                        onClose();
                      }}
                      className="px-3 py-2 bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] text-[#161c26] font-semibold rounded flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">qr_code_2</span>
                      View QR Sticker
                    </button>
                  </div>
                </>
              ) : (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-md space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-amber-900">
                    <span className="material-symbols-outlined text-lg">search_off</span>
                    QR Code Read — No Matching Asset Found in Ledger
                  </div>
                  <pre className="p-2.5 bg-white border border-amber-200 rounded font-mono text-[11px] text-[#161c26] whitespace-pre-wrap break-all">
                    {scannedRaw}
                  </pre>
                </div>
              )}

              <div className="pt-3 border-t border-[#e2e8f0] flex justify-between items-center">
                <button
                  onClick={handleResetScan}
                  className="px-3.5 py-1.5 bg-[#007528] hover:bg-[#005c20] text-white text-xs font-bold rounded flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">qr_code_scanner</span>
                  Scan Another Asset
                </button>
                <button
                  onClick={onClose}
                  className="px-3 py-1.5 border border-[#e2e8f0] hover:bg-[#f8fafc] text-xs font-semibold rounded cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
