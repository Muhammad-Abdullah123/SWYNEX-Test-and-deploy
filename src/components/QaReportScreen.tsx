import { useMemo, useState } from 'react';
import {
  Accessibility,
  CheckCircle2,
  Download,
  Gauge,
  Search,
  Shield,
  Smartphone,
  XCircle,
} from 'lucide-react';
import type { QaTestCase } from '../types/booking';
import { computeQaMetrics, serializeQaCsv } from '../utils/booking';

interface QaReportScreenProps {
  qaCases: QaTestCase[];
  runMeta: {
    runLabel: string;
    environment: string;
    browser: string;
    executedAt: string;
    datasetNote: string;
  };
  onJumpToPreview: () => void;
}

type CategoryFilter = 'All' | QaTestCase['category'];

const SUITE_LIST: {
  id: CategoryFilter;
  label: string;
  description: string;
}[] = [
  {
    id: 'All',
    label: 'All Recorded Suites',
    description: 'Complete validation, responsive, keyboard, API error, and security evidence.',
  },
  {
    id: 'Data Validation',
    label: 'Data Validation',
    description: 'Valid input, missing values, constraints, duplicate IDs, and malformed slots.',
  },
  {
    id: 'Unit Tests',
    label: 'Unit Tests',
    description: 'Automated Node test runner assertions for parsers, sanitization, and booking rules.',
  },
  {
    id: 'Mobile Responsive',
    label: 'Mobile Viewports',
    description: '320px, 375px, 390px, 768px, 1024px, and 1440px overflow and target checks.',
  },
  {
    id: 'Keyboard Accessibility',
    label: 'Keyboard Accessibility',
    description: 'Tab order, Shift+Tab, Enter/Space, Escape dialogs, labels, and focus indicators.',
  },
  {
    id: 'API Errors',
    label: 'Failed Requests',
    description: 'Network failure, 500, 404, timeout, invalid schema, empty payload, and 409 slot.',
  },
  {
    id: 'Security',
    label: 'Security Controls',
    description: 'Input sanitization, safe error messages, origin guard, and secret hygiene.',
  },
];

function statusTextClass(status: QaTestCase['status']): string {
  if (status === 'PASS') return 'text-[#34D399]';
  if (status === 'FAIL') return 'text-[#FB7185]';
  if (status === 'BLOCKED') return 'text-[#FBBF24]';
  return 'text-[#A6B4C8]';
}

function scoreColorClass(pct: number | null): { text: string; bar: string; label: string } {
  if (pct === null) {
    return { text: 'text-[#A6B4C8]', bar: 'bg-[#31425D]', label: 'Not run' };
  }
  if (pct >= 90) {
    return { text: 'text-[#34D399]', bar: 'bg-[#10B981]', label: 'Strong' };
  }
  if (pct >= 70) {
    return { text: 'text-[#FBBF24]', bar: 'bg-[#F59E0B]', label: 'Needs attention' };
  }
  return { text: 'text-[#FB7185]', bar: 'bg-[#FB7185]', label: 'Action required' };
}

