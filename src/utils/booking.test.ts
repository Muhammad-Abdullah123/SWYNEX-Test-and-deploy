import assert from 'node:assert/strict';
import test from 'node:test';
import type { BookableService, QaTestCase } from '../types/booking';
import {
  computeQaMetrics,
  filterServices,
  formatCurrency,
  formatDuration,
  serializeQaCsv,
} from './booking';

const sampleServices: BookableService[] = [
  {
    service_id: 'SRV-001',
    name: 'Deep Home Cleaning',
    duration_min: 120,
    price: 145,
    available_slot: '2026-12-28T09:00',
    alternate_slots: ['2026-12-28T12:00'],
    category: 'Interior Care',
    summary: 'Deep cleaning',
    included: ['Checklist'],
    dataOrigin: 'SYNTHETIC',
  },
  {
    service_id: 'SRV-003',
    name: 'Plumbing Leak Inspection',
    duration_min: 60,
    price: 85,
    available_slot: '2026-12-28T13:30',
    alternate_slots: ['2026-12-28T15:30'],
    category: 'Plumbing',
    summary: 'Leak check',
    included: ['Pressure check'],
    dataOrigin: 'SYNTHETIC',
  },
];

test('formatCurrency and formatDuration render exact units', () => {
  assert.equal(formatCurrency(145), '$145.00');
  assert.equal(formatDuration(45), '45 min');
  assert.equal(formatDuration(60), '1 hr');
  assert.equal(formatDuration(90), '1 hr 30 min');
});

test('filterServices filters by category and search query', () => {
  assert.equal(filterServices(sampleServices, '', 'All').length, 2);
  assert.equal(filterServices(sampleServices, 'plumbing', 'All').length, 1);
  assert.equal(filterServices(sampleServices, '', 'Interior Care')[0].service_id, 'SRV-001');
  assert.equal(filterServices(sampleServices, 'nonexistent', 'All').length, 0);
});

test('computeQaMetrics computes accurate pass rate from executed cases only', () => {
  const cases: QaTestCase[] = [
    {
      test_id: 'T1',
      category: 'Data Validation',
      test_case: 'Valid',
      objective: 'Obj',
      input: 'In',
      expected_result: 'Exp',
      observed_result: 'Obs',
      status: 'PASS',
      evidence_ref: 'ref',
      execution_date: '2026-12-25',
    },
    {
      test_id: 'T2',
      category: 'Data Validation',
      test_case: 'Invalid',
      objective: 'Obj',
      input: 'In',
      expected_result: 'Exp',
      observed_result: 'Obs',
      status: 'FAIL',
      evidence_ref: 'ref',
      execution_date: '2026-12-25',
    },
    {
      test_id: 'T3',
      category: 'Mobile Responsive',
      test_case: 'Mobile',
      objective: 'Obj',
      input: 'In',
      expected_result: 'Exp',
      observed_result: '',
      status: 'NOT RUN',
      evidence_ref: '',
      execution_date: '',
    },
  ];
  const metrics = computeQaMetrics(cases);
  assert.equal(metrics.total, 3);
  assert.equal(metrics.executed, 2);
  assert.equal(metrics.passed, 1);
  assert.equal(metrics.failed, 1);
  assert.equal(metrics.notRun, 1);
  assert.equal(metrics.passRate, 50);

  const csv = serializeQaCsv(cases);
  assert.ok(csv.includes('test_id,category,test_case'));
  assert.ok(csv.includes('T1,Data Validation,Valid'));
});
