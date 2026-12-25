import { ArrowRight, Calendar, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import type {
  AppScreen,
  AuditResponse,
  BookableService,
  BookingRecord,
  QaTestCase,
} from '../types/booking';
import {
  computeQaMetrics,
  formatCurrency,
  formatDuration,
  formatSlotLabel,
} from '../utils/booking';

interface OverviewScreenProps {
  services: BookableService[];
  audit: AuditResponse | null;
  bookings: BookingRecord[];
  qaCases: QaTestCase[];
  onNavigate: (screen: AppScreen) => void;
  onInspectService: (service: BookableService) => void;
}

export function OverviewScreen({
  services,
  audit,
  bookings,
  qaCases,
  onNavigate,
  onInspectService,
}: OverviewScreenProps) {
  const qaMetrics = computeQaMetrics(qaCases);
  const featured = services.slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Hero section */}
      <section className="rounded-xl border border-[#232F43] bg-[#0E1522] p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs text-[#34D399] tabular-nums">
              Local Sandbox · Synthetic Practice Dataset · 24 Records
            </p>
            <h1 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight text-[#F8FAFC] [text-wrap:balance] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
              Service booking sandbox with verified QA evidence
            </h1>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#A6B4C8]">
              Explore validated synthetic services, test booking forms with strict
              client and server rules, simulate API failures without false
              confirmations, and review actual recorded test outcomes.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#10B981] px-5 text-sm font-semibold text-[#04140E] transition-colors hover:bg-[#34D399] sm:w-auto"
              >
                Browse Services
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('qa-report')}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#31425D] bg-[#141D2C] px-5 text-sm font-medium text-[#F8FAFC] transition-colors hover:border-[#22D3EE] sm:w-auto"
              >
                View QA Report
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-5">
              <div className="flex items-center justify-between border-b border-[#232F43] pb-3">
                <h2 className="text-sm font-semibold text-[#F8FAFC]">
                  Sandbox Safeguards
                </h2>
                <ShieldCheck className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
              </div>
              <ul className="mt-3.5 space-y-2.5 text-sm text-[#A6B4C8]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
                  <span>Original CSV files preserved read-only inside <span className="font-mono text-xs text-[#F8FAFC]">data/original/</span></span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
                  <span>Missing and invalid values flagged without silent substitution</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
                  <span>No real personal data, credentials, or external payments</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
                  <span>Mock Express API with safe errors and schema checks</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 4-column summary strip aligned with reference screenshot */}
      <section aria-label="Sandbox summary metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-5">
            <p className="text-sm font-medium text-[#A6B4C8]">Bookable Services</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#34D399] tabular-nums">
              {services.length}
            </p>
            <p className="mt-1 text-xs text-[#A6B4C8]">Passed dictionary checks</p>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#222E42]">
              <div
                className="h-full rounded-full bg-[#10B981]"
                style={{
                  width: `${audit && audit.totalRows > 0 ? Math.round((services.length / audit.totalRows) * 100) : 0}%`,
                }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-5">
            <p className="text-sm font-medium text-[#A6B4C8]">Flagged Rows</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#FBBF24] tabular-nums">
              {audit ? audit.flaggedCount : '—'}
            </p>
            <p className="mt-1 text-xs text-[#A6B4C8]">Excluded, preserved for audit</p>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#222E42]">
              <div
                className="h-full rounded-full bg-[#F59E0B]"
                style={{
                  width: `${audit && audit.totalRows > 0 ? Math.round((audit.flaggedCount / audit.totalRows) * 100) : 0}%`,
                }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-5">
            <p className="text-sm font-medium text-[#A6B4C8]">QA Pass Rate</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#F8FAFC] tabular-nums">
              {qaMetrics.passRate !== null ? `${qaMetrics.passRate}%` : '—'}
            </p>
            <p className="mt-1 text-xs text-[#A6B4C8] tabular-nums">
              {qaMetrics.executed > 0
                ? `${qaMetrics.passed} of ${qaMetrics.executed} executed passed`
                : `${qaMetrics.notRun} tests pending`}
            </p>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#222E42]">
              <div
                className="h-full rounded-full bg-[#10B981]"
                style={{ width: `${qaMetrics.passRate ?? 0}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-5">
            <p className="text-sm font-medium text-[#A6B4C8]">Session Bookings</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#22D3EE] tabular-nums">
              {bookings.length}
            </p>
            <p className="mt-1 text-xs text-[#A6B4C8]">In-memory synthetic records</p>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#222E42]">
              <div
                className="h-full rounded-full bg-[#22D3EE]"
                style={{ width: `${Math.min(100, bookings.length * 20)}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Featured valid services preview */}
      <section aria-labelledby="featured-services-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="featured-services-heading"
              className="text-xl font-semibold text-[#F8FAFC]"
            >
              Featured Available Services
            </h2>
            <p className="mt-1 text-sm text-[#A6B4C8]">
              Validated records from the synthetic baseline catalog. Select a service to inspect slots.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="min-h-[40px] whitespace-nowrap text-sm font-medium text-[#34D399] underline-offset-4 hover:underline"
          >
            View all {services.length} services
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((service) => (
            <article
              key={service.service_id}
              className="flex flex-col justify-between rounded-xl border border-[#232F43] bg-[#141D2C] p-5 transition-colors hover:border-[#31425D]"
            >
              <div>
                <p className="font-mono text-xs text-[#A6B4C8] tabular-nums">
                  {service.service_id} · {service.category}
                </p>
                <h3 className="mt-2 text-base font-semibold text-[#F8FAFC]">
                  {service.name}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#A6B4C8]">
                  {service.summary}
                </p>
              </div>

              <div className="mt-5 border-t border-[#232F43] pt-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#A6B4C8]">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
                    {formatDuration(service.duration_min)}
                  </span>
                  <span className="font-mono text-sm font-semibold text-[#F8FAFC] tabular-nums">
                    {formatCurrency(service.price)}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-xs text-[#A6B4C8]">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#34D399]" aria-hidden="true" />
                    <span className="truncate">{formatSlotLabel(service.available_slot)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectService(service)}
                    aria-label={`Inspect details for ${service.name}`}
                    className="min-h-[40px] shrink-0 whitespace-nowrap rounded-lg border border-[#31425D] bg-[#0E1522] px-3.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#10B981] hover:text-[#34D399]"
                  >
                    Details
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Recent synthetic bookings if present */}
      {bookings.length > 0 && (
        <section aria-labelledby="recent-bookings-heading">
          <h2
            id="recent-bookings-heading"
            className="text-lg font-semibold text-[#F8FAFC]"
          >
            Recent Sandbox Bookings
          </h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-[#232F43] bg-[#141D2C]">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#232F43] text-xs text-[#A6B4C8]">
                  <th className="px-4 py-3 font-medium">Reference</th>
                  <th className="px-4 py-3 font-medium">Service</th>
                  <th className="px-4 py-3 font-medium">Slot</th>
                  <th className="px-4 py-3 text-right font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232F43]">
                {bookings.slice(0, 5).map((booking) => (
                  <tr key={booking.booking_id} className="hover:bg-[#192437]">
                    <td className="px-4 py-3 font-mono text-xs text-[#22D3EE] tabular-nums">
                      {booking.booking_id}
                    </td>
                    <td className="px-4 py-3 text-[#F8FAFC]">
                      {booking.service_name}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#A6B4C8] tabular-nums">
                      {booking.selected_slot}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#F8FAFC] tabular-nums">
                      {formatCurrency(booking.price)}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#34D399]">
                      Confirmed (Synthetic)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
