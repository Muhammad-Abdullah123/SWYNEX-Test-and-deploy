import { useState } from 'react';
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Lock, ShieldCheck } from 'lucide-react';
import type { AuditResponse } from '../types/booking';

interface DataSecurityScreenProps {
  audit: AuditResponse | null;
}

const WORKFLOW_STEPS = [
  'Original Data',
  'Input Inspection',
  'Dictionary Check',
  'Working Copy',
  'Data Validation',
  'App & Mock API',
  'Mobile QA',
  'Keyboard QA',
  'Error Testing',
  'Evidence & Report',
];

const SECURITY_CONTROLS = [
  {
    title: 'Synthetic data only',
    detail: 'All 24 baseline records and booking sessions are fictional placeholders labeled SYNTHETIC.',
  },
  {
    title: 'No secrets or credentials',
    detail: 'Zero hardcoded keys or tokens. .env.example contains placeholders and .env* is gitignored.',
  },
  {
    title: 'Client & server validation',
    detail: 'Both browser forms and Express POST /api/bookings validate format, range, and slot availability.',
  },
  {
    title: 'Safe rendering & CSV export',
    detail: 'React auto-escapes rendered text, inputs strip control characters, and CSV export neutralizes formula prefixes.',
  },
  {
    title: 'Origin check & security headers',
    detail: 'Express restricts CORS to local/configured origins, disables X-Powered-By, and applies nosniff headers.',
  },
  {
    title: 'Safe error messages',
    detail: 'API error responses omit stack traces, environment variables, and internal file paths.',
  },
];

