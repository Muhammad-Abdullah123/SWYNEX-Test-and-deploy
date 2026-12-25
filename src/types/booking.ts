export type FaultSimulationMode =
  | 'none'
  | 'network'
  | '500'
  | '404'
  | 'invalid-schema'
  | 'timeout'
  | 'empty'
  | 'unavailable-slot';

export interface RawServiceRow {
  rowNumber: number;
  service_id: string;
  name: string;
  duration_min: string;
  price: string;
  available_slot: string;
}

export interface ServiceIssue {
  field: 'service_id' | 'name' | 'duration_min' | 'price' | 'available_slot';
  code:
    | 'MISSING'
    | 'INVALID_FORMAT'
    | 'OUT_OF_RANGE'
    | 'DUPLICATE_ID'
    | 'INVALID_TYPE';
  message: string;
}

export interface AuditedServiceRow {
  rowNumber: number;
  service_id: string;
  name: string;
  duration_min: string;
  price: string;
  available_slot: string;
  qaStatus: 'VALID' | 'FLAGGED';
  issues: ServiceIssue[];
  transformationNote: string;
  dataOrigin: 'SYNTHETIC';
}

export interface BookableService {
  service_id: string;
  name: string;
  duration_min: number;
  price: number;
  available_slot: string;
  alternate_slots: string[];
  category: string;
  summary: string;
  included: string[];
  dataOrigin: 'SYNTHETIC';
}

export interface BookingInput {
  service_id: string;
  selected_slot: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  notes: string;
  confirm_synthetic: boolean;
}

export interface BookingRecord {
  booking_id: string;
  service_id: string;
  service_name: string;
  duration_min: number;
  price: number;
  selected_slot: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  notes: string;
  created_at: string;
  status: 'CONFIRMED';
  dataOrigin: 'SYNTHETIC';
}

export interface DataDictionaryEntry {
  field_name: string;
  data_type: string;
  unit: string;
  required: string;
  constraints: string;
  description: string;
  source_note: string;
}

export interface AuditResponse {
  totalRows: number;
  validCount: number;
  flaggedCount: number;
  duplicateIdCount: number;
  missingValueCount: number;
  constraintViolationCount: number;
  dictionary: DataDictionaryEntry[];
  rows: AuditedServiceRow[];
  sourceNotice: string;
}

export interface QaTestCase {
  test_id: string;
  category:
    | 'Data Validation'
    | 'Mobile Responsive'
    | 'Keyboard Accessibility'
    | 'API Errors'
    | 'Security'
    | 'Unit Tests';
  test_case: string;
  objective: string;
  input: string;
  expected_result: string;
  observed_result: string;
  status: 'PASS' | 'FAIL' | 'BLOCKED' | 'NOT RUN';
  evidence_ref: string;
  execution_date: string;
}

export type AppScreen =
  | 'overview'
  | 'services'
  | 'booking'
  | 'confirmation'
  | 'qa-report'
  | 'data-security';

export interface ApiErrorState {
  code: string;
  title: string;
  message: string;
  retryable: boolean;
  httpStatus?: number;
}
