import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  auditPracticeRows,
  escapeCsvCell,
  isValidIsoSlot,
  isValidServicesPayload,
  parsePracticeCsv,
  sanitizePlainText,
  validateBookingInput,
} from './validation';

const csvPath = path.resolve(process.cwd(), 'data', 'original', 'practice-data.csv');

test('VAL-001: practice-data.csv has 24 rows and SRV-001 passes validation', () => {
  const raw = fs.readFileSync(csvPath, 'utf8');
  const rows = parsePracticeCsv(raw);
  assert.equal(rows.length, 24);

  const audited = auditPracticeRows(rows);
  const srv1 = audited.find((r) => r.service_id === 'SRV-001');
  assert.ok(srv1);
  assert.equal(srv1.qaStatus, 'VALID');
  assert.equal(srv1.issues.length, 0);
  assert.equal(srv1.duration_min, '120');
  assert.equal(srv1.price, '145.00');
});

test('VAL-002: missing required values are flagged without silent replacement', () => {
  const raw = fs.readFileSync(csvPath, 'utf8');
  const audited = auditPracticeRows(parsePracticeCsv(raw));

  const srv8 = audited.find((r) => r.service_id === 'SRV-008');
  assert.ok(srv8);
  assert.equal(srv8.qaStatus, 'FLAGGED');
  assert.equal(srv8.duration_min, ''); // NOT silently filled
  assert.ok(srv8.issues.some((i) => i.field === 'duration_min' && i.code === 'MISSING'));

  const srv21 = audited.find((r) => r.service_id === 'SRV-021');
  assert.ok(srv21);
  assert.equal(srv21.qaStatus, 'FLAGGED');
  assert.equal(srv21.name, ''); // NOT silently filled
  assert.ok(srv21.issues.some((i) => i.field === 'name' && i.code === 'MISSING'));
});

test('VAL-003: negative price and zero duration violate constraints', () => {
  const raw = fs.readFileSync(csvPath, 'utf8');
  const audited = auditPracticeRows(parsePracticeCsv(raw));

  const srv15 = audited.find((r) => r.service_id === 'SRV-015');
  assert.ok(srv15);
  assert.equal(srv15.qaStatus, 'FLAGGED');
  assert.ok(srv15.issues.some((i) => i.field === 'price' && i.code === 'OUT_OF_RANGE'));

  const srv19Zero = audited.find(
    (r) => r.service_id === 'SRV-019' && r.duration_min === '0',
  );
  assert.ok(srv19Zero);
  assert.equal(srv19Zero.qaStatus, 'FLAGGED');
  assert.ok(
    srv19Zero.issues.some((i) => i.field === 'duration_min' && i.code === 'OUT_OF_RANGE'),
  );
});

test('VAL-004: duplicate service_id and malformed available_slot are flagged', () => {
  const raw = fs.readFileSync(csvPath, 'utf8');
  const audited = auditPracticeRows(parsePracticeCsv(raw));

  const dupRows = audited.filter((r) => r.service_id === 'SRV-019');
  assert.equal(dupRows.length, 2);
  for (const row of dupRows) {
    assert.equal(row.qaStatus, 'FLAGGED');
    assert.ok(row.issues.some((i) => i.code === 'DUPLICATE_ID'));
  }

  const srv22 = audited.find((r) => r.service_id === 'SRV-022');
  assert.ok(srv22);
  assert.equal(srv22.qaStatus, 'FLAGGED');
  assert.ok(
    srv22.issues.some((i) => i.field === 'available_slot' && i.code === 'INVALID_FORMAT'),
  );
  assert.equal(audited.filter((r) => r.qaStatus === 'VALID').length, 18);
  assert.equal(audited.filter((r) => r.qaStatus === 'FLAGGED').length, 6);
});

test('isValidIsoSlot validates real calendar dates and rejects invalid timestamps', () => {
  assert.equal(isValidIsoSlot('2026-12-28T09:00'), true);
  assert.equal(isValidIsoSlot('2027-02-29T10:00'), false);
  assert.equal(isValidIsoSlot('2026-13-01T09:00'), false);
  assert.equal(isValidIsoSlot('invalid-slot-time'), false);
});

test('validateBookingInput accepts valid synthetic booking and rejects invalid or missing fields', () => {
  const validRes = validateBookingInput(
    {
      service_id: 'SRV-001',
      selected_slot: '2026-12-28T09:00',
      customer_name: 'Alex Rivera',
      customer_email: 'alex.rivera@example.test',
      customer_phone: '555-0142',
      notes: 'Synthetic test booking',
      confirm_synthetic: true,
    },
    ['2026-12-28T09:00'],
  );
  assert.equal(validRes.valid, true);
  assert.equal(Object.keys(validRes.errors).length, 0);

  const missingRes = validateBookingInput({
    service_id: '',
    selected_slot: '',
    customer_name: '',
    customer_email: 'bad-email',
    customer_phone: '12',
    notes: '',
    confirm_synthetic: false,
  });
  assert.equal(missingRes.valid, false);
  assert.ok(missingRes.errors.service_id);
  assert.ok(missingRes.errors.selected_slot);
  assert.ok(missingRes.errors.customer_name);
  assert.ok(missingRes.errors.customer_email);
  assert.ok(missingRes.errors.customer_phone);
  assert.ok(missingRes.errors.confirm_synthetic);
});

test('isValidServicesPayload rejects corrupted API response structures', () => {
  assert.equal(
    isValidServicesPayload({ unexpectedPayload: true, items: 'corrupted' }),
    false,
  );
  assert.equal(isValidServicesPayload(null), false);
  assert.equal(
    isValidServicesPayload({
      services: [
        {
          service_id: 'SRV-001',
          name: 'Deep Home Cleaning',
          duration_min: 120,
          price: 145,
          available_slot: '2026-12-28T09:00',
          alternate_slots: ['2026-12-28T12:00'],
          category: 'Interior Care',
          summary: 'Test',
          included: ['Item'],
          dataOrigin: 'SYNTHETIC',
        },
      ],
      totalValid: 1,
      flaggedExcluded: 0,
    }),
    true,
  );
});

test('sanitizePlainText and escapeCsvCell neutralize unsafe characters and formula prefixes', () => {
  assert.equal(sanitizePlainText('<script>alert(1)</script> Hello'), 'scriptalert(1)/script Hello');
  assert.equal(escapeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(escapeCsvCell('Normal text'), 'Normal text');
});
