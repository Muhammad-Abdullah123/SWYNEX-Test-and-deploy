import type {
  AuditedServiceRow,
  BookableService,
  BookingInput,
  RawServiceRow,
  ServiceIssue,
} from '../types/booking';

const SERVICE_ID_PATTERN = /^SRV-\d{3}$/;
const ISO_SLOT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d()\s-]{7,20}$/;

/**
 * Strips ASCII control characters and trims surrounding whitespace.
 * React escapes rendered text automatically; this additionally normalizes
 * untrusted inputs before validation or API transport.
 */
export function sanitizePlainText(value: unknown, maxLength = 300): string {
  if (typeof value !== 'string') return '';
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 32 && code !== 127) {
      out += value[i];
    } else if (code === 9 || code === 10 || code === 13) {
      out += ' ';
    }
  }
  return out.replace(/[<>]/g, '').trim().slice(0, maxLength);
}

/**
 * Parses a simple RFC-4180 CSV string safely without executing code.
 */
export function parseCsvRecords(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i += 1;
      row.push(field);
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

export function parsePracticeCsv(csvText: string): RawServiceRow[] {
  const table = parseCsvRecords(csvText);
  if (table.length < 2) return [];
  const header = table[0].map((h) => h.trim());
  const idx = {
    service_id: header.indexOf('service_id'),
    name: header.indexOf('name'),
    duration_min: header.indexOf('duration_min'),
    price: header.indexOf('price'),
    available_slot: header.indexOf('available_slot'),
  };

  return table.slice(1).map((cols, index) => ({
    rowNumber: index + 2,
    service_id: (cols[idx.service_id] ?? '').trim(),
    name: (cols[idx.name] ?? '').trim(),
    duration_min: (cols[idx.duration_min] ?? '').trim(),
    price: (cols[idx.price] ?? '').trim(),
    available_slot: (cols[idx.available_slot] ?? '').trim(),
  }));
}

export function isValidIsoSlot(value: string): boolean {
  const match = ISO_SLOT_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);

  if (month < 1 || month > 12) return false;
  if (hour < 0 || hour > 23) return false;
  if (minute < 0 || minute > 59) return false;

  const probe = new Date(Date.UTC(year, month - 1, day, hour, minute));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

/**
 * Validates all 24 raw CSV rows strictly against data-dictionary.csv
 * WITHOUT silently replacing missing or invalid values.
 */
export function auditPracticeRows(rows: RawServiceRow[]): AuditedServiceRow[] {
  const idCounts = new Map<string, number>();
  for (const row of rows) {
    if (row.service_id) {
      idCounts.set(row.service_id, (idCounts.get(row.service_id) ?? 0) + 1);
    }
  }

  return rows.map((row) => {
    const issues: ServiceIssue[] = [];

    // 1. service_id
    if (!row.service_id) {
      issues.push({
        field: 'service_id',
        code: 'MISSING',
        message: 'service_id is required and cannot be empty.',
      });
    } else {
      if (!SERVICE_ID_PATTERN.test(row.service_id)) {
        issues.push({
          field: 'service_id',
          code: 'INVALID_FORMAT',
          message: 'service_id must match format SRV-000.',
        });
      }
      if ((idCounts.get(row.service_id) ?? 0) > 1) {
        issues.push({
          field: 'service_id',
          code: 'DUPLICATE_ID',
          message: `Duplicate service_id detected (${row.service_id}).`,
        });
      }
    }

    // 2. name
    if (!row.name) {
      issues.push({
        field: 'name',
        code: 'MISSING',
        message: 'name is required and cannot be empty.',
      });
    } else if (row.name.length < 3 || row.name.length > 80) {
      issues.push({
        field: 'name',
        code: 'OUT_OF_RANGE',
        message: 'name must be between 3 and 80 characters.',
      });
    }

    // 3. duration_min
    if (!row.duration_min) {
      issues.push({
        field: 'duration_min',
        code: 'MISSING',
        message: 'duration_min is required (minutes).',
      });
    } else if (!/^-?\d+$/.test(row.duration_min)) {
      issues.push({
        field: 'duration_min',
        code: 'INVALID_TYPE',
        message: 'duration_min must be an integer value in minutes.',
      });
    } else {
      const duration = Number(row.duration_min);
      if (duration < 15 || duration > 480) {
        issues.push({
          field: 'duration_min',
          code: 'OUT_OF_RANGE',
          message: 'duration_min must be between 15 and 480 minutes.',
        });
      }
    }

    // 4. price
    if (!row.price) {
      issues.push({
        field: 'price',
        code: 'MISSING',
        message: 'price is required (USD).',
      });
    } else {
      const price = Number(row.price);
      if (!Number.isFinite(price)) {
        issues.push({
          field: 'price',
          code: 'INVALID_TYPE',
          message: 'price must be a valid finite number.',
        });
      } else if (price <= 0 || price > 10000) {
        issues.push({
          field: 'price',
          code: 'OUT_OF_RANGE',
          message: 'price must be greater than 0 and at most 10000 USD.',
        });
      }
    }

    // 5. available_slot
    if (!row.available_slot) {
      issues.push({
        field: 'available_slot',
        code: 'MISSING',
        message: 'available_slot is required (YYYY-MM-DDTHH:mm).',
      });
    } else if (!isValidIsoSlot(row.available_slot)) {
      issues.push({
        field: 'available_slot',
        code: 'INVALID_FORMAT',
        message: 'available_slot must be a valid YYYY-MM-DDTHH:mm timestamp.',
      });
    }

    const qaStatus = issues.length === 0 ? 'VALID' : 'FLAGGED';
    const transformationNote =
      qaStatus === 'VALID'
        ? 'Unmodified from original'
        : 'Preserved original value without silent replacement';

    return {
      ...row,
      qaStatus,
      issues,
      transformationNote,
      dataOrigin: 'SYNTHETIC',
    };
  });
}

export type BookingFieldErrors = Partial<Record<keyof BookingInput, string>>;

export function validateBookingInput(
  input: BookingInput,
  availableSlots?: string[],
): { valid: boolean; errors: BookingFieldErrors; sanitized: BookingInput } {
  const sanitized: BookingInput = {
    service_id: sanitizePlainText(input.service_id, 20),
    selected_slot: sanitizePlainText(input.selected_slot, 32),
    customer_name: sanitizePlainText(input.customer_name, 80),
    customer_email: sanitizePlainText(input.customer_email, 120),
    customer_phone: sanitizePlainText(input.customer_phone, 24),
    notes: sanitizePlainText(input.notes, 300),
    confirm_synthetic: Boolean(input.confirm_synthetic),
  };

  const errors: BookingFieldErrors = {};

  if (!sanitized.service_id) {
    errors.service_id = 'Please select a valid service.';
  } else if (!SERVICE_ID_PATTERN.test(sanitized.service_id)) {
    errors.service_id = 'Service identifier format is invalid.';
  }

  if (!sanitized.selected_slot) {
    errors.selected_slot = 'Please choose an available booking time slot.';
  } else if (!isValidIsoSlot(sanitized.selected_slot)) {
    errors.selected_slot = 'Selected time slot format is invalid.';
  } else if (
    Array.isArray(availableSlots) &&
    availableSlots.length > 0 &&
    !availableSlots.includes(sanitized.selected_slot)
  ) {
    errors.selected_slot = 'The selected time slot is no longer available.';
  }

  if (!sanitized.customer_name) {
    errors.customer_name = 'Full name is required (use a synthetic name).';
  } else if (sanitized.customer_name.length < 2) {
    errors.customer_name = 'Full name must be at least 2 characters.';
  }

  if (!sanitized.customer_email) {
    errors.customer_email = 'Email address is required (use a synthetic email).';
  } else if (!EMAIL_PATTERN.test(sanitized.customer_email)) {
    errors.customer_email = 'Enter a valid email address format (e.g. alex@example.test).';
  }

  if (!sanitized.customer_phone) {
    errors.customer_phone = 'Phone number is required (use a synthetic placeholder).';
  } else if (!PHONE_PATTERN.test(sanitized.customer_phone)) {
    errors.customer_phone = 'Enter a valid phone format (7-20 digits or separators).';
  }

  if (!sanitized.confirm_synthetic) {
    errors.confirm_synthetic =
      'Please acknowledge that this sandbox uses synthetic data only.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized,
  };
}

/**
 * Runtime schema validator for /api/services response payloads.
 * Rejects malformed responses before the UI attempts to render them.
 */
export function isValidServicesPayload(payload: unknown): payload is {
  services: BookableService[];
  totalValid: number;
  flaggedExcluded: number;
} {
  if (!payload || typeof payload !== 'object') return false;
  const candidate = payload as Record<string, unknown>;
  if (!Array.isArray(candidate.services)) return false;
  if (typeof candidate.totalValid !== 'number') return false;
  if (typeof candidate.flaggedExcluded !== 'number') return false;

  for (const item of candidate.services) {
    if (!item || typeof item !== 'object') return false;
    const svc = item as Record<string, unknown>;
    if (typeof svc.service_id !== 'string' || !SERVICE_ID_PATTERN.test(svc.service_id)) {
      return false;
    }
    if (typeof svc.name !== 'string' || svc.name.trim().length < 3) {
      return false;
    }
    if (
      typeof svc.duration_min !== 'number' ||
      !Number.isInteger(svc.duration_min) ||
      svc.duration_min < 15
    ) {
      return false;
    }
    if (typeof svc.price !== 'number' || !Number.isFinite(svc.price) || svc.price <= 0) {
      return false;
    }
    if (typeof svc.available_slot !== 'string' || !isValidIsoSlot(svc.available_slot)) {
      return false;
    }
    if (!Array.isArray(svc.alternate_slots)) return false;
  }

  return true;
}

/**
 * Neutralizes spreadsheet formula injection characters before CSV export.
 */
export function escapeCsvCell(raw: string): string {
  const str = String(raw ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  if (neutralized.includes(',') || neutralized.includes('"')) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}
