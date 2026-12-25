import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  BookableService,
  BookingRecord,
  DataDictionaryEntry,
} from './src/types/booking';
import {
  auditPracticeRows,
  parseCsvRecords,
  parsePracticeCsv,
  sanitizePlainText,
  validateBookingInput,
} from './src/utils/validation';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_ORIGINAL_DIR = path.resolve(__dirname, 'data', 'original');
const PRACTICE_CSV_PATH = path.resolve(DATA_ORIGINAL_DIR, 'practice-data.csv');
const DICTIONARY_CSV_PATH = path.resolve(DATA_ORIGINAL_DIR, 'data-dictionary.csv');

const SERVICE_META: Record<
  string,
  { category: string; summary: string; included: string[]; offsetsHours: number[] }
> = {
  'SRV-001': {
    category: 'Interior Care',
    summary: 'Room-by-room deep cleaning using low-residue synthetic checklist items.',
    included: ['Kitchen & bath sanitization', 'Baseboards & fixtures', 'Floor vacuum and damp mop'],
    offsetsHours: [3, 24, 48],
  },
  'SRV-002': {
    category: 'HVAC & Air',
    summary: 'Preventive seasonal tune-up to verify airflow, coil condition, and controls.',
    included: ['Filter inspection', 'Thermostat calibration', 'Condensate line flush'],
    offsetsHours: [4, 26],
  },
  'SRV-003': {
    category: 'Plumbing',
    summary: 'Diagnostic leak check covering exposed supply lines, valves, and traps.',
    included: ['Pressure test check', 'Under-sink valve audit', 'Drain flow verification'],
    offsetsHours: [2, 20, 44],
  },
  'SRV-004': {
    category: 'Electrical',
    summary: 'Visual panel and outlet safety review aligned with residential checklists.',
    included: ['GFCI/AFCI trip test', 'Breaker labeling review', 'Visible load balance check'],
    offsetsHours: [3, 25],
  },
  'SRV-005': {
    category: 'Interior Care',
    summary: 'Hot-water extraction carpet refresh for high-traffic rooms and hallways.',
    included: ['Pre-spot treatment', 'Low-moisture steam pass', 'Grooming & dry-time guide'],
    offsetsHours: [3, 27],
  },
  'SRV-006': {
    category: 'HVAC & Air',
    summary: 'Guided installation and schedule setup for a smart thermostat unit.',
    included: ['Wiring compatibility check', 'Device mounting', 'App schedule walkthrough'],
    offsetsHours: [2, 22],
  },
  'SRV-007': {
    category: 'Maintenance',
    summary: 'Functional inspection of major kitchen appliances and door seals.',
    included: ['Temperature accuracy check', 'Gasket & hinge review', 'Drain & filter clear'],
    offsetsHours: [2, 24],
  },
  'SRV-009': {
    category: 'Exterior Care',
    summary: 'Debris removal and downspout flow verification for residential gutters.',
    included: ['Leaf & silt removal', 'Downspout water test', 'Bracket visual check'],
    offsetsHours: [4, 28],
  },
  'SRV-010': {
    category: 'HVAC & Air',
    summary: 'Negative-pressure supply and return duct cleaning for improved circulation.',
    included: ['Register brushing', 'HEPA debris capture', 'Plenum visual report'],
    offsetsHours: [5, 29],
  },
  'SRV-011': {
    category: 'Maintenance',
    summary: 'Cylinder rekeying and latch alignment for exterior entry doors.',
    included: ['Cylinder pin reset', 'Two test keys cut', 'Strike plate adjustment'],
    offsetsHours: [3, 21],
  },
  'SRV-012': {
    category: 'HVAC & Air',
    summary: 'Full dryer exhaust run cleaning from laundry wall port to exterior cap.',
    included: ['Lint auger sweep', 'Airflow velocity check', 'Damper flap check'],
    offsetsHours: [2, 24],
  },
  'SRV-013': {
    category: 'Plumbing',
    summary: 'Tank sediment flush and anode rod visual check for hot-water longevity.',
    included: ['Tank drain & flush', 'TPR valve test', 'Temperature set check'],
    offsetsHours: [3, 26],
  },
  'SRV-014': {
    category: 'Exterior Care',
    summary: 'Deionized water rinse for accessible rooftop solar arrays.',
    included: ['Soft-bristle panel wash', 'Frame debris sweep', 'Visual micro-crack note'],
    offsetsHours: [4, 28],
  },
  'SRV-016': {
    category: 'Exterior Care',
    summary: 'Non-invasive roof shingle, flashing, and vent boot condition check.',
    included: ['Ridge cap review', 'Flashing seal check', 'Summary photo checklist'],
    offsetsHours: [4, 24],
  },
  'SRV-017': {
    category: 'Maintenance',
    summary: 'Perimeter inspection to locate moisture and potential entry gaps.',
    included: ['Foundation gap scan', 'Weatherstripping review', 'Prevention checklist'],
    offsetsHours: [3, 22],
  },
  'SRV-018': {
    category: 'Maintenance',
    summary: 'Roller, track, and spring balance lubrication for quiet door operation.',
    included: ['Track alignment check', 'Safety sensor test', 'Non-drip silicone lube'],
    offsetsHours: [2, 24],
  },
  'SRV-023': {
    category: 'Exterior Care',
    summary: 'Routine creosote sweep and firebox damper inspection for wood flues.',
    included: ['Flue brushing', 'Damper seal check', 'Cap stability note'],
    offsetsHours: [4, 26],
  },
  'SRV-024': {
    category: 'Electrical',
    summary: 'Functional button and expiration check for smoke and CO alarm units.',
    included: ['Alarm sensor test', 'Manufacture date audit', 'Battery swap check'],
    offsetsHours: [2, 18],
  },
};

