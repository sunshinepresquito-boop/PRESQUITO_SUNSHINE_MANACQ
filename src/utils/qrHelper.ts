import QRCode from 'qrcode';
import { Asset } from '../types';

/**
 * Constructs a standardized, scanner-friendly QR code payload for a CHMSU property item.
 * Any phone camera or handheld inventory scanner reading this QR code immediately displays
 * the institutional tag number, item description, serial, location, and custodian.
 */
export function buildAssetQrPayload(asset: {
  assetNo: string;
  name: string;
  serialNo: string;
  campus: string;
  building: string;
  room: string;
  custodian: string;
  acquisitionDate?: string;
  cost?: number;
}): string {
  const lines = [
    'CHMSU PROPERTY TAG',
    `Asset No: ${asset.assetNo}`,
    `Item: ${asset.name}`,
    `Serial: ${asset.serialNo || 'N/A'}`,
    `Location: ${asset.campus} - ${asset.building}${asset.room ? ` (${asset.room})` : ''}`,
    `Custodian: ${asset.custodian}`,
  ];
  if (asset.acquisitionDate) {
    lines.push(`Acquired: ${asset.acquisitionDate}`);
  }
  return lines.join('\n');
}

/**
 * Ensures any asset (newly acquired or legacy seeded) resolves to a valid QR payload.
 */
export function getAssetQrPayload(asset: Asset): string {
  return asset.qrCodeValue || buildAssetQrPayload(asset);
}

/**
 * Generates and downloads a crisp PNG image of the asset's QR code sticker.
 */
export async function downloadAssetQrPng(asset: Asset): Promise<void> {
  const payload = getAssetQrPayload(asset);
  const dataUrl = await QRCode.toDataURL(payload, {
    width: 512,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#161c26',
      light: '#ffffff',
    },
  });

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `CHMSU-QR-${asset.assetNo}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface ParsedQrAssetData {
  raw: string;
  assetNo?: string;
  serialNo?: string;
  itemName?: string;
}

/**
 * Extracts Asset No / Serial No from a scanned CHMSU QR payload or plain tag string.
 */
export function parseAssetQrPayload(raw: string): ParsedQrAssetData {
  const trimmed = raw.trim();
  const assetNoMatch =
    trimmed.match(/Asset No:\s*([^\n\r]+)/i) ||
    trimmed.match(/(FA-\d{4}-\d+|CHMSU-[A-Z]+-\d{4}-\d+)/i);
  const serialMatch = trimmed.match(/Serial:\s*([^\n\r]+)/i);
  const itemMatch = trimmed.match(/Item:\s*([^\n\r]+)/i);

  return {
    raw: trimmed,
    assetNo: assetNoMatch ? assetNoMatch[1].trim() : undefined,
    serialNo: serialMatch && serialMatch[1].trim() !== 'N/A' ? serialMatch[1].trim() : undefined,
    itemName: itemMatch ? itemMatch[1].trim() : undefined,
  };
}

