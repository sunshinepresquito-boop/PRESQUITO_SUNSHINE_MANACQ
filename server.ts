import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import QRCode from 'qrcode';

const CHMSU_WORKFLOW_SUMMARY = [
  { id: 'w1', name: 'Request an Item (Requisition)', numberPrefix: 'REQ-2026' },
  { id: 'w2', name: 'Buying and Receiving (Acquisition)', numberPrefix: 'PO-2026' },
  { id: 'w3', name: 'Transfer or Change of Custodian / Location', numberPrefix: 'TRF-2026' },
  { id: 'w4', name: 'Report a Problem and Repair (Maintenance)', numberPrefix: 'TKT-2026' },
  { id: 'w5', name: 'Retire an Item (Disposal)', numberPrefix: 'IIRUP-2026' },
  { id: 'w6', name: 'Physical Count and Data Check', numberPrefix: 'CNT-2026' },
];

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Load Firebase projectId safely from firebase-applet-config.json
interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseAppletConfig;
    }
  } catch (err) {
    console.warn('Could not read firebase-applet-config.json:', err);
  }
  return {};
}

const firebaseCfg = loadFirebaseConfig();
const FIREBASE_PROJECT_ID = firebaseCfg.projectId || '';
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const BOOTSTRAPPED_ADMIN_EMAIL = 'byyybobby3@gmail.com';

// Cached Google public signing certificates for Firebase ID token verification
let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (Object.keys(cachedCerts).length > 0 && now < certsExpiresAt) {
    return cachedCerts;
  }

  const resp = await fetch(GOOGLE_CERTS_URL);
  if (!resp.ok) {
    throw new Error(`Failed to fetch Firebase public certificates (${resp.status})`);
  }

  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;

  cachedCerts = (await resp.json()) as Record<string, string>;
  certsExpiresAt = now + Math.max(60_000, maxAgeMs);
  return cachedCerts;
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  name: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

interface AuthenticatedRequest extends Request {
  user?: VerifiedFirebaseUser;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  return JSON.parse(Buffer.from(padded, 'base64').toString('utf8')) as T;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser> {
  if (!FIREBASE_PROJECT_ID) {
    throw new Error('Firebase projectId is not configured on the server.');
  }

  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed token.');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
    name?: string;
  }>(payloadB64);

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token header.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Token expired.');
  }
  if (payload.aud !== FIREBASE_PROJECT_ID) {
    throw new Error('Token audience mismatch.');
  }
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) {
    throw new Error('Token issuer mismatch.');
  }
  if (!payload.sub || typeof payload.sub !== 'string') {
    throw new Error('Token subject missing.');
  }

  const certs = await getFirebasePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error('Unknown signing key.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const normalizedSig = signatureB64.replace(/-/g, '+').replace(/_/g, '/');
  const sigBuf = Buffer.from(normalizedSig, 'base64');
  const isValid = verifier.verify(certPem, sigBuf);
  if (!isValid) {
    throw new Error('Invalid token signature.');
  }

  const email = (payload.email || '').toLowerCase();
  const emailVerified = Boolean(payload.email_verified);

  return {
    uid: payload.sub,
    email,
    name: payload.name || email.split('@')[0] || 'CHMSU Staff',
    emailVerified,
    isAdmin: emailVerified && email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase(),
  };
}

