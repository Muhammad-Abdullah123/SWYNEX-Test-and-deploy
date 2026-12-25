import type {
  ApiErrorState,
  AuditResponse,
  BookableService,
  BookingInput,
  BookingRecord,
  FaultSimulationMode,
} from '../types/booking';
import { isValidServicesPayload } from '../utils/validation';

const DEFAULT_TIMEOUT_MS = 3500;

export class SandboxApiError extends Error {
  public readonly detail: ApiErrorState;

  constructor(detail: ApiErrorState) {
    super(detail.message);
    this.name = 'SandboxApiError';
    this.detail = detail;
  }
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new SandboxApiError({
        code: 'TIMEOUT',
        title: 'Request timed out',
        message:
          'The sandbox API did not respond in time. Please retry or turn off the timeout simulation.',
        retryable: true,
        httpStatus: 504,
      });
    }
    throw new SandboxApiError({
      code: 'NETWORK_ERROR',
      title: 'Network unavailable',
      message:
        'Could not reach the local booking API. Verify the connection or switch off network simulation.',
      retryable: true,
    });
  } finally {
    window.clearTimeout(timer);
  }
}

async function parseErrorResponse(res: Response): Promise<ApiErrorState> {
  let serverMessage = '';
  try {
    const body = (await res.json()) as { message?: unknown };
    if (typeof body.message === 'string' && body.message.trim().length > 0) {
      serverMessage = body.message;
    }
  } catch {
    // Fallback to safe static copy below
  }

  if (res.status === 404) {
    return {
      code: 'NOT_FOUND',
      title: 'Resource not found (404)',
      message:
        serverMessage || 'The requested sandbox service or record was not found.',
      retryable: true,
      httpStatus: 404,
    };
  }
  if (res.status === 409) {
    return {
      code: 'SLOT_UNAVAILABLE',
      title: 'Time slot unavailable (409)',
      message:
        serverMessage ||
        'That booking slot is no longer available. Please choose a different time.',
      retryable: false,
      httpStatus: 409,
    };
  }
  if (res.status >= 500) {
    return {
      code: 'SERVER_ERROR',
      title: `Server error (${res.status})`,
      message:
        serverMessage ||
        'The sandbox server could not complete the request. No booking was created.',
      retryable: true,
      httpStatus: res.status,
    };
  }
  return {
    code: 'REQUEST_FAILED',
    title: `Request rejected (${res.status})`,
    message: serverMessage || 'Please review your inputs and try again.',
    retryable: false,
    httpStatus: res.status,
  };
}

export async function fetchServices(
  simulate: FaultSimulationMode = 'none',
): Promise<{
  services: (BookableService & { primary_slot_reserved?: boolean })[];
  totalValid: number;
  flaggedExcluded: number;
}> {
  if (simulate === 'network') {
    await new Promise((r) => setTimeout(r, 250));
    throw new SandboxApiError({
      code: 'NETWORK_ERROR',
      title: 'Network unavailable',
      message:
        'Simulated offline network failure. No booking request was sent and no confirmation was created.',
      retryable: true,
    });
  }

  const query =
    simulate !== 'none' && simulate !== 'unavailable-slot'
      ? `?simulate=${encodeURIComponent(simulate)}`
      : '';
  const timeoutMs = simulate === 'timeout' ? 1400 : DEFAULT_TIMEOUT_MS;
  const res = await fetchWithTimeout(`/api/services${query}`, {}, timeoutMs);

  if (!res.ok) {
    throw new SandboxApiError(await parseErrorResponse(res));
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new SandboxApiError({
      code: 'INVALID_RESPONSE',
      title: 'Invalid API response',
      message: 'The server returned malformed JSON that could not be safely parsed.',
      retryable: true,
    });
  }

  if (!isValidServicesPayload(data)) {
    throw new SandboxApiError({
      code: 'INVALID_SCHEMA',
      title: 'Invalid response structure',
      message:
        'The API response failed schema validation against the data dictionary and was safely blocked.',
      retryable: true,
    });
  }

  return data;
}

export async function fetchDataAudit(): Promise<AuditResponse> {
  const res = await fetchWithTimeout('/api/data-audit');
  if (!res.ok) {
    throw new SandboxApiError(await parseErrorResponse(res));
  }
  const data = (await res.json()) as AuditResponse;
  if (!Array.isArray(data.rows) || !Array.isArray(data.dictionary)) {
    throw new SandboxApiError({
      code: 'INVALID_SCHEMA',
      title: 'Invalid audit payload',
      message: 'The data audit response did not match the expected structure.',
      retryable: true,
    });
  }
  return data;
}

export async function fetchBookings(): Promise<BookingRecord[]> {
  const res = await fetchWithTimeout('/api/bookings');
  if (!res.ok) {
    throw new SandboxApiError(await parseErrorResponse(res));
  }
  const data = (await res.json()) as { bookings?: unknown };
  if (!Array.isArray(data.bookings)) return [];
  return data.bookings as BookingRecord[];
}

export async function createBooking(
  input: BookingInput,
  simulate: FaultSimulationMode = 'none',
): Promise<BookingRecord> {
  if (simulate === 'network') {
    await new Promise((r) => setTimeout(r, 250));
    throw new SandboxApiError({
      code: 'NETWORK_ERROR',
      title: 'Network unavailable',
      message:
        'Booking could not be submitted while offline. No confirmation was generated.',
      retryable: true,
    });
  }

  const query =
    simulate !== 'none' && simulate !== 'empty'
      ? `?simulate=${encodeURIComponent(simulate)}`
      : '';
  const timeoutMs = simulate === 'timeout' ? 1400 : DEFAULT_TIMEOUT_MS;

  const res = await fetchWithTimeout(
    `/api/bookings${query}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
    timeoutMs,
  );

  if (!res.ok) {
    const detail = await parseErrorResponse(res);
    throw new SandboxApiError(detail);
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new SandboxApiError({
      code: 'INVALID_RESPONSE',
      title: 'Invalid booking response',
      message: 'The server returned unreadable data. Please retry before assuming the slot is booked.',
      retryable: true,
    });
  }

  const candidate = data as { booking?: BookingRecord };
  if (
    !candidate ||
    typeof candidate !== 'object' ||
    !candidate.booking ||
    typeof candidate.booking.booking_id !== 'string'
  ) {
    throw new SandboxApiError({
      code: 'INVALID_SCHEMA',
      title: 'Invalid response structure',
      message:
        'Booking confirmation failed response validation and was safely rejected.',
      retryable: true,
    });
  }

  return candidate.booking;
}
