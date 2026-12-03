import { Asset, RetiredAsset, RepairTicket, SystemSettings, CampusName } from '../types';

export const PROTOTYPE_TODAY = new Date();
export const PROTOTYPE_TODAY_STR = PROTOTYPE_TODAY.toISOString().slice(0, 10);

export const DEFAULT_SETTINGS: SystemSettings = {
  ppeThreshold: 50000,
  approachingDays: 180,
  recentDays: 90,
  licenseAlertDays: 60,
  residualPercent: 5,
};

/**
 * Calculates remaining life days and depreciation book value for an asset.
 */
export function calculateAssetFinancials(
  asset: Asset,
  settings: SystemSettings = DEFAULT_SETTINGS,
  asOfDate: Date = PROTOTYPE_TODAY
) {
  const inService = new Date(asset.inServiceDate + 'T00:00:00Z');
  const msDiff = asOfDate.getTime() - inService.getTime();
  const yearsInService = Math.max(0, msDiff / (1000 * 60 * 60 * 24 * 365.25));

  const residualValue = asset.cost * (settings.residualPercent / 100);
  const depreciableAmount = Math.max(0, asset.cost - residualValue);
  const yearlyDepreciation = asset.usefulLifeYears > 0 ? depreciableAmount / asset.usefulLifeYears : 0;

  const accumulatedDepreciation = Math.min(depreciableAmount, yearlyDepreciation * yearsInService);
  const bookValue = Math.max(residualValue, asset.cost - accumulatedDepreciation);

  // Total days of useful life
  const totalDays = asset.usefulLifeYears * 365.25;
  const daysInService = msDiff / (1000 * 60 * 60 * 24);
  const remainingDays = Math.max(0, Math.round(totalDays - daysInService));

  // Life used percentage
  const lifeUsedPercent = Math.min(100, Math.max(0, (daysInService / totalDays) * 100));

  const isFullyDepreciated = bookValue <= residualValue + 0.01 || remainingDays <= 0;
  const isNearingEndOfLife = !isFullyDepreciated && remainingDays > 0 && remainingDays <= settings.approachingDays;

  return {
    residualValue,
    yearlyDepreciation,
    accumulatedDepreciation,
    bookValue,
    yearsInService: Number(yearsInService.toFixed(1)),
    remainingDays,
    lifeUsedPercent: Number(lifeUsedPercent.toFixed(1)),
    isFullyDepreciated,
    isNearingEndOfLife,
  };
}

export function isAssetUnderRepair(asset: Asset, tickets: RepairTicket[]): boolean {
  if (asset.status === 'Under repair') return true;
  return tickets.some(
    t => t.assetId === asset.id && ['Assigned', 'Being repaired', 'Waiting for parts'].includes(t.column)
  );
}