async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 8192) {
    res.status(401).json({ error: 'Invalid authorization token.' });
    return;
  }

  try {
    req.user = await verifyFirebaseIdToken(token);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

// Neutralize CSV formula injection (=, +, -, @, tab, CR) and escape RFC-4180 quotes
function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const trimmed = raw.replace(/\r?\n/g, ' ').slice(0, 500);
  const safe = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${safe.replace(/"/g, '""')}"`;
}

interface DepreciationInputAsset {
  id: string;
  assetNo: string;
  name: string;
  category: string;
  cost: number;
  inServiceDate: string;
  usefulLifeYears: number;
  status: string;
}

function computeStraightLineDepreciation(
  assets: DepreciationInputAsset[],
  residualPercent: number,
  approachingDays: number
) {
  const safeResidual = Math.min(50, Math.max(0, Number(residualPercent) || 5));
  const safeApproaching = Math.min(1000, Math.max(1, Number(approachingDays) || 180));
  const today = new Date();

  let totalAcquisitionCost = 0;
  let totalBookValue = 0;
  let totalAccumulatedDepreciation = 0;
  let nearingEndOfLifeCount = 0;
  let underRepairCount = 0;
  const byCategory: Record<string, { count: number; cost: number; bookValue: number }> = {};

  for (const item of assets) {
    const cost = Math.max(0, Number(item.cost) || 0);
    const lifeYears = Math.max(1, Number(item.usefulLifeYears) || 5);
    const inService = new Date(item.inServiceDate || today.toISOString());
    const elapsedDays = Math.max(0, (today.getTime() - inService.getTime()) / (1000 * 60 * 60 * 24));
    const yearsElapsed = Math.min(lifeYears, elapsedDays / 365.25);

    const residualValue = cost * (safeResidual / 100);
    const depreciableBase = Math.max(0, cost - residualValue);
    const accumulatedDep = depreciableBase * (yearsElapsed / lifeYears);
    const bookValue = Math.max(residualValue, cost - accumulatedDep);

    const remainingDays = Math.round(lifeYears * 365.25 - elapsedDays);
    if (remainingDays > 0 && remainingDays <= safeApproaching) {
      nearingEndOfLifeCount += 1;
    }
    if (item.status === 'Under repair') {
      underRepairCount += 1;
    }

    totalAcquisitionCost += cost;
    totalBookValue += bookValue;
    totalAccumulatedDepreciation += accumulatedDep;

    const cat = String(item.category || 'Others').slice(0, 64);
    if (!byCategory[cat]) {
      byCategory[cat] = { count: 0, cost: 0, bookValue: 0 };
    }
    byCategory[cat].count += 1;
    byCategory[cat].cost += cost;
    byCategory[cat].bookValue += bookValue;
  }

  return {
    calculatedAt: today.toISOString(),
    standard: 'COA Circular No. 2020-006 (Straight-Line Method)',
    residualPercent: safeResidual,
    approachingDays: safeApproaching,
    totalAssets: assets.length,
    totalAcquisitionCost: Math.round(totalAcquisitionCost * 100) / 100,
    totalBookValue: Math.round(totalBookValue * 100) / 100,
    totalAccumulatedDepreciation: Math.round(totalAccumulatedDepreciation * 100) / 100,
    nearingEndOfLifeCount,
    underRepairCount,
    byCategory,
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Public health check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'CHMSU Asset & IT Resource Management Server',
      campus: 'Talisay',
      timestamp: new Date().toISOString(),
    });
  });

  // Authenticated session verification
  app.get('/api/session', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      authenticated: true,
      user: req.user,
      campus: 'Talisay',
      organization: 'CHMSU',
    });
  });

  // Authenticated canonical workflow state machine configuration
  app.get('/api/workflows', requireFirebaseAuth, (_req, res) => {
    res.json({
      campus: 'Talisay',
      workflows: CHMSU_WORKFLOW_SUMMARY,
    });
  });

  // Authenticated server-side COA Circular 2020-006 depreciation summary
  app.post('/api/reports/depreciation-summary', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body as {
      assets?: DepreciationInputAsset[];
      residualPercent?: number;
      approachingDays?: number;
    };

    if (!Array.isArray(body?.assets) || body.assets.length > 25_000) {
      res.status(400).json({ error: 'Provide an assets array with up to 25,000 items.' });
      return;
    }

    const summary = computeStraightLineDepreciation(
      body.assets,
      body.residualPercent ?? 5,
      body.approachingDays ?? 180
    );

    res.json({
      requestedBy: req.user?.email,
      summary,
    });
  });

  // Authenticated RFC-4180 CSV export with formula-injection neutralization
  app.post('/api/reports/export-csv', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body as {
      filename?: string;
      headers?: string[];
      rows?: unknown[][];
    };

    if (!Array.isArray(body?.headers) || !Array.isArray(body?.rows)) {
      res.status(400).json({ error: 'headers and rows arrays are required.' });
      return;
    }

    if (body.headers.length === 0 || body.headers.length > 40 || body.rows.length > 10_000) {
      res.status(400).json({ error: 'CSV export payload exceeds allowed dimensions.' });
      return;
    }

    const safeFileBase = String(body.filename || 'CHMSU_Asset_Register')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 80);

    const headerLine = body.headers.map(h => sanitizeCsvCell(h)).join(',');
    const dataLines = body.rows.map(row =>
      Array.isArray(row) ? row.slice(0, body.headers!.length).map(cell => sanitizeCsvCell(cell)).join(',') : ''
    );
    const csvContent = [headerLine, ...dataLines].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFileBase}.csv"`);
    res.send(csvContent);
  });

  // Authenticated server-side QR code SVG generation for printable property tags
  app.post('/api/qr/svg', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    const payload = typeof req.body?.payload === 'string' ? req.body.payload.trim() : '';
    if (!payload || payload.length > 1024) {
      res.status(400).json({ error: 'A valid QR payload (1-1024 characters) is required.' });
      return;
    }

    try {
      const svg = await QRCode.toString(payload, {
        type: 'svg',
        margin: 1,
        width: 240,
        errorCorrectionLevel: 'M',
        color: { dark: '#111827', light: '#FFFFFF' },
      });
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.send(svg);
    } catch {
      res.status(500).json({ error: 'Failed to generate QR code.' });
    }
  });

  // Unknown API routes return clean JSON 404
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Mount Vite dev middleware in development or serve built dist/ in production
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { maxAge: '1y', index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CHMSU Full-Stack Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
