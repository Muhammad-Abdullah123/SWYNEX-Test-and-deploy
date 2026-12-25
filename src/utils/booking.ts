import type { BookableService, QaTestCase } from '../types/booking';
import { escapeCsvCell } from './validation';

export function formatCurrency(price: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hours} hr` : `${hours} hr ${rem} min`;
}

export function formatSlotLabel(isoSlot: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(isoSlot);
  if (!match) return isoSlot;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const dt = new Date(year, month, day, hour, minute);

  const datePart = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(dt);

  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(dt);

  return `${datePart}, ${timePart}`;
}

export function getAllSlotsForService(service: BookableService): string[] {
  return [service.available_slot, ...service.alternate_slots].filter(Boolean);
}

export function filterServices(
  services: BookableService[],
  query: string,
  category: string,
): BookableService[] {
  const q = query.trim().toLowerCase();
  return services.filter((svc) => {
    const matchesCategory = category === 'All' || svc.category === category;
    const matchesQuery =
      !q ||
      svc.name.toLowerCase().includes(q) ||
      svc.service_id.toLowerCase().includes(q) ||
      svc.category.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });
}

export function computeQaMetrics(cases: QaTestCase[]) {
  const total = cases.length;
  const passed = cases.filter((c) => c.status === 'PASS').length;
  const failed = cases.filter((c) => c.status === 'FAIL').length;
  const blocked = cases.filter((c) => c.status === 'BLOCKED').length;
  const notRun = cases.filter((c) => c.status === 'NOT RUN').length;
  const executed = passed + failed;
  const passRate = executed > 0 ? Math.round((passed / executed) * 100) : null;

  const byCategory = (cat: QaTestCase['category']) => {
    const subset = cases.filter((c) => c.category === cat);
    const subPassed = subset.filter((c) => c.status === 'PASS').length;
    const subFailed = subset.filter((c) => c.status === 'FAIL').length;
    const subExecuted = subPassed + subFailed;
    const pct =
      subExecuted > 0 ? Math.round((subPassed / subExecuted) * 100) : null;
    return { total: subset.length, passed: subPassed, failed: subFailed, executed: subExecuted, pct };
  };

  return {
    total,
    passed,
    failed,
    blocked,
    notRun,
    executed,
    passRate,
    categories: {
      validation: byCategory('Data Validation'),
      unit: byCategory('Unit Tests'),
      mobile: byCategory('Mobile Responsive'),
      keyboard: byCategory('Keyboard Accessibility'),
      apiErrors: byCategory('API Errors'),
      security: byCategory('Security'),
    },
  };
}

export function serializeQaCsv(cases: QaTestCase[]): string {
  const header = [
    'test_id',
    'category',
    'test_case',
    'objective',
    'input',
    'expected_result',
    'observed_result',
    'status',
    'evidence_ref',
    'execution_date',
  ];

  const rows = cases.map((c) =>
    [
      c.test_id,
      c.category,
      c.test_case,
      c.objective,
      c.input,
      c.expected_result,
      c.observed_result,
      c.status,
      c.evidence_ref,
      c.execution_date,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [header.join(','), ...rows].join('\n');
}