export function isAssetRecentlyRetired(
  retired: RetiredAsset,
  recentDays: number = DEFAULT_SETTINGS.recentDays,
  asOfDate: Date = PROTOTYPE_TODAY
): boolean {
  const retDate = new Date(retired.retiredDate + 'T00:00:00Z');
  const diffDays = (asOfDate.getTime() - retDate.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= recentDays;
}

export interface IndicatorsSummary {
  totalAssets: number;
  totalCost: number;
  currentBookValue: number;
  underRepairCount: number;
  fullyDepreciatedCount: number;
  nearingEndOfLifeCount: number;
  recentlyRetiredCount: number;
  missingRoomCount: number;
  categoryBreakdown: Record<string, { count: number; percentage: number }>;
  campusBreakdown: Record<string, { count: number; percentage: number }>;
  buildingBreakdown: Record<string, { count: number; percentage: number }>;
  nearingAssets: (Asset & { remainingDays: number; bookValue: number })[];
  recentRetiredAssets: RetiredAsset[];
}

export function computeIndicators(
  assets: Asset[],
  retiredAssets: RetiredAsset[],
  tickets: RepairTicket[],
  selectedCampus: CampusName | 'All campuses',
  settings: SystemSettings = DEFAULT_SETTINGS,
  asOfDateStr: string = PROTOTYPE_TODAY_STR
): IndicatorsSummary {
  const asOfDate = new Date(asOfDateStr + 'T00:00:00Z');

  // Filter assets by campus
  const filteredAssets =
    selectedCampus === 'All campuses' ? assets : assets.filter(a => a.campus === selectedCampus);

  const filteredRetired =
    selectedCampus === 'All campuses' ? retiredAssets : retiredAssets.filter(r => r.campus === selectedCampus);

  let totalCost = 0;
  let currentBookValue = 0;
  let underRepairCount = 0;
  let fullyDepreciatedCount = 0;
  let nearingEndOfLifeCount = 0;
  let missingRoomCount = 0;

  const categoryCounts: Record<string, number> = {};
  const campusCounts: Record<string, number> = {};
  const buildingCounts: Record<string, number> = {};
  const nearingList: (Asset & { remainingDays: number; bookValue: number })[] = [];

  for (const asset of filteredAssets) {
    totalCost += asset.cost;
    const fin = calculateAssetFinancials(asset, settings, asOfDate);
    currentBookValue += fin.bookValue;

    if (isAssetUnderRepair(asset, tickets)) {
      underRepairCount++;
    }

    if (fin.isFullyDepreciated) {
      fullyDepreciatedCount++;
    } else if (fin.isNearingEndOfLife) {
      nearingEndOfLifeCount++;
      nearingList.push({
        ...asset,
        remainingDays: fin.remainingDays,
        bookValue: fin.bookValue,
      });
    }

    if (!asset.room || asset.room.trim() === '') {
      missingRoomCount++;
    }

    categoryCounts[asset.category] = (categoryCounts[asset.category] || 0) + 1;
    campusCounts[asset.campus] = (campusCounts[asset.campus] || 0) + 1;
    if (asset.building) {
      buildingCounts[asset.building] = (buildingCounts[asset.building] || 0) + 1;
    }
  }

  // Sort nearing list by remaining days ascending
  nearingList.sort((a, b) => a.remainingDays - b.remainingDays);

  // Recently retired
  const recentRetired = filteredRetired
    .filter(r => isAssetRecentlyRetired(r, settings.recentDays, asOfDate))
    .sort((a, b) => new Date(b.retiredDate).getTime() - new Date(a.retiredDate).getTime());

  const total = filteredAssets.length;
  const categoryBreakdown: Record<string, { count: number; percentage: number }> = {};
  for (const cat in categoryCounts) {
    categoryBreakdown[cat] = {
      count: categoryCounts[cat],
      percentage: total > 0 ? Number(((categoryCounts[cat] / total) * 100).toFixed(1)) : 0,
    };
  }

  const campusBreakdown: Record<string, { count: number; percentage: number }> = {};
  for (const camp in campusCounts) {
    campusBreakdown[camp] = {
      count: campusCounts[camp],
      percentage: total > 0 ? Number(((campusCounts[camp] / total) * 100).toFixed(1)) : 0,
    };
  }

  const buildingBreakdown: Record<string, { count: number; percentage: number }> = {};
  for (const bld in buildingCounts) {
    buildingBreakdown[bld] = {
      count: buildingCounts[bld],
      percentage: total > 0 ? Number(((buildingCounts[bld] / total) * 100).toFixed(1)) : 0,
    };
  }

  return {
    totalAssets: total,
    totalCost,
    currentBookValue,
    underRepairCount,
    fullyDepreciatedCount,
    nearingEndOfLifeCount,
    recentlyRetiredCount: recentRetired.length,
    missingRoomCount,
    categoryBreakdown,
    campusBreakdown,
    buildingBreakdown,
    nearingAssets: nearingList,
    recentRetiredAssets: recentRetired,
  };
}

export function formatCurrency(amount: number): string {
  return 'PHP ' + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