export function QaReportScreen({
  qaCases,
  runMeta,
  onJumpToPreview,
}: QaReportScreenProps) {
  const [selectedSuite, setSelectedSuite] = useState<CategoryFilter>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | QaTestCase['status']>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const metrics = useMemo(() => computeQaMetrics(qaCases), [qaCases]);

  const dataUnitPct = useMemo(() => {
    const passed = metrics.categories.validation.passed + metrics.categories.unit.passed;
    const executed =
      metrics.categories.validation.executed + metrics.categories.unit.executed;
    return executed > 0 ? Math.round((passed / executed) * 100) : null;
  }, [metrics]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return qaCases.filter((item) => {
      const matchSuite = selectedSuite === 'All' || item.category === selectedSuite;
      const matchStatus = statusFilter === 'All' || item.status === statusFilter;
      const matchQuery =
        !q ||
        item.test_id.toLowerCase().includes(q) ||
        item.test_case.toLowerCase().includes(q) ||
        item.observed_result.toLowerCase().includes(q) ||
        item.objective.toLowerCase().includes(q);
      return matchSuite && matchStatus && matchQuery;
    });
  }, [qaCases, selectedSuite, statusFilter, searchQuery]);

  const handleExportCsv = () => {
    const csv = serializeQaCsv(qaCases);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'validation-results.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const dataCardStyle = scoreColorClass(dataUnitPct);
  const mobileCardStyle = scoreColorClass(metrics.categories.mobile.pct);
  const a11yCardStyle = scoreColorClass(metrics.categories.keyboard.pct);
  const securityErrorsExecuted =
    metrics.categories.security.executed + metrics.categories.apiErrors.executed;
  const securityErrorsPassed =
    metrics.categories.security.passed + metrics.categories.apiErrors.passed;
  const secApiPct =
    securityErrorsExecuted > 0
      ? Math.round((securityErrorsPassed / securityErrorsExecuted) * 100)
      : null;
  const secApiCardStyle = scoreColorClass(secApiPct);

  const testedChecklist = [
    {
      label: 'Data dictionary & CSV validation',
      done: metrics.categories.validation.executed > 0,
    },
    {
      label: 'Unit tests (node:test via tsx)',
      done: metrics.categories.unit.executed > 0,
    },
    {
      label: 'Mobile responsive viewports (320px–1440px)',
      done: metrics.categories.mobile.executed > 0,
    },
    {
      label: 'Keyboard navigation & focus indicators',
      done: metrics.categories.keyboard.executed > 0,
    },
    {
      label: 'Simulated API errors & recovery flows',
      done: metrics.categories.apiErrors.executed > 0,
    },
    {
      label: 'Input sanitization & safe error responses',
      done: metrics.categories.security.executed > 0,
    },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-[#232F43] bg-[#0B111C]">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left split-pane suite selector rail (inspired by reference screenshot) */}
        <aside
          aria-label="Test suite navigator"
          className="border-b border-[#232F43] bg-[#0E1522] p-4 lg:col-span-3 lg:border-b-0 lg:border-r"
        >
          <div className="border-b border-[#232F43] pb-3">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Test Suites</h2>
            <p className="mt-0.5 text-xs text-[#A6B4C8]">
              Select a suite to filter recorded evidence
            </p>
          </div>

          <div className="mt-3 space-y-2">
            {SUITE_LIST.map((suite) => {
              const subset =
                suite.id === 'All'
                  ? qaCases
                  : qaCases.filter((c) => c.category === suite.id);
              const passedCount = subset.filter((c) => c.status === 'PASS').length;
              const isSelected = selectedSuite === suite.id;
              return (
                <button
                  key={suite.id}
                  type="button"
                  onClick={() => setSelectedSuite(suite.id)}
                  aria-pressed={isSelected}
                  className={`flex w-full flex-col rounded-lg border p-3 text-left transition-colors ${
                    isSelected
                      ? 'border-[#10B981] bg-[#141D2C]'
                      : 'border-[#232F43] bg-[#111927] hover:border-[#31425D]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`text-sm font-medium ${
                        isSelected ? 'text-[#34D399]' : 'text-[#F8FAFC]'
                      }`}
                    >
                      {suite.label}
                    </span>
                    <span className="font-mono text-xs text-[#A6B4C8] tabular-nums">
                      {passedCount}/{subset.length}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#A6B4C8]">
                    {suite.description}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right main Test Report Dashboard panel */}
        <div className="min-w-0 p-5 sm:p-6 lg:col-span-9">
          {/* Sub-header tabs matching reference screenshot (Preview | Report) */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232F43]">
            <div className="flex items-center gap-6" role="tablist" aria-label="Workspace mode">
              <button
                type="button"
                role="tab"
                aria-selected="false"
                onClick={onJumpToPreview}
                className="min-h-[44px] whitespace-nowrap pb-2 text-sm font-medium text-[#A6B4C8] transition-colors hover:text-[#F8FAFC]"
              >
                Preview
              </button>
              <button
                type="button"
                role="tab"
                aria-selected="true"
                className="relative min-h-[44px] whitespace-nowrap pb-2 text-sm font-semibold text-[#F8FAFC]"
              >
                Report
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[#10B981]"
                />
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="mb-2 inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[#31425D] bg-[#141D2C] px-3.5 text-sm font-medium text-[#F8FAFC] transition-colors hover:border-[#10B981]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </button>
          </div>

          {/* Dashboard heading */}
          <div className="mt-5">
            <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">
              Test Report Dashboard
            </h1>
            <p className="mt-1 text-sm text-[#A6B4C8]">
              Last recorded run: {runMeta.executedAt}
            </p>
          </div>

          {/* Single-row metadata strip matching reference screenshot */}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-[#232F43] bg-[#0E1522] px-4 py-2.5 text-xs text-[#A6B4C8]">
            <span>
              Environment: <strong className="font-medium text-[#F8FAFC]">{runMeta.environment}</strong>
            </span>
            <span>
              Browser: <strong className="font-medium text-[#F8FAFC]">{runMeta.browser}</strong>
            </span>
            <span className="tabular-nums">
              Records: <strong className="font-medium text-[#F8FAFC]">{runMeta.datasetNote}</strong>
            </span>
          </div>

          {/* Overall Summary 4-card grid matching reference screenshot */}
          <section className="mt-6" aria-labelledby="overall-summary-heading">
            <h2
              id="overall-summary-heading"
              className="text-sm font-semibold text-[#F8FAFC]"
            >
              Overall Summary
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {/* Card 1: Validation & Unit */}
              <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#F8FAFC]">Validation</span>
                  <Gauge className={`h-4 w-4 ${dataCardStyle.text}`} aria-hidden="true" />
                </div>
                <p className={`mt-3 font-mono text-2xl font-semibold tabular-nums ${dataCardStyle.text}`}>
                  {dataUnitPct !== null ? `${dataUnitPct}%` : '--'}
                </p>
                <p className={`mt-1 text-xs ${dataCardStyle.text}`}>
                  {dataCardStyle.label}
                </p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#222E42]">
                  <div
                    className={`h-full rounded-full ${dataCardStyle.bar}`}
                    style={{ width: `${dataUnitPct ?? 0}%` }}
                  />
                </div>
              </div>

              {/* Card 2: Mobile */}
              <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#F8FAFC]">Responsive</span>
                  <Smartphone className={`h-4 w-4 ${mobileCardStyle.text}`} aria-hidden="true" />
                </div>
                <p className={`mt-3 font-mono text-2xl font-semibold tabular-nums ${mobileCardStyle.text}`}>
                  {metrics.categories.mobile.pct !== null
                    ? `${metrics.categories.mobile.pct}%`
                    : '--'}
                </p>
                <p className={`mt-1 text-xs ${mobileCardStyle.text}`}>
                  {mobileCardStyle.label}
                </p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#222E42]">
                  <div
                    className={`h-full rounded-full ${mobileCardStyle.bar}`}
                    style={{ width: `${metrics.categories.mobile.pct ?? 0}%` }}
                  />
                </div>
              </div>

              {/* Card 3: Accessibility */}
              <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#F8FAFC]">Accessibility</span>
                  <Accessibility className={`h-4 w-4 ${a11yCardStyle.text}`} aria-hidden="true" />
                </div>
                <p className={`mt-3 font-mono text-2xl font-semibold tabular-nums ${a11yCardStyle.text}`}>
                  {metrics.categories.keyboard.pct !== null
                    ? `${metrics.categories.keyboard.pct}%`
                    : '--'}
                </p>
                <p className={`mt-1 text-xs ${a11yCardStyle.text}`}>
                  {a11yCardStyle.label}
                </p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#222E42]">
                  <div
                    className={`h-full rounded-full ${a11yCardStyle.bar}`}
                    style={{ width: `${metrics.categories.keyboard.pct ?? 0}%` }}
                  />
                </div>
              </div>

              {/* Card 4: Security & API */}
              <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#F8FAFC]">Security & API</span>
                  <Shield className={`h-4 w-4 ${secApiCardStyle.text}`} aria-hidden="true" />
                </div>
                <p className={`mt-3 font-mono text-2xl font-semibold tabular-nums ${secApiCardStyle.text}`}>
                  {secApiPct !== null ? `${secApiPct}%` : '--'}
                </p>
                <p className={`mt-1 text-xs ${secApiCardStyle.text}`}>
                  {secApiCardStyle.label}
                </p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#222E42]">
                  <div
                    className={`h-full rounded-full ${secApiCardStyle.bar}`}
                    style={{ width: `${secApiPct ?? 0}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 2-column row: Pass Rate + What Was Tested */}
          <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-5">
              <h3 className="text-sm font-semibold text-[#F8FAFC]">Pass Rate</h3>
              <div className="mt-3 flex items-baseline gap-3">
                <span className="font-mono text-3xl font-bold text-[#F8FAFC] tabular-nums">
                  {metrics.passRate !== null ? `${metrics.passRate}%` : '--'}
                </span>
                <span className="text-sm text-[#A6B4C8] tabular-nums">
                  {metrics.passed} of {metrics.executed} executed tests passed
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#232F43] pt-4 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-[#A6B4C8]">Pass</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-[#34D399] tabular-nums">
                    {metrics.passed}
                  </p>
                </div>
                <div>
                  <p className="text-[#A6B4C8]">Fail</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-[#FB7185] tabular-nums">
                    {metrics.failed}
                  </p>
                </div>
                <div>
                  <p className="text-[#A6B4C8]">Blocked</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-[#FBBF24] tabular-nums">
                    {metrics.blocked}
                  </p>
                </div>
                <div>
                  <p className="text-[#A6B4C8]">Not Run</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-[#A6B4C8] tabular-nums">
                    {metrics.notRun}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-5">
              <h3 className="text-sm font-semibold text-[#F8FAFC]">What Was Tested</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {testedChecklist.map((item) => (
                  <li key={item.label} className="flex items-center gap-2.5 text-[#A6B4C8]">
                    {item.done ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-[#34D399]"
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        className="h-4 w-4 shrink-0 text-[#64748B]"
                        aria-hidden="true"
                      />
                    )}
                    <span className={item.done ? 'text-[#F8FAFC]' : 'text-[#A6B4C8]'}>
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Detailed recorded test cases table */}
          <section className="mt-6" aria-labelledby="detailed-results-heading">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2
                  id="detailed-results-heading"
                  className="text-base font-semibold text-[#F8FAFC]"
                >
                  Recorded Test Evidence ({filteredCases.length})
                </h2>
                <p className="mt-0.5 text-xs text-[#A6B4C8]">
                  Synced with <span className="font-mono text-[#F8FAFC]">data/outputs/validation-results.csv</span>. Only observed runs are marked PASS.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A6B4C8]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search test cases"
                    placeholder="Search test ID or result"
                    className="min-h-[40px] w-48 rounded-lg border border-[#232F43] bg-[#0E1522] pl-8 pr-3 text-xs text-[#F8FAFC] placeholder-[#A6B4C8]/65"
                  />
                </div>
                <select
                  aria-label="Filter by test status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'All' | QaTestCase['status'])
                  }
                  className="min-h-[40px] rounded-lg border border-[#232F43] bg-[#0E1522] px-3 text-xs text-[#F8FAFC]"
                >
                  <option value="All">All statuses</option>
                  <option value="PASS">PASS</option>
                  <option value="FAIL">FAIL</option>
                  <option value="BLOCKED">BLOCKED</option>
                  <option value="NOT RUN">NOT RUN</option>
                </select>
              </div>
            </div>

            <div className="mt-3 overflow-x-auto rounded-xl border border-[#232F43] bg-[#141D2C]">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#232F43] text-[#A6B4C8]">
                    <th className="px-4 py-3 font-medium">ID</th>
                    <th className="px-4 py-3 font-medium">Test Case</th>
                    <th className="px-4 py-3 font-medium">Expected</th>
                    <th className="px-4 py-3 font-medium">Observed Result</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232F43]">
                  {filteredCases.map((item) => (
                    <tr key={item.test_id} className="align-top hover:bg-[#192437]">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[#22D3EE] tabular-nums">
                        {item.test_id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#F8FAFC]">{item.test_case}</p>
                        <p className="mt-0.5 text-[#A6B4C8]">{item.category}</p>
                      </td>
                      <td className="max-w-[210px] px-4 py-3 text-[#A6B4C8]">
                        {item.expected_result}
                      </td>
                      <td className="max-w-[240px] px-4 py-3 text-[#F8FAFC]">
                        {item.observed_result || 'Pending execution'}
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3 font-mono font-semibold ${statusTextClass(item.status)}`}>
                        {item.status}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[#A6B4C8] tabular-nums">
                        {item.execution_date || '—'}
                      </td>
                    </tr>
                  ))}
                  {filteredCases.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[#A6B4C8]">
                        No recorded test cases match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
