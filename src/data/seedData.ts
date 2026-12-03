import {
  Asset,
  AssetCategory,
  CampusName,
  RetiredAsset,
  RequestItem,
  RepairTicket,
  ProcurementOrder,
  SoftwareLicense,
  InformationSystem,
  CampusNetwork,
  ITSpendingYear,
  User,
  ActivityLogEntry,
} from '../types';

// Seeded PRNG (Mulberry32) for deterministic reproducible data
function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateSeedData() {
  const rand = mulberry32(19541026); // CHMSU founding seed

  const categoriesOrder: { category: AssetCategory; count: number; life: number }[] = [
    { category: 'Furniture and Fixtures', count: 1284, life: 10 },
    { category: 'IT Equipment', count: 1096, life: 5 },
    { category: 'Laboratory Equipment', count: 742, life: 8 },
    { category: 'Office Equipment', count: 538, life: 5 },
    { category: 'Audio-Visual', count: 417, life: 5 },
    { category: 'Sports Equipment', count: 306, life: 5 },
    { category: 'Vehicles', count: 24, life: 10 },
    { category: 'Others', count: 455, life: 5 },
  ];

  // Complex allocation targets across Talisay Campus (exact counts: 1,934; 1,418; 862; 648 = 4,862)
  interface ComplexTarget {
    building: string;
    count: number;
    rooms: string[];
    depts: string[];
  }

  const complexTargets: ComplexTarget[] = [
    {
      building: 'Engineering Complex & Tech Hub',
      count: 1934,
      rooms: ['Room 101', 'Room 204', 'Computer Lab 1', 'Engineering Lab 3', 'Server Room A', 'CAD Station 2', 'Mechatronics Lab'],
      depts: ['Civil Engineering', 'Mechanical Engineering', 'Electronics & Computer Tech', 'Engineering Research Unit'],
    },
    {
      building: 'Administration & Main Academic Wing',
      count: 1418,
      rooms: ['Room 302', 'Conference Hall A', 'Executive Boardroom', 'Records Archive Room', 'Faculty Hub B', 'Dean Office'],
      depts: ['Supply & Property Office', 'University Registrar', 'Accounting & Budget Division', 'College of Arts & Sciences'],
    },
    {
      building: 'Science Laboratory Wing & Research Annex',
      count: 862,
      rooms: ['Bio Science Lab 2', 'Analytical Testing Rm', 'Clean Room 102', 'Microscopy Suite', 'Chemical Stockroom'],
      depts: ['Chemistry & Physics Sciences', 'Biological Research Annex', 'SUC Innovation Laboratory', 'Environmental Testing'],
    },
    {
      building: 'Student Center, Gym & Facilities Depot',
      count: 648,
      rooms: ['Gym Equipment Storage', 'Audio-Visual Staging Depot', 'Motorpool Bay 1', 'Facilities Maintenance Shop', 'Student Affairs Rm 105'],
      depts: ['Physical Education & Athletics', 'University General Services', 'Physical Plant & Motorpool', 'Student Affairs'],
    },
  ];

  // Distribute complexes deterministically across 4,862 indices
  const complexArray: { building: string; rooms: string[]; depts: string[] }[] = [];
  complexTargets.forEach(ct => {
    for (let i = 0; i < ct.count; i++) {
      complexArray.push({ building: ct.building, rooms: ct.rooms, depts: ct.depts });
    }
  });

  // Shuffle complexArray with seeded PRNG to distribute across categories
  for (let i = complexArray.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [complexArray[i], complexArray[j]] = [complexArray[j], complexArray[i]];
  }

  const custodians = [
    'Engr. Danielle Santos',
    'Prof. Maria Reyes',
    'Dr. Arvin Gomez',
    'Dean Teresa Magbanua',
    'Prof. Carlos Tan',
    'Mr. Roland Alcantara',
    'Ms. Elena Dela Cruz',
    'Engr. Jeffrey Montelibano',
    'Prof. Shirley Banzon',
    'Mr. Mark Villanueva',
  ];

  const itProcessors = ['Intel Core i5-12400', 'Intel Core i7-12700', 'AMD Ryzen 5 5600G', 'Intel Core i7-13700', 'Intel Xeon E-2324G'];
  const itRAMs = ['8GB DDR4 3200MHz', '16GB DDR4 3200MHz', '32GB DDR4 3200MHz', '64GB DDR5 4800MHz'];
  const itStorages = ['512GB NVMe M.2 SSD', '1TB NVMe PCIe Gen4 SSD', '256GB SSD + 1TB HDD', '2TB Enterprise SATA'];
  const itOSs = ['Windows 11 Pro (64-bit)', 'Windows 10 Pro (64-bit)', 'Ubuntu Linux 22.04 LTS', 'macOS Sonoma'];
  const itSoftwareList = [
    ['Microsoft 365 Enterprise', 'AutoCAD 2024 Academic', 'Cisco AnyConnect VPN'],
    ['Microsoft 365 Enterprise', 'MATLAB Campus Suite', 'SPSS Statistics 29'],
    ['Microsoft 365 Enterprise', 'Visual Studio Code', 'Adobe Acrobat Pro'],
    ['LibreOffice 7.6', 'Python 3.11 Dev Tools', 'Wireshark Network Analyzer'],
  ];

  const activeAssets: Asset[] = [];
  let globalIndex = 0;

  // Exact target status: 63 Under repair, remaining 4799 In use
  const underRepairIndices = new Set<number>();
  while (underRepairIndices.size < 63) {
    const idx = Math.floor(rand() * 4862);
    underRepairIndices.add(idx);
  }

  // Exact target depreciation:
  // 1,057 fully depreciated
  // 148 nearing end of life (180 days or less left, not fully depreciated)
  // 3,657 assets with remaining days > 180
  const fullyDepreciatedIndices = new Set<number>();
  while (fullyDepreciatedIndices.size < 1057) {
    const idx = Math.floor(rand() * 4862);
    fullyDepreciatedIndices.add(idx);
  }

  const nearingIndices = new Set<number>();
  while (nearingIndices.size < 148) {
    const idx = Math.floor(rand() * 4862);
    if (!fullyDepreciatedIndices.has(idx)) {
      nearingIndices.add(idx);
    }
  }

  // Exact target: 190 active assets have no room recorded
  const missingRoomIndices = new Set<number>();
  while (missingRoomIndices.size < 190) {
    const idx = Math.floor(rand() * 4862);
    missingRoomIndices.add(idx);
  }

  // Exact target: 8 assets share 4 duplicate serial numbers
  // We'll assign duplicate serials to indices 10, 11 (Pair 1), 20, 21 (Pair 2), 30, 31 (Pair 3), 40, 41 (Pair 4)
  const duplicatePairs = [
    { indices: [10, 11], serial: 'SN-CHMSU-DUP-8841-A' },
    { indices: [20, 21], serial: 'SN-CHMSU-DUP-9912-B' },
    { indices: [30, 31], serial: 'SN-CHMSU-DUP-3340-C' },
    { indices: [40, 41], serial: 'SN-CHMSU-DUP-1102-D' },
  ];
  const duplicateMap = new Map<number, string>();
  duplicatePairs.forEach(dp => {
    dp.indices.forEach(idx => duplicateMap.set(idx, dp.serial));
  });

  // Base costs approximate ranges
  const categoryCostRange: Record<AssetCategory, [number, number]> = {
    'Furniture and Fixtures': [3500, 28000],
    'IT Equipment': [28000, 95000],
    'Laboratory Equipment': [45000, 220000],
    'Office Equipment': [8000, 48000],
    'Audio-Visual': [15000, 85000],
    'Sports Equipment': [2500, 22000],
    Vehicles: [850000, 2200000],
    Others: [4000, 35000],
  };

  const categoryItemNames: Record<AssetCategory, string[]> = {
    'Furniture and Fixtures': [
      'Executive Double Pedestal Desk',
      'Student Armchair (Heavy Duty Steel Frame)',
      'Ergonomic High-Back Mesh Task Chair',
      'Conference Table 10-Seater Mahogany',
      'Steel Filing Cabinet 4-Drawer Vertical',
      'Bookshelf Steel 5-Tier Heavy Duty',
      'Faculty Office Cubicle Partition System',
      'Laboratory Stool Pneumatic Swivel',
    ],
    'IT Equipment': [
      'Dell Latitude 5430 Core i7 Laptop',
      'HP ProDesk 400 G7 Desktop Tower',
      'Lenovo ThinkCentre Neo 50s Gen 3',
      'Cisco Catalyst 2960-X 48-Port PoE Switch',
      'APC Smart-UPS 3000VA LCD Rack Mount',
      'Dell PowerEdge R740 Rack Server',
      'Epson WorkForce Pro All-in-One Inkjet',
      'Synology 4-Bay NAS Storage Array',
      'Logitech C922 Pro HD Stream Webcam',
      'Asus ProArt 27" 4K Calibration Monitor',
    ],
    'Laboratory Equipment': [
      'Olympus Binocular Microscope CX23',
      'Centrifuge Biofuge Heraeus Benchtop',
      'UV-Vis Spectrophotometer Digital',
      'Mettler Toledo Precision Analytical Balance',
      'Autoclave Steam Sterilizer 50L',
      'Digital Oscilloscope 100MHz 4-Channel',
      'Incubator Bacteriological Digital Temp',
      'Hydraulic Universal Testing Machine Lab Scale',
    ],
    'Office Equipment': [
      'Ricoh Aficio MP 2001L Heavy Duty Copier',
      'Brother High-Speed Heavy Duty Paper Shredder',
      'Panasonic Heavy-Duty Electric Laminator A3',
      'Canon imageRUNNER 2625i Multi-Function Unit',
      'Fellowes Thermal Binder Machine',
      'Epson EcoTank L3210 Multi-function Printer',
    ],
    'Audio-Visual': [
      'Epson EB-X51 XGA 3LCD Classroom Projector',
      'Sony Bravia 65" 4K Institutional Display',
      'Yamaha StagePas 600BT Portable PA System',
      'Shure BLX Wireless Dual Microphone System',
      'ViewSonic Interactive Flat Panel 75"',
      'Roland V-1HD 4-Channel HDMI Video Switcher',
    ],
    'Sports Equipment': [
      'Tournament Grade Table Tennis Table (Double Fish)',
      'Molten Basketball Leather Official Ball Cart',
      'Mikasa Volleyball Heavy Duty Post & Net System',
      'Badminton Court Competition Mat & Posts',
      'Gymnasium Olympic Barbell Weight Set 140kg',
      'Digital Multi-Sport Scoreboard Controller',
    ],
    Vehicles: [
      'Toyota HiAce Commuter Van 15-Seater',
      'Isuzu D-Max 4x4 Utility Pick-up',
      'Nissan NV350 Urvan Institutional Shuttle',
      'Mitsubishi Rosa 30-Seater University Bus',
    ],
    Others: [
      'Carrier Inverter Split AC 2.5HP Wall-Mounted',
      'Daikin Floor Standing Inverter AC 3.0HP',
      'Honda Heavy Duty 5.5kVA Portable Generator',
      'Stihl Commercial Petrol Grass Cutter',
      'Automatic Fire Suppression System Panel',
      'Solar Photovoltaic Inverter 10kW On-Grid',
    ],
  };

  // Generate all 4,862 active assets
  categoriesOrder.forEach(catMeta => {
    for (let c = 0; c < catMeta.count; c++) {
      const idx = globalIndex;
      const campus: CampusName = 'Talisay';
      const compInfo = complexArray[idx];

      const building = compInfo.building;
      const room = missingRoomIndices.has(idx)
        ? ''
        : compInfo.rooms[Math.floor(rand() * compInfo.rooms.length)];
      const department = compInfo.depts[Math.floor(rand() * compInfo.depts.length)];
      const custodian = custodians[Math.floor(rand() * custodians.length)];

      const isUnderRepair = underRepairIndices.has(idx);
      const isFullyDepr = fullyDepreciatedIndices.has(idx);
      const isNearing = !isFullyDepr && nearingIndices.has(idx);

      // Date calculations relative to fixed prototype date 2026-10-26
      // Today: 2026-10-26
      let inServiceDateStr = '2023-01-15';
      let acqDateStr = '2022-12-10';

      const usefulDays = catMeta.life * 365.25;

      if (isFullyDepr) {
        // Useful life already ended: service days > usefulDays
        // e.g. service ended 60 to 800 days ago
        const pastDays = Math.floor(usefulDays + 45 + rand() * 700);
        const pastDate = new Date(new Date('2026-10-26T00:00:00Z').getTime() - pastDays * 86400000);
        inServiceDateStr = pastDate.toISOString().slice(0, 10);
        acqDateStr = new Date(pastDate.getTime() - 30 * 86400000).toISOString().slice(0, 10);
      } else if (isNearing) {
        // Remaining days strictly between 1 and 180 days!
        // Seed specific sample values: e.g. 14, 28, 64, 112, 165 for the first few, or uniform 1..180
        const remainingDays = 1 + Math.floor(rand() * 180);
        const elapsedDays = usefulDays - remainingDays;
        const inServiceDate = new Date(new Date('2026-10-26T00:00:00Z').getTime() - elapsedDays * 86400000);
        inServiceDateStr = inServiceDate.toISOString().slice(0, 10);
        acqDateStr = new Date(inServiceDate.getTime() - 25 * 86400000).toISOString().slice(0, 10);
      } else {
        // Remaining days > 180 days
        // remaining between 200 and (usefulDays - 60)
        const minElapsed = 60;
        const maxElapsed = Math.max(minElapsed + 1, usefulDays - 190);
        const elapsedDays = minElapsed + Math.floor(rand() * (maxElapsed - minElapsed));
        const inServiceDate = new Date(new Date('2026-10-26T00:00:00Z').getTime() - elapsedDays * 86400000);
        inServiceDateStr = inServiceDate.toISOString().slice(0, 10);
        acqDateStr = new Date(inServiceDate.getTime() - 20 * 86400000).toISOString().slice(0, 10);
      }

      // Cost calculation
      const [minCost, maxCost] = categoryCostRange[catMeta.category];
      const randomCost = Math.round(minCost + rand() * (maxCost - minCost));

      // Serial
      let serialNo = `SN-${catMeta.category.slice(0, 2).toUpperCase()}-${2020 + Math.floor(rand() * 6)}-${String(1000 + (idx % 8999))}`;
      let hasDuplicateSerial = false;
      if (duplicateMap.has(idx)) {
        serialNo = duplicateMap.get(idx)!;
        hasDuplicateSerial = true;
      }

      // Name
      const namesPool = categoryItemNames[catMeta.category];
      const itemName = namesPool[Math.floor(rand() * namesPool.length)];

      const isIT = catMeta.category === 'IT Equipment';

      // Asset No: FA-YYYY-#####
      const yearStr = acqDateStr.slice(0, 4);
      const assetNo = `FA-${yearStr}-${String(10000 + idx).slice(-5)}`;

      const asset: Asset = {
        id: `ast-${idx + 1}`,
        assetNo,
        name: itemName,
        category: catMeta.category,
        campus,
        building,
        room,
        department,
        custodian,
        status: isUnderRepair ? 'Under repair' : 'In use',
        cost: randomCost,
        acquisitionDate: acqDateStr,
        inServiceDate: inServiceDateStr,
        usefulLifeYears: catMeta.life,
        serialNo,
        isIT,
        hasDuplicateSerial,
        repairsCount: isUnderRepair ? 1 + Math.floor(rand() * 3) : Math.floor(rand() * 3),
      };

      if (isIT) {
        asset.itSpecs = {
          processor: itProcessors[Math.floor(rand() * itProcessors.length)],
          ram: itRAMs[Math.floor(rand() * itRAMs.length)],
          storage: itStorages[Math.floor(rand() * itStorages.length)],
          os: itOSs[Math.floor(rand() * itOSs.length)],
          macAddress: `${String(10 + Math.floor(rand() * 89))}:1A:${String(20 + Math.floor(rand() * 70))}:3C:${String(11 + Math.floor(rand() * 88))}:${String(10 + Math.floor(rand() * 89))}`,
          network: 'CHMSU-WIFI-TALISAY',
          installedSoftware: itSoftwareList[Math.floor(rand() * itSoftwareList.length)],
        };
      }

      activeAssets.push(asset);
      globalIndex++;
    }
  });

  // Make key featured asset (Dell Latitude 5430) match Stitch Mockup (Screen 6 & 7)
  activeAssets[0].assetNo = 'CHMSU-IT-2023-0842';
  activeAssets[0].name = 'Dell Latitude 5430 Core i7';
  activeAssets[0].category = 'IT Equipment';
  activeAssets[0].campus = 'Talisay';
  activeAssets[0].building = 'Engineering Bldg';
  activeAssets[0].room = 'Room 302';
  activeAssets[0].department = 'Department of Civil Engineering';
  activeAssets[0].custodian = 'Engr. Danielle Santos';
  activeAssets[0].status = 'In use';
  activeAssets[0].cost = 62500;
  activeAssets[0].serialNo = '7G8X8M3';
  activeAssets[0].isIT = true;
  activeAssets[0].inServiceDate = '2024-06-10';
  activeAssets[0].usefulLifeYears = 5;
  activeAssets[0].itSpecs = {
    processor: 'Intel Core i7-1265U',
    ram: '16GB DDR4 3200MHz',
    storage: '512GB NVMe M.2 SSD',
    os: 'Windows 11 Pro (64-bit)',
    macAddress: '00:1A:2B:3C:4D:5E',
    network: 'CHMSU-WIFI-FACULTY',
    installedSoftware: ['Microsoft 365 Enterprise', 'AutoCAD 2024 Academic', 'Cisco AnyConnect VPN'],
  };

  // Adjust total recorded cost of all 4,862 active assets to be EXACTLY PHP 187,430,615.00
  const TARGET_TOTAL_COST = 187430615.0;
  let currentSum = activeAssets.reduce((sum, a) => sum + a.cost, 0);
  const diff = TARGET_TOTAL_COST - currentSum;
  // Adjust asset index 1's cost by diff
  activeAssets[1].cost = Math.round((activeAssets[1].cost + diff) * 100) / 100;

  // Verify total is exact
  currentSum = activeAssets.reduce((sum, a) => sum + a.cost, 0);

  // 62 retired assets: 22 retired within 90 days before today (between July 28, 2026 and Oct 26, 2026) and 40 earlier
  const retiredAssets: RetiredAsset[] = [];
  const retiredMethods: RetiredAsset['method'][] = [
    'Public Auction (Sale)',
    'E-waste Certified',
    'DepEd Donation',
    'Condemned / Destroyed',
  ];

  // Specific 5 top items matching Stitch Screen 3 & 4
  const featuredRetired: Partial<RetiredAsset>[] = [
    {
      assetNo: 'CHMSU-2016-0129',
      name: 'Toyota HiAce Commuter Van',
      category: 'Vehicles',
      campus: 'Talisay',
      retiredDate: '2026-09-14',
      method: 'Public Auction (Sale)',
      cost: 1250000,
      salvageValue: 240000,
    },
    {
      assetNo: 'CHMSU-2017-0883',
      name: 'Dell PowerEdge R720 Server',
      category: 'IT Equipment',
      campus: 'Talisay',
      retiredDate: '2026-09-02',
      method: 'E-waste Certified',
      cost: 185000,
      salvageValue: 9250,
    },
    {
      assetNo: 'CHMSU-2018-4410',
      name: 'Student Armchairs (Set of 45)',
      category: 'Furniture and Fixtures',
      campus: 'Talisay',
      retiredDate: '2026-08-20',
      method: 'DepEd Donation',
      cost: 90000,
      salvageValue: 4500,
    },
    {
      assetNo: 'CHMSU-2016-1932',
      name: 'Ricoh Aficio MP 2001L Copier',
      category: 'Office Equipment',
      campus: 'Talisay',
      retiredDate: '2026-08-11',
      method: 'E-waste Certified',
      cost: 68000,
      salvageValue: 3400,
    },
    {
      assetNo: 'CHMSU-2015-0210',
      name: 'Laboratory Spectrophotometer',
      category: 'Laboratory Equipment',
      campus: 'Talisay',
      retiredDate: '2026-08-01',
      method: 'Public Auction (Sale)',
      cost: 215000,
      salvageValue: 38000,
    },
  ];

  // 22 recent (diff <= 90 days from 2026-10-26)
  for (let r = 0; r < 22; r++) {
    const feat = featuredRetired[r];
    const daysAgo = 3 + Math.floor(rand() * 85);
    const retDate = new Date(new Date('2026-10-26T00:00:00Z').getTime() - daysAgo * 86400000).toISOString().slice(0, 10);
    retiredAssets.push({
      id: `ret-${r + 1}`,
      assetNo: feat?.assetNo || `CHMSU-${2015 + Math.floor(rand() * 4)}-${String(1000 + r)}`,
      name: feat?.name || 'Decommissioned Fleet Item',
      category: feat?.category || 'IT Equipment',
      campus: 'Talisay',
      retiredDate: feat?.retiredDate || retDate,
      method: feat?.method || retiredMethods[r % retiredMethods.length],
      reason: 'Beyond economic repair and completed statutory service life (COA Circular No. 2020-006).',
      cost: feat?.cost || 45000 + Math.floor(rand() * 120000),
      salvageValue: feat?.salvageValue || 2500 + Math.floor(rand() * 10000),
      committeeResolutionNo: `INV-DISP-2026-${String(100 + r)}`,
    });
  }

  // 40 earlier retired assets (diff > 90 days)
  for (let r = 22; r < 62; r++) {
    const daysAgo = 100 + Math.floor(rand() * 700);
    const retDate = new Date(new Date('2026-10-26T00:00:00Z').getTime() - daysAgo * 86400000).toISOString().slice(0, 10);
    retiredAssets.push({
      id: `ret-${r + 1}`,
      assetNo: `CHMSU-${2013 + Math.floor(rand() * 5)}-${String(2000 + r)}`,
      name: 'Historical Disposed Equipment',
      category: categoriesOrder[r % categoriesOrder.length].category,
      campus: 'Talisay',
      retiredDate: retDate,
      method: retiredMethods[r % retiredMethods.length],
      reason: 'Disposed pursuant to Inventory and Appraisal Committee clearance.',
      cost: 25000 + Math.floor(rand() * 80000),
      salvageValue: 1500 + Math.floor(rand() * 6000),
      committeeResolutionNo: `INV-DISP-HIST-${String(200 + r)}`,
    });
  }

  // 24 software licenses
  const softwareLicenses: SoftwareLicense[] = [
    { id: 'lic-1', softwareName: 'Microsoft 365 A3 Faculty & Staff', publisher: 'Microsoft', licenseType: 'Subscription', seatsPurchased: 450, seatsInUse: 412, annualCost: 675000, expirationDate: '2027-04-30', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-2', softwareName: 'AutoCAD 2025 Education Lab Suite', publisher: 'Autodesk', licenseType: 'Academic Site License', seatsPurchased: 120, seatsInUse: 118, annualCost: 320000, expirationDate: '2027-01-15', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-3', softwareName: 'MATLAB & Simulink Campus-Wide', publisher: 'MathWorks', licenseType: 'Subscription', seatsPurchased: 200, seatsInUse: 185, annualCost: 480000, expirationDate: '2026-12-31', status: 'Expiring soon', allocatedCampuses: ['Talisay'] },
    { id: 'lic-4', softwareName: 'Adobe Creative Cloud All Apps', publisher: 'Adobe', licenseType: 'Subscription', seatsPurchased: 65, seatsInUse: 64, annualCost: 260000, expirationDate: '2027-03-31', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-5', softwareName: 'SPSS Statistics Campus 29', publisher: 'IBM', licenseType: 'Subscription', seatsPurchased: 50, seatsInUse: 48, annualCost: 195000, expirationDate: '2026-11-28', status: 'Expiring soon', allocatedCampuses: ['Talisay'] },
    { id: 'lic-6', softwareName: 'Zoom Workplace Education', publisher: 'Zoom Video', licenseType: 'Subscription', seatsPurchased: 100, seatsInUse: 92, annualCost: 144000, expirationDate: '2027-05-31', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-7', softwareName: 'Kaspersky Endpoint Security Cloud', publisher: 'Kaspersky', licenseType: 'Subscription', seatsPurchased: 850, seatsInUse: 790, annualCost: 425000, expirationDate: '2027-08-15', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-8', softwareName: 'Fortinet FortiGate UTM Security', publisher: 'Fortinet', licenseType: 'Subscription', seatsPurchased: 4, seatsInUse: 4, annualCost: 380000, expirationDate: '2027-02-28', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-9', softwareName: 'Veeam Backup & Replication Ent.', publisher: 'Veeam', licenseType: 'Subscription', seatsPurchased: 16, seatsInUse: 16, annualCost: 210000, expirationDate: '2027-06-30', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-10', softwareName: 'Turnitin Originality Check', publisher: 'Turnitin LLC', licenseType: 'Academic Site License', seatsPurchased: 3500, seatsInUse: 3200, annualCost: 350000, expirationDate: '2027-03-15', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-11', softwareName: 'VMware vSphere Enterprise Plus', publisher: 'Broadcom VMware', licenseType: 'Perpetual', seatsPurchased: 8, seatsInUse: 8, annualCost: 180000, expirationDate: '2026-11-15', status: 'Expiring soon', allocatedCampuses: ['Talisay'] },
    { id: 'lic-12', softwareName: 'Grammarly for Education', publisher: 'Grammarly Inc', licenseType: 'Subscription', seatsPurchased: 500, seatsInUse: 495, annualCost: 150000, expirationDate: '2027-07-31', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-13', softwareName: 'SolidWorks Education Edition', publisher: 'Dassault Systèmes', licenseType: 'Academic Site License', seatsPurchased: 60, seatsInUse: 58, annualCost: 240000, expirationDate: '2027-02-15', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-14', softwareName: 'ArcGIS Desktop & Online', publisher: 'Esri', licenseType: 'Academic Site License', seatsPurchased: 35, seatsInUse: 30, annualCost: 165000, expirationDate: '2027-09-30', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-15', softwareName: 'Oracle Academy Database Dev', publisher: 'Oracle Corp', licenseType: 'Academic Site License', seatsPurchased: 80, seatsInUse: 75, annualCost: 0, expirationDate: '2027-10-31', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-16', softwareName: 'Red Hat Enterprise Linux Server', publisher: 'Red Hat', licenseType: 'Subscription', seatsPurchased: 6, seatsInUse: 6, annualCost: 135000, expirationDate: '2027-01-31', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-17', softwareName: 'Cisco Packet Tracer Instructor', publisher: 'Cisco Systems', licenseType: 'Academic Site License', seatsPurchased: 150, seatsInUse: 140, annualCost: 0, expirationDate: '2028-06-30', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-18', softwareName: 'CorelDRAW Graphics Suite 2024', publisher: 'Alludo', licenseType: 'Perpetual', seatsPurchased: 25, seatsInUse: 25, annualCost: 75000, expirationDate: '2027-04-15', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-19', softwareName: 'Canva for Campus Teams', publisher: 'Canva', licenseType: 'Subscription', seatsPurchased: 80, seatsInUse: 80, annualCost: 96000, expirationDate: '2027-08-31', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-20', softwareName: 'ChemDraw Professional Lab', publisher: 'Revvity', licenseType: 'Academic Site License', seatsPurchased: 30, seatsInUse: 27, annualCost: 110000, expirationDate: '2027-03-31', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-21', softwareName: 'Proteus Design Suite PCB', publisher: 'Labcenter', licenseType: 'Academic Site License', seatsPurchased: 40, seatsInUse: 38, annualCost: 95000, expirationDate: '2027-05-15', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-22', softwareName: 'Tableau Desktop Academic', publisher: 'Salesforce', licenseType: 'Subscription', seatsPurchased: 45, seatsInUse: 42, annualCost: 0, expirationDate: '2027-09-15', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-23', softwareName: 'GitLab Enterprise Self-Managed', publisher: 'GitLab Inc', licenseType: 'Subscription', seatsPurchased: 50, seatsInUse: 46, annualCost: 120000, expirationDate: '2027-06-15', status: 'Active', allocatedCampuses: ['Talisay'] },
    { id: 'lic-24', softwareName: 'Qualys Cloud Platform Vulnerability', publisher: 'Qualys', licenseType: 'Subscription', seatsPurchased: 12, seatsInUse: 12, annualCost: 280000, expirationDate: '2026-12-15', status: 'Expiring soon', allocatedCampuses: ['Talisay'] },
  ];

  // 9 Information Systems
  const informationSystems: InformationSystem[] = [
    { id: 'is-1', name: 'Integrated Student Information System', code: 'CHMSU-SIS', version: 'v4.2.0', purpose: 'Student enrollment, curriculum evaluation, grading, and scholastic transcripts', leadOffice: 'Office of the University Registrar', hosting: 'On-premise (Talisay Server Room)', status: 'Operational', usersCount: 16500 },
    { id: 'is-2', name: 'Online Enrollment & Admissions Portal', code: 'CHMSU-PORTAL', version: 'v3.8.1', purpose: 'Public entrance exam registration, application processing, and section enrollment', leadOffice: 'Admissions Office', hosting: 'Cloud (GovPH Cloud)', status: 'Operational', usersCount: 8400 },
    { id: 'is-3', name: 'Human Resource Information System', code: 'CHMSU-HRIS', version: 'v2.5.0', purpose: 'Personnel 201 files, biometric attendance, plantila tracking, and leave management', leadOffice: 'Human Resource Management Unit', hosting: 'On-premise (Talisay Server Room)', status: 'Operational', usersCount: 1250 },
    { id: 'is-4', name: 'Financial Accounting & Budget Ledger', code: 'CHMSU-FMS', version: 'v3.1.4', purpose: 'GAM and COA financial report compliance, voucher processing, and fund allocation', leadOffice: 'Accounting & Budget Offices', hosting: 'On-premise (Talisay Server Room)', status: 'Operational', usersCount: 95 },
    { id: 'is-5', name: 'Asset & IT Resource Management System', code: 'CHMSU-RMS', version: 'v2.4.0', purpose: 'Property custodianship, depreciation, repair dispatch, and IT infrastructure inventory', leadOffice: 'Property & Supply / MIS Office', hosting: 'On-premise (Talisay Server Room)', status: 'Operational', usersCount: 420 },
    { id: 'is-6', name: 'Library Integrated Koha ILS System', code: 'CHMSU-LIB', version: 'v23.11', purpose: 'OPAC catalog search, book circulation, patron barcode tracking, and e-book indexing', leadOffice: 'University Library Services', hosting: 'Cloud (GovPH Cloud)', status: 'Operational', usersCount: 12000 },
    { id: 'is-7', name: 'Moodle Learning Management System', code: 'CHMSU-LMS', version: 'v4.4.2', purpose: 'Virtual classrooms, syllabus distribution, assignment submissions, and exam quizzes', leadOffice: 'Center for Innovative Learning', hosting: 'Hybrid', status: 'Operational', usersCount: 14200 },
    { id: 'is-8', name: 'Research & Extension Knowledgebase', code: 'CHMSU-REK', version: 'v1.9.0', purpose: 'Faculty publications tracking, patent registries, ethics clearance, and research grants', leadOffice: 'Research and Development Directorate', hosting: 'Cloud (GovPH Cloud)', status: 'Under Maintenance', usersCount: 680 },
    { id: 'is-9', name: 'Alumni Registry & Tracer System', code: 'CHMSU-ALUMNI', version: 'v2.0.1', purpose: 'Graduate employment tracking, CHED tracer compliance, and alumni directory', leadOffice: 'Alumni Relations Unit', hosting: 'Cloud (GovPH Cloud)', status: 'Operational', usersCount: 22000 },
  ];

  // Internet Connections & Carrier Gateways (Talisay Campus)
  const campusNetworks: CampusNetwork[] = [
    { campus: 'Talisay', provider: 'PLDT Enterprise DIA (Core Datacenter)', circuitType: 'Fiber Optic Direct Internet', bandwidthMbps: 1000, monthlyCost: 145000, ipSubnet: '122.54.180.0/24', status: 'Online' },
    { campus: 'Talisay', provider: 'Globe Business DIA (Secondary Gateway)', circuitType: 'Fiber Metro Ethernet', bandwidthMbps: 600, monthlyCost: 88000, ipSubnet: '122.55.92.0/24', status: 'Online' },
    { campus: 'Talisay', provider: 'Converge ICT FiberX (Academic Commons Wi-Fi)', circuitType: 'Dedicated Fiber Internet', bandwidthMbps: 500, monthlyCost: 72000, ipSubnet: '112.198.44.0/24', status: 'Online' },
    { campus: 'Talisay', provider: 'GovPH / DICT Transit (Library & Student Hub)', circuitType: 'Dedicated Educational Transit', bandwidthMbps: 400, monthlyCost: 65000, ipSubnet: '122.54.210.0/25', status: 'Online' },
  ];

  // IT Spending by Year (2022-2026)
  const itSpending: ITSpendingYear[] = [
    { year: 2022, hardware: 4200000, software: 1450000, networkConnectivity: 3600000, repairsMaintenance: 820000, total: 10070000 },
    { year: 2023, hardware: 5800000, software: 1850000, networkConnectivity: 3850000, repairsMaintenance: 980000, total: 12480000 },
    { year: 2024, hardware: 6400000, software: 2100000, networkConnectivity: 4200000, repairsMaintenance: 1150000, total: 13850000 },
    { year: 2025, hardware: 7100000, software: 2450000, networkConnectivity: 4440000, repairsMaintenance: 1280000, total: 15270000 },
    { year: 2026, hardware: 7950000, software: 2820000, networkConnectivity: 4440000, repairsMaintenance: 1420000, total: 16630000 },
  ];

  // 30 Sample Users across Talisay Campus & 4 Non-Admin Core Roles (only bootstrapped Admin is Admin)
  const sampleUsers: User[] = [
    { id: 'usr-1', name: 'Engr. Danielle Santos', email: 'd.santos@chmsu.edu.ph', role: 'Property/Supply officer', campus: 'Talisay', department: 'Property Custodian Unit', avatarText: 'DS' },
    { id: 'usr-2', name: 'Prof. Maria Sison', email: 'm.sison@chmsu.edu.ph', role: 'Department staff', campus: 'Talisay', department: 'College of Engineering', avatarText: 'MS' },
    { id: 'usr-3', name: 'Dean Roberto Villanueva', email: 'r.villanueva@chmsu.edu.ph', role: 'Department head', campus: 'Talisay', department: 'College of Engineering', avatarText: 'RV' },
    { id: 'usr-4', name: 'Mr. Roland Alcantara', email: 'r.alcantara@chmsu.edu.ph', role: 'Property/Supply officer', campus: 'Talisay', department: 'Supply & Property Office', avatarText: 'RA' },
    { id: 'usr-5', name: 'Engr. Jeffrey Montelibano', email: 'j.montelibano@chmsu.edu.ph', role: 'Technician', campus: 'Talisay', department: 'Physical Plant & Maintenance', avatarText: 'JM' },
    { id: 'usr-6', name: 'Mr. Arvin Gomez', email: 'a.gomez@chmsu.edu.ph', role: 'Technician', campus: 'Talisay', department: 'Management Information Systems', avatarText: 'AG' },
    { id: 'usr-7', name: 'Ms. Shirley Banzon', email: 's.banzon@chmsu.edu.ph', role: 'Property/Supply officer', campus: 'Talisay', department: 'Internal Audit Service', avatarText: 'SB' },
    { id: 'usr-8', name: 'Dean Teresa Magbanua', email: 't.magbanua@chmsu.edu.ph', role: 'Department head', campus: 'Talisay', department: 'College of Business Management', avatarText: 'TM' },
    { id: 'usr-9', name: 'Prof. Carlos Tan', email: 'c.tan@chmsu.edu.ph', role: 'Department staff', campus: 'Talisay', department: 'Science Laboratory Wing', avatarText: 'CT' },
    { id: 'usr-10', name: 'Engr. Ricardo Salazar', email: 'r.salazar@chmsu.edu.ph', role: 'Department staff', campus: 'Talisay', department: 'Computer Engineering', avatarText: 'RS' },
    { id: 'usr-11', name: 'Ms. Elena Dela Cruz', email: 'e.delacruz@chmsu.edu.ph', role: 'Property/Supply officer', campus: 'Talisay', department: 'Supply Office Talisay', avatarText: 'ED' },
    { id: 'usr-12', name: 'Mr. Mark Villar', email: 'm.villar@chmsu.edu.ph', role: 'Technician', campus: 'Talisay', department: 'Maintenance Unit Talisay', avatarText: 'MV' },
    { id: 'usr-13', name: 'Ms. Ana Lopez', email: 'a.lopez@chmsu.edu.ph', role: 'Department staff', campus: 'Talisay', department: 'Accountancy Dept', avatarText: 'AL' },
    { id: 'usr-14', name: 'Mr. Gabriel Ramos', email: 'g.ramos@chmsu.edu.ph', role: 'Technician', campus: 'Talisay', department: 'Network Infrastructure Hub', avatarText: 'GR' },
    { id: 'usr-15', name: 'Dr. Josephina Castro', email: 'j.castro@chmsu.edu.ph', role: 'Department head', campus: 'Talisay', department: 'Office of Academic Affairs', avatarText: 'JC' },
    { id: 'usr-16', name: 'Mr. Pedro Morales', email: 'p.morales@chmsu.edu.ph', role: 'Department staff', campus: 'Talisay', department: 'Agricultural Sciences Annex', avatarText: 'PM' },
    { id: 'usr-17', name: 'Engr. Ramon Bautista', email: 'r.bautista@chmsu.edu.ph', role: 'Technician', campus: 'Talisay', department: 'Facilities Services', avatarText: 'RB' },
    { id: 'usr-18', name: 'Ms. Corazon Aquino', email: 'c.aquino@chmsu.edu.ph', role: 'Property/Supply officer', campus: 'Talisay', department: 'Property Warehouse', avatarText: 'CA' },
    { id: 'usr-19', name: 'Mr. Francis Mendoza', email: 'f.mendoza@chmsu.edu.ph', role: 'Technician', campus: 'Talisay', department: 'IT Helpdesk Talisay', avatarText: 'FM' },
    { id: 'usr-20', name: 'Ms. Patricia Lim', email: 'p.lim@chmsu.edu.ph', role: 'Property/Supply officer', campus: 'Talisay', department: 'COA Resident Auditor Liaison', avatarText: 'PL' },
    { id: 'usr-21', name: 'Prof. Benjamin Guanzon', email: 'b.guanzon@chmsu.edu.ph', role: 'Department staff', campus: 'Talisay', department: 'College of Arts & Sciences', avatarText: 'BG' },
    { id: 'usr-22', name: 'Engr. Victoriano Yap', email: 'v.yap@chmsu.edu.ph', role: 'Technician', campus: 'Talisay', department: 'Campus MIS Core', avatarText: 'VY' },
    { id: 'usr-23', name: 'Mr. Noel Soriano', email: 'n.soriano@chmsu.edu.ph', role: 'Technician', campus: 'Talisay', department: 'General Services Depot', avatarText: 'NS' },
    { id: 'usr-24', name: 'Ms. Grace Valderrama', email: 'g.valderrama@chmsu.edu.ph', role: 'Department staff', campus: 'Talisay', department: 'Industrial Arts Hub', avatarText: 'GV' },
    { id: 'usr-25', name: 'Dr. Carmelo Perez', email: 'c.perez@chmsu.edu.ph', role: 'Department head', campus: 'Talisay', department: 'Office of the VP for Administration', avatarText: 'CP' },
    { id: 'usr-26', name: 'Mr. Eduardo Tolentino', email: 'e.tolentino@chmsu.edu.ph', role: 'Department staff', campus: 'Talisay', department: 'Physical Education Dept', avatarText: 'ET' },
    { id: 'usr-27', name: 'Ms. Maricar Javellana', email: 'm.javellana@chmsu.edu.ph', role: 'Property/Supply officer', campus: 'Talisay', department: 'Property Custodian Office', avatarText: 'MJ' },
    { id: 'usr-28', name: 'Mr. Dennis Fernandez', email: 'd.fernandez@chmsu.edu.ph', role: 'Property/Supply officer', campus: 'Talisay', department: 'Management Audit Division', avatarText: 'DF' },
    { id: 'usr-29', name: 'Engr. Samuel Lacson', email: 's.lacson@chmsu.edu.ph', role: 'Technician', campus: 'Talisay', department: 'Server Operations Unit', avatarText: 'SL' },
    { id: 'usr-30', name: 'Ms. Rosemarie Torres', email: 'r.torres@chmsu.edu.ph', role: 'Department staff', campus: 'Talisay', department: 'Hospitality Management', avatarText: 'RT' },
  ];

  // 12 Sample Requests across statuses (matching Stitch Mockups REQ-0123, REQ-0128, REQ-0115, REQ-0098)
  const sampleRequests: RequestItem[] = [
    {
      id: 'req-1',
      requestNo: 'REQ-0123',
      itemName: 'Epson EB-X51 XGA 3LCD Projector',
      category: 'Audio-Visual',
      quantity: 2,
      estimatedCost: 56000,
      campus: 'Talisay',
      department: 'College of Engineering',
      requestedBy: 'Prof. Maria Sison',
      dateSubmitted: '2026-10-24',
      status: 'Submitted',
      justification: 'Replacement for burned out classroom projector in Lecture Hall 2 for 1st Semester classes. Existing projector diagnosed with dead power board and optical panel degradation by campus IT technician.',
      deliveryRemarks: 'Please deliver directly to Room COE-LH2, Engineering Complex Bld. Attention: Engr. M. Sison',
      chargeCode: 'COE-2024-CAPEX-0921 (Engineering Equipment Fund)',
    },
    {
      id: 'req-2',
      requestNo: 'REQ-0128',
      itemName: 'Dell OptiPlex 7090 Tower Core i7',
      category: 'IT Equipment',
      quantity: 1,
      estimatedCost: 49000,
      campus: 'Talisay',
      department: 'Engineering Lab 3',
      requestedBy: 'Engr. Danielle Santos',
      dateSubmitted: '2026-10-22',
      status: 'Supply review',
      justification: 'Dedicated controller workstation for the Universal Material Testing Machine in Civil Engineering Structural Testing Lab.',
      deliveryRemarks: 'Engineering Lab 3, Ground Floor Civil Engineering Complex.',
      chargeCode: 'COE-2024-CAPEX-0921',
    },
    {
      id: 'req-3',
      requestNo: 'REQ-0115',
      itemName: 'Cisco Catalyst 24-Port Gigabit Switch',
      category: 'IT Equipment',
      quantity: 1,
      estimatedCost: 42000,
      campus: 'Talisay',
      department: 'Server Room Talisay',
      requestedBy: 'Mr. Gabriel Ramos',
      dateSubmitted: '2026-10-19',
      status: 'Department approved',
      justification: 'Replacement for aging edge switch in Server Room Talisay with failing PoE power delivery to classroom APs.',
      deliveryRemarks: 'Deliver to IT Network Operations Hub Room 204.',
    },
    {
      id: 'req-4',
      requestNo: 'REQ-0098',
      itemName: 'Logitech C922 Pro HD Stream Webcam',
      category: 'Audio-Visual',
      quantity: 5,
      estimatedCost: 24500,
      campus: 'Talisay',
      department: 'Distance Learning Hub',
      requestedBy: 'Prof. Benjamin Guanzon',
      dateSubmitted: '2026-10-15',
      status: 'Approved',
      justification: 'Distance learning hybrid classes delivery across satellite campus sections.',
    },
    {
      id: 'req-5',
      requestNo: 'REQ-0104',
      itemName: 'Heavy Duty Ergonomic Task Chairs',
      category: 'Furniture and Fixtures',
      quantity: 12,
      estimatedCost: 48000,
      campus: 'Talisay',
      department: 'Technology Center Faculty Room',
      requestedBy: 'Ms. Grace Valderrama',
      dateSubmitted: '2026-09-28',
      status: 'Returned for note',
      justification: 'Faculty room renovation replacement for broken wooden armchairs.',
      returnNote: 'Please attach market canvas quotation with at least 3 authorized DTI registered furniture suppliers per BAC requirements.',
    },
    {
      id: 'req-6',
      requestNo: 'REQ-0118',
      itemName: 'Dell OptiPlex 7000 Tower Core i7',
      category: 'IT Equipment',
      quantity: 5,
      estimatedCost: 245000,
      campus: 'Talisay',
      department: 'Computer Engineering Lab',
      requestedBy: 'Engr. Ricardo Salazar',
      dateSubmitted: '2026-09-24',
      status: 'Approved',
      justification: 'Advanced programming laboratory expansion for AI & Embedded Systems curriculum.',
    },
    {
      id: 'req-7',
      requestNo: 'REQ-0109',
      itemName: 'Compound Binocular Biological Microscopes',
      category: 'Laboratory Equipment',
      quantity: 6,
      estimatedCost: 180000,
      campus: 'Talisay',
      department: 'Science Laboratory Wing',
      requestedBy: 'Prof. Carlos Tan',
      dateSubmitted: '2026-10-02',
      status: 'Department approved',
      justification: 'Marine biology and science specimens micro-examination instruction.',
    },
    {
      id: 'req-8',
      requestNo: 'REQ-0087',
      itemName: 'Carrier Inverter Split AC 2.5HP',
      category: 'Others',
      quantity: 2,
      estimatedCost: 98000,
      campus: 'Talisay',
      department: 'Administration Main Rm 101',
      requestedBy: 'Dean Teresa Magbanua',
      dateSubmitted: '2026-09-15',
      status: 'Approved',
      justification: 'Replacement for broken 10-year-old non-inverter unit in Dean Office and conference room.',
    },
    {
      id: 'req-9',
      requestNo: 'REQ-0130',
      itemName: 'Tournament Grade Table Tennis Tables',
      category: 'Sports Equipment',
      quantity: 2,
      estimatedCost: 44000,
      campus: 'Talisay',
      department: 'Physical Education Dept',
      requestedBy: 'Mr. Eduardo Tolentino',
      dateSubmitted: '2026-10-21',
      status: 'Submitted',
      justification: 'Collegiate physical education curriculum and intramural sports training.',
    },
    {
      id: 'req-10',
      requestNo: 'REQ-0112',
      itemName: 'Ricoh Heavy Duty Multi-function Photocopier',
      category: 'Office Equipment',
      quantity: 1,
      estimatedCost: 65000,
      campus: 'Talisay',
      department: 'Administration Records Office',
      requestedBy: 'Ms. Rosemarie Torres',
      dateSubmitted: '2026-10-10',
      status: 'Supply review',
      justification: 'Modular exams reproduction and syllabi printing for enrolled students.',
    },
    {
      id: 'req-11',
      requestNo: 'REQ-0074',
      itemName: 'High Speed Industrial Food Dehydrator',
      category: 'Laboratory Equipment',
      quantity: 1,
      estimatedCost: 85000,
      campus: 'Talisay',
      department: 'Science Research Annex',
      requestedBy: 'Mr. Pedro Morales',
      dateSubmitted: '2026-09-05',
      status: 'Approved',
      justification: 'Agricultural chemistry and post-harvest testing laboratory.',
    },
    {
      id: 'req-12',
      requestNo: 'REQ-0133',
      itemName: 'Synology 8-Bay RackStation NAS Server',
      category: 'IT Equipment',
      quantity: 1,
      estimatedCost: 115000,
      campus: 'Talisay',
      department: 'Management Information Systems',
      requestedBy: 'Engr. Samuel Lacson',
      dateSubmitted: '2026-10-25',
      status: 'Submitted',
      justification: 'Offsite immutable backup target for CHMSU-SIS student databases and transcripts.',
    },
  ];

  // 15 Repair Tickets across Board Columns (New, Assigned, Being repaired, Waiting for parts, Done)
  const sampleRepairTickets: RepairTicket[] = [
    {
      id: 'rep-1',
      ticketNo: 'WO-2026-0041',
      assetId: activeAssets[1]?.id || 'ast-2',
      assetNo: activeAssets[1]?.assetNo || 'CHMSU-IT-2022-0419',
      assetName: 'Epson EB-X51 Projector',
      campus: 'Talisay',
      location: 'IT Center Rm 204',
      reportedBy: 'Prof. Maria Reyes',
      dateReported: '2026-10-20',
      issue: 'Projector powers on but lamp warning amber LED blinks rapidly. No image projection on screen.',
      urgency: 'High',
      column: 'Being repaired',
      assignedTo: 'Tech R. Villar (MIS)',
      contractorType: 'Internal Technician',
      estimatedCost: 4500,
    },
    {
      id: 'rep-2',
      ticketNo: 'WO-2026-0042',
      assetId: activeAssets[2]?.id || 'ast-3',
      assetNo: activeAssets[2]?.assetNo || 'CHMSU-FN-2021-0912',
      assetName: 'Carrier Split AC 2.5HP Inverter',
      campus: 'Talisay',
      location: 'Engineering Lab 3',
      reportedBy: 'Engr. Danielle Santos',
      dateReported: '2026-10-21',
      issue: 'Evaporator coil dripping condensate water onto laboratory electronics desk.',
      urgency: 'Medium',
      column: 'Assigned',
      assignedTo: 'Engr. J. Montelibano (Maintenance)',
      contractorType: 'Internal Technician',
      estimatedCost: 1500,
    },
    {
      id: 'rep-3',
      ticketNo: 'WO-2026-0043',
      assetId: activeAssets[3]?.id || 'ast-4',
      assetNo: activeAssets[3]?.assetNo || 'CHMSU-IT-2023-0104',
      assetName: 'Dell PowerEdge R740 Server',
      campus: 'Talisay',
      location: 'Server Room A',
      reportedBy: 'Mr. Gabriel Ramos',
      dateReported: '2026-10-18',
      issue: 'Power Supply Unit #2 redundant failure alert on iDRAC interface.',
      urgency: 'Critical',
      column: 'Waiting for parts',
      assignedTo: 'Dell Philippines Enterprise Support',
      contractorType: 'Outside Contractor',
      estimatedCost: 18500,
    },
    {
      id: 'rep-4',
      ticketNo: 'WO-2026-0044',
      assetId: activeAssets[4]?.id || 'ast-5',
      assetNo: activeAssets[4]?.assetNo || 'CHMSU-LB-2022-0304',
      assetName: 'Olympus Microscope CX23',
      campus: 'Talisay',
      location: 'Bio Science Lab 2',
      reportedBy: 'Prof. Carlos Tan',
      dateReported: '2026-10-23',
      issue: 'Coarse adjustment knob slipping on Z-axis; stage will not maintain focal plane.',
      urgency: 'Medium',
      column: 'New',
    },
    {
      id: 'rep-5',
      ticketNo: 'WO-2026-0045',
      assetId: activeAssets[5]?.id || 'ast-6',
      assetNo: activeAssets[5]?.assetNo || 'CHMSU-IT-2022-0789',
      assetName: 'Cisco Catalyst 2960-X Switch',
      campus: 'Talisay',
      location: 'Engineering Complex Lab 102',
      reportedBy: 'Engr. Ricardo Salazar',
      dateReported: '2026-10-19',
      issue: 'Ports 12-16 show solid amber PoE fault; access point offline.',
      urgency: 'High',
      column: 'Assigned',
      assignedTo: 'Engr. R. Salazar',
      contractorType: 'Internal Technician',
      estimatedCost: 3200,
    },
    {
      id: 'rep-6',
      ticketNo: 'WO-2026-0046',
      assetId: activeAssets[6]?.id || 'ast-7',
      assetNo: activeAssets[6]?.assetNo || 'CHMSU-VH-2020-0012',
      assetName: 'Toyota HiAce Commuter Van (SGS-482)',
      campus: 'Talisay',
      location: 'Motorpool Depot',
      reportedBy: 'Mr. Roland Alcantara',
      dateReported: '2026-10-15',
      issue: 'Front brake rotor vibration and grinding noise during deceleration.',
      urgency: 'Critical',
      column: 'Waiting for parts',
      assignedTo: 'Toyota Bacolod City Dealership',
      contractorType: 'Outside Contractor',
      estimatedCost: 14200,
    },
    {
      id: 'rep-7',
      ticketNo: 'WO-2026-0047',
      assetId: activeAssets[7]?.id || 'ast-8',
      assetNo: activeAssets[7]?.assetNo || 'CHMSU-OF-2021-0419',
      assetName: 'Ricoh Aficio MP 2001L Copier',
      campus: 'Talisay',
      location: 'Administration Main Rm 101',
      reportedBy: 'Dean Teresa Magbanua',
      dateReported: '2026-10-24',
      issue: 'Paper jam error code SC-542 recurring; fuser roller heating cycle failure.',
      urgency: 'Medium',
      column: 'New',
    },
    {
      id: 'rep-8',
      ticketNo: 'WO-2026-0048',
      assetId: activeAssets[8]?.id || 'ast-9',
      assetNo: activeAssets[8]?.assetNo || 'CHMSU-AV-2023-0118',
      assetName: 'Yamaha StagePas 600BT Sound System',
      campus: 'Talisay',
      location: 'Gymnasium Audio Booth',
      reportedBy: 'Mr. Eduardo Tolentino',
      dateReported: '2026-10-16',
      issue: 'Channel 3 XLR input buzzing loud interference.',
      urgency: 'Low',
      column: 'Being repaired',
      assignedTo: 'Tech J. Dela Cruz',
      contractorType: 'Internal Technician',
      estimatedCost: 800,
    },
    {
      id: 'rep-9',
      ticketNo: 'WO-2026-0049',
      assetId: activeAssets[9]?.id || 'ast-10',
      assetNo: activeAssets[9]?.assetNo || 'CHMSU-IT-2021-0811',
      assetName: 'Lenovo ThinkCentre Neo 50s Desktop',
      campus: 'Talisay',
      location: 'Computer Studies Lab',
      reportedBy: 'Mr. Arvin Gomez',
      dateReported: '2026-10-22',
      issue: 'Blue Screen of Death (KERNEL_DATA_INPAGE_ERROR) on startup.',
      urgency: 'Medium',
      column: 'Being repaired',
      assignedTo: 'Tech R. Villar',
      contractorType: 'Internal Technician',
      estimatedCost: 2400,
    },
    {
      id: 'rep-10',
      ticketNo: 'WO-2026-0050',
      assetId: activeAssets[10]?.id || 'ast-11',
      assetNo: activeAssets[10]?.assetNo || 'CHMSU-LB-2020-0902',
      assetName: 'Autoclave Steam Sterilizer 50L',
      campus: 'Talisay',
      location: 'Science Testing Rm 1',
      reportedBy: 'Mr. Pedro Morales',
      dateReported: '2026-10-14',
      issue: 'Pressure relief valve seal gasket weeping steam at 15 psi.',
      urgency: 'High',
      column: 'Waiting for parts',
      assignedTo: 'Biomedical Instruments Corp',
      contractorType: 'Outside Contractor',
      estimatedCost: 6500,
    },
    {
      id: 'rep-11',
      ticketNo: 'WO-2026-0038',
      assetId: activeAssets[11]?.id || 'ast-12',
      assetNo: activeAssets[11]?.assetNo || 'CHMSU-IT-2023-0551',
      assetName: 'HP ProDesk 400 G7 Desktop',
      campus: 'Talisay',
      location: 'Registrar Front Desk',
      reportedBy: 'Ms. Shirley Banzon',
      dateReported: '2026-10-08',
      issue: 'No video output to display monitor.',
      urgency: 'High',
      column: 'Done',
      assignedTo: 'Tech R. Villar',
      contractorType: 'Internal Technician',
      estimatedCost: 1200,
      actualCost: 1200,
      completionDate: '2026-10-12',
      notes: 'Reseated RAM modules and cleaned gold pins. Display output normal.',
    },
    {
      id: 'rep-12',
      ticketNo: 'WO-2026-0039',
      assetId: activeAssets[12]?.id || 'ast-13',
      assetNo: activeAssets[12]?.assetNo || 'CHMSU-FN-2022-0199',
      assetName: 'Executive Double Pedestal Desk',
      campus: 'Talisay',
      location: 'Administration Wing Rm 201',
      reportedBy: 'Ms. Ana Lopez',
      dateReported: '2026-10-09',
      issue: 'Center drawer lock mechanism jammed shut with records inside.',
      urgency: 'Medium',
      column: 'Done',
      assignedTo: 'Maintenance Staff N. Soriano',
      contractorType: 'Internal Technician',
      estimatedCost: 350,
      actualCost: 300,
      completionDate: '2026-10-11',
      notes: 'Lock cylinder tumblers lubricated and key re-cut.',
    },
    {
      id: 'rep-13',
      ticketNo: 'WO-2026-0040',
      assetId: activeAssets[13]?.id || 'ast-14',
      assetNo: activeAssets[13]?.assetNo || 'CHMSU-AV-2021-0082',
      assetName: 'ViewSonic Interactive Flat Panel 75"',
      campus: 'Talisay',
      location: 'Conference Hall A',
      reportedBy: 'Dr. Carmelo Perez',
      dateReported: '2026-10-05',
      issue: 'Touchscreen calibration drift of approximately 4 inches to bottom left.',
      urgency: 'Medium',
      column: 'Done',
      assignedTo: 'ViewSonic PH Authorized Service',
      contractorType: 'Outside Contractor',
      estimatedCost: 5500,
      actualCost: 4800,
      completionDate: '2026-10-10',
      notes: 'Firmware upgraded to v3.2.1 and 16-point IR touch sensor grid recalibrated.',
    },
    {
      id: 'rep-14',
      ticketNo: 'WO-2026-0051',
      assetId: activeAssets[14]?.id || 'ast-15',
      assetNo: activeAssets[14]?.assetNo || 'CHMSU-SP-2022-0041',
      assetName: 'Gymnasium Olympic Barbell Weight Set',
      campus: 'Talisay',
      location: 'Gymnasium',
      reportedBy: 'Mr. Eduardo Tolentino',
      dateReported: '2026-10-24',
      issue: 'Knurled 20kg bar collar sleeve rotation stuck.',
      urgency: 'Low',
      column: 'New',
    },
    {
      id: 'rep-15',
      ticketNo: 'WO-2026-0052',
      assetId: activeAssets[15]?.id || 'ast-16',
      assetNo: activeAssets[15]?.assetNo || 'CHMSU-IT-2022-0994',
      assetName: 'APC Smart-UPS 3000VA LCD',
      campus: 'Talisay',
      location: 'Server Room A',
      reportedBy: 'Mr. Francis Mendoza',
      dateReported: '2026-10-25',
      issue: 'Audible constant beep and "Replace Battery" LED indicator illuminated.',
      urgency: 'High',
      column: 'New',
    },
  ];

  // Buying & Receiving (Procurement Orders)
  const sampleProcurementOrders: ProcurementOrder[] = [
    {
      id: 'po-1',
      poNumber: 'PO-2026-0814',
      itemDescription: 'Epson EB-X51 XGA 3LCD Projector (Qty: 2)',
      category: 'Audio-Visual',
      quantity: 2,
      unitCost: 28000,
      totalCost: 56000,
      supplier: 'Columbia Computer Center Bacolod',
      orderDate: '2026-10-14',
      expectedDate: '2026-10-28',
      status: 'Waiting for delivery',
      campus: 'Talisay',
      department: 'College of Engineering',
      requisitionRef: 'REQ-0123',
    },
    {
      id: 'po-2',
      poNumber: 'PO-2026-0815',
      itemDescription: 'Steel Frame Student Armchairs (Set of 60)',
      category: 'Furniture and Fixtures',
      quantity: 60,
      unitCost: 1850,
      totalCost: 111000,
      supplier: 'Negros Office & School Furniture Mfg.',
      orderDate: '2026-10-18',
      expectedDate: '2026-11-05',
      status: 'To buy',
      campus: 'Talisay',
      department: 'Technology Center',
      requisitionRef: 'REQ-0118',
    },
    {
      id: 'po-3',
      poNumber: 'PO-2026-0792',
      itemDescription: 'Dell OptiPlex 7000 Tower Core i7 Workstations (Qty: 5)',
      category: 'IT Equipment',
      quantity: 5,
      unitCost: 49000,
      totalCost: 245000,
      supplier: 'Micro-D International Bacolod',
      orderDate: '2026-10-02',
      expectedDate: '2026-10-20',
      deliveryDate: '2026-10-24',
      status: 'Received',
      campus: 'Talisay',
      department: 'Computer Engineering',
      requisitionRef: 'REQ-0118',
    },
    {
      id: 'po-4',
      poNumber: 'PO-2026-0801',
      itemDescription: 'Olympus Binocular Microscopes CX23 (Qty: 4)',
      category: 'Laboratory Equipment',
      quantity: 4,
      unitCost: 35000,
      totalCost: 140000,
      supplier: 'Scientific Supplies & Instruments Corp.',
      orderDate: '2026-10-08',
      expectedDate: '2026-10-26',
      status: 'Waiting for delivery',
      campus: 'Talisay',
      department: 'Science Laboratory Wing',
      requisitionRef: 'REQ-0109',
    },
  ];

  // 10 Initial Activity Log Entries
  const activityLogs: ActivityLogEntry[] = [
    { id: 'log-1', timestamp: '2026-10-26 08:30:12', user: 'Engr. Danielle Santos', action: 'System Sync', details: 'Automated morning asset inventory and ledger synchronization across Talisay Campus executed successfully.', campus: 'Talisay' },
    { id: 'log-2', timestamp: '2026-10-25 16:42:05', user: 'Prof. Maria Sison', action: 'Created Requisition', details: 'Requisition REQ-0123 submitted for 2 units Epson EB-X51 Projectors (PHP 56,000.00).', campus: 'Talisay' },
    { id: 'log-3', timestamp: '2026-10-25 14:15:33', user: 'Engr. Jeffrey Montelibano', action: 'Updated Repair Status', details: 'Repair ticket WO-2026-0043 (Dell PowerEdge R740) moved to Waiting for parts column.', campus: 'Talisay' },
    { id: 'log-4', timestamp: '2026-10-24 11:20:19', user: 'Mr. Roland Alcantara', action: 'Received Procurement Order', details: 'PO-2026-0792 marked Received. Inspection passed QA check for 5 Dell OptiPlex workstations.', campus: 'Talisay' },
    { id: 'log-5', timestamp: '2026-10-24 09:05:44', user: 'Dean Roberto Villanueva', action: 'Approved Requisition', details: 'Requisition REQ-0115 (Cisco Catalyst switch) endorsed to Supply & Property Office.', campus: 'Talisay' },
    { id: 'log-6', timestamp: '2026-10-23 15:30:00', user: 'Dean Teresa Magbanua', action: 'Reported Defect', details: 'Maintenance work order WO-2026-0047 filed for Ricoh Copier fuser failure in Administration Main Rm 101.', campus: 'Talisay' },
    { id: 'log-7', timestamp: '2026-10-22 17:10:25', user: 'Mr. Arvin Gomez', action: 'Hardware Spec Update', details: 'Updated RAM configuration and OS inventory record for 12 computer lab workstations.', campus: 'Talisay' },
    { id: 'log-8', timestamp: '2026-10-21 13:45:12', user: 'Ms. Shirley Banzon', action: 'Audit Check Completed', details: 'Completed physical verification batch run on 200 sample property tags. 6 minor room notes filed.', campus: 'Talisay' },
    { id: 'log-9', timestamp: '2026-10-20 10:18:40', user: 'Engr. Danielle Santos', action: 'Asset Decommission', details: 'Retirement resolution INV-DISP-2026-022 registered for vehicle Toyota HiAce van.', campus: 'Talisay' },
    { id: 'log-10', timestamp: '2026-10-19 08:55:02', user: 'Mr. Roland Alcantara', action: 'Room Assignment Fixed', details: 'Updated room assignment for FA-2023-0104 to Engineering Complex Computer Lab 1.', campus: 'Talisay' },
  ];

  return {
    activeAssets,
    retiredAssets,
    softwareLicenses,
    informationSystems,
    campusNetworks,
    itSpending,
    sampleUsers,
    sampleRequests,
    sampleRepairTickets,
    sampleProcurementOrders,
    activityLogs,
  };
}