export function DataSecurityScreen({ audit }: DataSecurityScreenProps) {
  const [filter, setFilter] = useState<'all' | 'VALID' | 'FLAGGED'>('all');

  const rows = audit
    ? audit.rows.filter((r) => filter === 'all' || r.qaStatus === filter)
    : [];

  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-xs text-[#A6B4C8]">
          Data Lineage · Dictionary Constraints · Security Posture
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
          Data Audit & Security Overview
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-[#A6B4C8]">
          {audit?.sourceNotice ??
            'Preserves original synthetic practice files untouched and documents every validation finding without silently replacing missing values.'}
        </p>
      </div>

      {/* Original-to-output workflow */}
      <section className="rounded-xl border border-[#232F43] bg-[#0E1522] p-5">
        <h2 className="text-sm font-semibold text-[#F8FAFC]">
          Original-to-Output Workflow
        </h2>
        <ol className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {WORKFLOW_STEPS.map((step, index) => (
            <li
              key={step}
              className="rounded-lg border border-[#232F43] bg-[#141D2C] px-3 py-2.5"
            >
              <span className="font-mono text-[11px] text-[#34D399] tabular-nums">
                {String(index + 1).padStart(2, '0')}
              </span>
              <p className="mt-0.5 text-xs font-medium text-[#F8FAFC]">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Audit summary metrics */}
      {audit && (
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-4">
            <p className="text-xs text-[#A6B4C8]">Total Records</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#F8FAFC] tabular-nums">
              {audit.totalRows}
            </p>
          </div>
          <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-4">
            <p className="text-xs text-[#A6B4C8]">Valid (Bookable)</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#34D399] tabular-nums">
              {audit.validCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-4">
            <p className="text-xs text-[#A6B4C8]">Flagged (Excluded)</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#FBBF24] tabular-nums">
              {audit.flaggedCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-4">
            <p className="text-xs text-[#A6B4C8]">Duplicate / Missing</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#FB7185] tabular-nums">
              {audit.duplicateIdCount} / {audit.missingValueCount}
            </p>
          </div>
        </section>
      )}

      {/* Working dataset inspection table */}
      <section aria-labelledby="audit-table-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="audit-table-heading"
              className="flex items-center gap-2 text-lg font-semibold text-[#F8FAFC]"
            >
              <FileSpreadsheet className="h-5 w-5 text-[#22D3EE]" aria-hidden="true" />
              Practice Dataset Audit (Working Copy)
            </h2>
            <p className="mt-1 text-xs text-[#A6B4C8]">
              Original values are displayed verbatim. Blank cells are never filled silently.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-[#232F43] bg-[#0E1522] p-1">
            {(['all', 'VALID', 'FLAGGED'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                aria-pressed={filter === tab}
                className={`min-h-[36px] whitespace-nowrap rounded-md px-3 text-xs font-medium transition-colors ${
                  filter === tab
                    ? 'bg-[#141D2C] text-[#F8FAFC]'
                    : 'text-[#A6B4C8] hover:text-[#F8FAFC]'
                }`}
              >
                {tab === 'all' ? 'All (24)' : tab === 'VALID' ? `Valid (${audit?.validCount ?? 0})` : `Flagged (${audit?.flaggedCount ?? 0})`}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 overflow-x-auto rounded-xl border border-[#232F43] bg-[#141D2C]">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#232F43] text-[#A6B4C8]">
                <th className="px-4 py-3 font-medium">Row</th>
                <th className="px-4 py-3 font-medium">service_id</th>
                <th className="px-4 py-3 font-medium">name</th>
                <th className="px-4 py-3 text-right font-medium">duration_min</th>
                <th className="px-4 py-3 text-right font-medium">price (USD)</th>
                <th className="px-4 py-3 font-medium">available_slot</th>
                <th className="px-4 py-3 font-medium">QA Status & Finding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#232F43]">
              {rows.map((row) => (
                <tr key={`${row.rowNumber}-${row.service_id}`} className="align-top hover:bg-[#192437]">
                  <td className="px-4 py-2.5 font-mono text-[#A6B4C8] tabular-nums">
                    {row.rowNumber}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[#F8FAFC] tabular-nums">
                    {row.service_id || <span className="text-[#FB7185]">(empty)</span>}
                  </td>
                  <td className="px-4 py-2.5 text-[#F8FAFC]">
                    {row.name || <span className="text-[#FB7185]">(empty)</span>}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-[#F8FAFC] tabular-nums">
                    {row.duration_min || <span className="text-[#FB7185]">(empty)</span>}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-[#F8FAFC] tabular-nums">
                    {row.price || <span className="text-[#FB7185]">(empty)</span>}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[#A6B4C8] tabular-nums">
                    {row.available_slot || <span className="text-[#FB7185]">(empty)</span>}
                  </td>
                  <td className="px-4 py-2.5">
                    {row.qaStatus === 'VALID' ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#34D399]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        VALID
                      </span>
                    ) : (
                      <div>
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#FBBF24]">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          FLAGGED
                        </span>
                        <ul className="mt-1 space-y-0.5 text-[#A6B4C8]">
                          {row.issues.map((issue, idx) => (
                            <li key={`${issue.field}-${idx}`}>
                              {issue.message}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Data dictionary reference */}
      {audit && (
        <section aria-labelledby="dictionary-heading">
          <h2 id="dictionary-heading" className="text-lg font-semibold text-[#F8FAFC]">
            Data Dictionary Reference
          </h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-[#232F43] bg-[#141D2C]">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#232F43] text-[#A6B4C8]">
                  <th className="px-4 py-3 font-medium">Field</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Unit</th>
                  <th className="px-4 py-3 font-medium">Required</th>
                  <th className="px-4 py-3 font-medium">Constraints</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232F43]">
                {audit.dictionary.map((entry) => (
                  <tr key={entry.field_name} className="hover:bg-[#192437]">
                    <td className="px-4 py-2.5 font-mono text-[#22D3EE]">{entry.field_name}</td>
                    <td className="px-4 py-2.5 font-mono text-[#F8FAFC]">{entry.data_type}</td>
                    <td className="px-4 py-2.5 text-[#A6B4C8]">{entry.unit}</td>
                    <td className="px-4 py-2.5 text-[#F8FAFC]">{entry.required}</td>
                    <td className="px-4 py-2.5 text-[#A6B4C8]">{entry.constraints}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Security controls */}
      <section aria-labelledby="security-controls-heading">
        <h2
          id="security-controls-heading"
          className="flex items-center gap-2 text-lg font-semibold text-[#F8FAFC]"
        >
          <Lock className="h-5 w-5 text-[#34D399]" aria-hidden="true" />
          Applied Security Controls
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SECURITY_CONTROLS.map((ctrl) => (
            <div
              key={ctrl.title}
              className="rounded-xl border border-[#232F43] bg-[#141D2C] p-4"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-[#F8FAFC]">{ctrl.title}</h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#A6B4C8]">{ctrl.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