function addHoursIsoLocal(isoSlot: string, hoursToAdd: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(isoSlot);
  if (!m) return isoSlot;
  const dt = new Date(
    Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5])),
  );
  dt.setUTCHours(dt.getUTCHours() + hoursToAdd);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}T${pad(dt.getUTCHours())}:${pad(dt.getUTCMinutes())}`;
}

function loadDictionary(): DataDictionaryEntry[] {
  const raw = fs.readFileSync(DICTIONARY_CSV_PATH, 'utf8');
  const table = parseCsvRecords(raw);
  if (table.length < 2) return [];
  const header = table[0].map((h) => h.trim());
  const getCol = (cols: string[], key: string) => {
    const idx = header.indexOf(key);
    return idx >= 0 ? (cols[idx] ?? '').trim() : '';
  };
  return table.slice(1).map((cols) => ({
    field_name: getCol(cols, 'field_name'),
    data_type: getCol(cols, 'data_type'),
    unit: getCol(cols, 'unit'),
    required: getCol(cols, 'required'),
    constraints: getCol(cols, 'constraints'),
    description: getCol(cols, 'description'),
    source_note: getCol(cols, 'source_note'),
  }));
}

function loadAuditedData() {
  const raw = fs.readFileSync(PRACTICE_CSV_PATH, 'utf8');
  const parsed = parsePracticeCsv(raw);
  const audited = auditPracticeRows(parsed);
  const validServices: BookableService[] = audited
    .filter((row) => row.qaStatus === 'VALID')
    .map((row) => {
      const meta = SERVICE_META[row.service_id] ?? {
        category: 'General Service',
        summary: 'Synthetic practice service item for sandbox booking verification.',
        included: ['Standard synthetic checklist', 'Completion confirmation'],
        offsetsHours: [3, 24],
      };
      return {
        service_id: row.service_id,
        name: row.name,
        duration_min: Number(row.duration_min),
        price: Number(row.price),
        available_slot: row.available_slot,
        alternate_slots: meta.offsetsHours.map((h) =>
          addHoursIsoLocal(row.available_slot, h),
        ),
        category: meta.category,
        summary: meta.summary,
        included: meta.included,
        dataOrigin: 'SYNTHETIC',
      };
    });

  return {
    audited,
    validServices,
    dictionary: loadDictionary(),
  };
}

// In-memory synthetic sandbox bookings (never persists real personal data)
const sandboxBookings: BookingRecord[] = [];
const reservedSlotKeys = new Set<string>();

function isAllowedOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true; // Same-origin or curl/non-browser request
  const configured = process.env.ALLOWED_ORIGIN || process.env.APP_URL || '';

  try {
    const requestedOrigin = new URL(origin).origin;
    const requestOrigin = new URL(`${req.protocol}://${req.get('host')}`).origin;

    // Allow same-origin browser requests.
    if (requestedOrigin === requestOrigin) return true;

    // Reverse-proxy deployments must configure their exact public origin.
    // Do not trust client-supplied X-Forwarded-Host values as an allowlist.
    if (configured && requestedOrigin === new URL(configured).origin) return true;
  } catch {
    return false;
  }

  // Do not implicitly trust every localhost origin; only same-origin or
  // explicitly configured origins are accepted.
  return false;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  // Security headers (no X-Frame-Options so AI Studio preview iframe works)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()',
    );
    next();
  });

  app.use(express.json({ limit: '16kb' }));

  // Controlled local-origin CORS guard for /api routes
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    if (!isAllowedOrigin(req)) {
      res.status(403).json({
        error: 'ORIGIN_NOT_ALLOWED',
        message: 'Cross-origin request rejected by sandbox policy.',
      });
      return;
    }
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  const handleSimulation = async (
    req: Request,
    res: Response,
  ): Promise<boolean> => {
    const mode = sanitizePlainText(String(req.query.simulate ?? 'none'), 32);
    if (mode === '500') {
      res.status(500).json({
        error: 'SIMULATED_SERVER_ERROR',
        message:
          'The sandbox service encountered a simulated internal error. No changes were saved.',
      });
      return true;
    }
    if (mode === '404') {
      res.status(404).json({
        error: 'SIMULATED_NOT_FOUND',
        message: 'The requested sandbox resource could not be found.',
      });
      return true;
    }
    if (mode === 'timeout') {
      await new Promise((resolve) => setTimeout(resolve, 6000));
      if (!res.headersSent) {
        res.status(504).json({
          error: 'SIMULATED_TIMEOUT',
          message: 'The sandbox request timed out before completing.',
        });
      }
      return true;
    }
    if (mode === 'invalid-schema') {
      res.status(200).json({ unexpectedPayload: true, items: 'corrupted' });
      return true;
    }
    if (mode === 'empty') {
      res.status(200).json({
        services: [],
        totalValid: 0,
        flaggedExcluded: 0,
        simulated: true,
      });
      return true;
    }
    return false;
  };

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      environment: 'local-sandbox',
      dataOrigin: 'SYNTHETIC',
    });
  });

  app.get('/api/services', async (req: Request, res: Response) => {
    if (await handleSimulation(req, res)) return;

    const { audited, validServices } = loadAuditedData();
    const flaggedExcluded = audited.filter((r) => r.qaStatus === 'FLAGGED').length;

    const hydrated = validServices.map((svc) => ({
      ...svc,
      alternate_slots: svc.alternate_slots.filter(
        (slot) => !reservedSlotKeys.has(`${svc.service_id}::${slot}`),
      ),
      primary_slot_reserved: reservedSlotKeys.has(
        `${svc.service_id}::${svc.available_slot}`,
      ),
    }));

    res.json({
      services: hydrated,
      totalValid: validServices.length,
      flaggedExcluded,
      sourceNotice:
        'All 24 practice rows are SYNTHETIC baseline data preserved read-only in data/original/.',
    });
  });

  app.get('/api/services/:serviceId', async (req: Request, res: Response) => {
    if (await handleSimulation(req, res)) return;

    const serviceId = sanitizePlainText(String(req.params.serviceId), 20);
    if (!/^SRV-\d{3}$/.test(serviceId)) {
      res.status(400).json({
        error: 'INVALID_SERVICE_ID',
        message: 'Service identifier must match format SRV-000.',
      });
      return;
    }

    const { validServices } = loadAuditedData();
    const found = validServices.find((s) => s.service_id === serviceId);
    if (!found) {
      res.status(404).json({
        error: 'SERVICE_NOT_FOUND',
        message: 'The requested service is unavailable or flagged during validation.',
      });
      return;
    }

    res.json({ service: found });
  });

  app.get('/api/data-audit', (_req: Request, res: Response) => {
    const { audited, dictionary } = loadAuditedData();
    const validCount = audited.filter((r) => r.qaStatus === 'VALID').length;
    const flaggedCount = audited.filter((r) => r.qaStatus === 'FLAGGED').length;
    const duplicateIdCount = audited.filter((r) =>
      r.issues.some((i) => i.code === 'DUPLICATE_ID'),
    ).length;
    const missingValueCount = audited.filter((r) =>
      r.issues.some((i) => i.code === 'MISSING'),
    ).length;
    const constraintViolationCount = audited.filter((r) =>
      r.issues.some(
        (i) =>
          i.code === 'OUT_OF_RANGE' ||
          i.code === 'INVALID_FORMAT' ||
          i.code === 'INVALID_TYPE',
      ),
    ).length;

    res.json({
      totalRows: audited.length,
      validCount,
      flaggedCount,
      duplicateIdCount,
      missingValueCount,
      constraintViolationCount,
      dictionary,
      rows: audited,
      sourceNotice:
        'Workspace did not include original CSV attachments. SYNTHETIC baseline files were placed in data/original/ and preserved read-only.',
    });
  });

  app.get('/api/bookings', (_req: Request, res: Response) => {
    res.json({
      bookings: sandboxBookings.slice(0, 20),
      dataOrigin: 'SYNTHETIC',
    });
  });

  app.post('/api/bookings', async (req: Request, res: Response) => {
    const simulateMode = sanitizePlainText(
      String(req.query.simulate ?? 'none'),
      32,
    );
    if (simulateMode === 'unavailable-slot') {
      res.status(409).json({
        error: 'SLOT_UNAVAILABLE',
        message:
          'The selected booking slot is no longer available. Please choose another time slot and try again.',
      });
      return;
    }
    if (await handleSimulation(req, res)) return;

    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'Booking request body must be a valid JSON object.',
      });
      return;
    }

    const { validServices } = loadAuditedData();
    const rawId = sanitizePlainText(String(req.body.service_id ?? ''), 20);
    const service = validServices.find((s) => s.service_id === rawId);
    const allowedSlots = service
      ? [service.available_slot, ...service.alternate_slots]
      : undefined;

    const validation = validateBookingInput(
      {
        service_id: String(req.body.service_id ?? ''),
        selected_slot: String(req.body.selected_slot ?? ''),
        customer_name: String(req.body.customer_name ?? ''),
        customer_email: String(req.body.customer_email ?? ''),
        customer_phone: String(req.body.customer_phone ?? ''),
        notes: String(req.body.notes ?? ''),
        confirm_synthetic: Boolean(req.body.confirm_synthetic),
      },
      allowedSlots,
    );

    if (!service) {
      res.status(404).json({
        error: 'SERVICE_NOT_FOUND',
        message: 'Selected service does not exist or failed data validation.',
      });
      return;
    }

    if (!validation.valid) {
      res.status(400).json({
        error: 'VALIDATION_FAILED',
        message: 'Please correct the highlighted booking fields.',
        fieldErrors: validation.errors,
      });
      return;
    }

    const slotKey = `${service.service_id}::${validation.sanitized.selected_slot}`;
    if (reservedSlotKeys.has(slotKey)) {
      res.status(409).json({
        error: 'SLOT_UNAVAILABLE',
        message:
          'That slot was already booked in this sandbox session. Select a different time slot.',
      });
      return;
    }

    const record: BookingRecord = {
      booking_id: `SBX-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      service_id: service.service_id,
      service_name: service.name,
      duration_min: service.duration_min,
      price: service.price,
      selected_slot: validation.sanitized.selected_slot,
      customer_name: validation.sanitized.customer_name,
      customer_email: validation.sanitized.customer_email,
      customer_phone: validation.sanitized.customer_phone,
      notes: validation.sanitized.notes,
      created_at: new Date().toISOString(),
      status: 'CONFIRMED',
      dataOrigin: 'SYNTHETIC',
    };

    reservedSlotKeys.add(slotKey);
    sandboxBookings.unshift(record);
    if (sandboxBookings.length > 50) {
      sandboxBookings.pop();
    }

    res.status(201).json({ booking: record });
  });

  // Safe error handler for malformed JSON or unexpected errors (no stack leaks)
  app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({
        error: 'MALFORMED_JSON',
        message: 'Request payload could not be parsed as JSON.',
      });
      return;
    }
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'An unexpected sandbox error occurred.',
    });
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'NOT_FOUND', message: 'API route not found.' });
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SlotVerify sandbox listening on http://localhost:${PORT}`);
  });
}

startServer().catch(() => {
  console.error('Failed to start SlotVerify sandbox server.');
  process.exit(1);
});
