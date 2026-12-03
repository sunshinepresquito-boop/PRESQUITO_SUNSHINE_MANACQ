import { auth } from '../firebase';
import { Asset } from '../types';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('User must be signed in to call institutional API endpoints.');
  }
  const token = await user.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export interface ServerDepreciationSummary {
  calculatedAt: string;
  standard: string;
  residualPercent: number;
  approachingDays: number;
  totalAssets: number;
  totalAcquisitionCost: number;
  totalBookValue: number;
  totalAccumulatedDepreciation: number;
  nearingEndOfLifeCount: number;
  underRepairCount: number;
  byCategory: Record<string, { count: number; cost: number; bookValue: number }>;
}

export async function downloadServerCsvExport(params: {
  filename: string;
  headers: string[];
  rows: (string | number | boolean | null | undefined)[][];
}): Promise<boolean> {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch('/api/reports/export-csv', {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      return false;
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${params.filename}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

export async function fetchServerDepreciationSummary(
  assets: Asset[],
  residualPercent: number,
  approachingDays: number
): Promise<ServerDepreciationSummary | null> {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch('/api/reports/depreciation-summary', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        residualPercent,
        approachingDays,
        assets: assets.map(a => ({
          id: a.id,
          assetNo: a.assetNo,
          name: a.name,
          category: a.category,
          cost: a.cost,
          inServiceDate: a.inServiceDate,
          usefulLifeYears: a.usefulLifeYears,
          status: a.status,
        })),
      }),
    });

    if (!response.ok) return null;
    const data = (await response.json()) as { summary?: ServerDepreciationSummary };
    return data.summary || null;
  } catch {
    return null;
  }
}

export async function verifyServerSession(): Promise<{
  authenticated: boolean;
  email?: string;
  isAdmin?: boolean;
} | null> {
  try {
    const headers = await getAuthHeaders();
    const response = await fetch('/api/session', { method: 'GET', headers });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      authenticated: boolean;
      user?: { email?: string; isAdmin?: boolean };
    };
    return {
      authenticated: Boolean(data.authenticated),
      email: data.user?.email,
      isAdmin: data.user?.isAdmin,
    };
  } catch {
    return null;
  }
}
