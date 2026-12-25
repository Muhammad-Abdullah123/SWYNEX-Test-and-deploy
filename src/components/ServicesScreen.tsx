import { useMemo, useState } from 'react';
import { Calendar, Clock, FlaskConical, RefreshCw, Search } from 'lucide-react';
import type {
  ApiErrorState,
  BookableService,
  FaultSimulationMode,
} from '../types/booking';
import {
  filterServices,
  formatCurrency,
  formatDuration,
  formatSlotLabel,
} from '../utils/booking';
import { EmptyStatePanel, ErrorPanel, LoadingGrid } from './FeedbackStates';

interface ServicesScreenProps {
  services: BookableService[];
  flaggedExcluded: number;
  loading: boolean;
  error: ApiErrorState | null;
  simulationMode: FaultSimulationMode;
  onChangeSimulation: (mode: FaultSimulationMode) => void;
  onRetry: () => void;
  onInspectService: (service: BookableService) => void;
  onQuickBook: (service: BookableService) => void;
}

const FAULT_OPTIONS: { value: FaultSimulationMode; label: string }[] = [
  { value: 'none', label: 'Normal (200 OK)' },
  { value: 'network', label: 'Network Unavailable' },
  { value: '500', label: 'Server Error (500)' },
  { value: '404', label: 'Not Found (404)' },
  { value: 'invalid-schema', label: 'Invalid Response Schema' },
  { value: 'timeout', label: 'Request Timeout' },
  { value: 'empty', label: 'Empty API Response' },
];

export function ServicesScreen({
  services,
  flaggedExcluded,
  loading,
  error,
  simulationMode,
  onChangeSimulation,
  onRetry,
  onInspectService,
  onQuickBook,
}: ServicesScreenProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.category))).sort();
    return ['All', ...unique];
  }, [services]);

  const filtered = useMemo(
    () => filterServices(services, query, category),
    [services, query, category],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-xs text-[#A6B4C8] tabular-nums">
            {services.length} valid · {flaggedExcluded} flagged excluded · SYNTHETIC
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
            Available Services
          </h1>
          <p className="mt-1 text-sm text-[#A6B4C8]">
            Filter validated service records or simulate failed API responses to verify error recovery.
          </p>
        </div>

        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#31425D] bg-[#141D2C] px-4 text-sm font-medium text-[#F8FAFC] transition-colors hover:border-[#22D3EE] md:w-auto"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Reload Catalog
        </button>
      </div>

      {/* Controls bar: Search + Fault Simulator */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#232F43] bg-[#0E1522] p-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <label
            htmlFor="service-search-input"
            className="block text-xs font-medium text-[#A6B4C8]"
          >
            Search by name, ID, or category
          </label>
          <div className="relative mt-1.5">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A6B4C8]"
              aria-hidden="true"
            />
            <input
              id="service-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Cleaning, SRV-003, Plumbing"
              className="min-h-[44px] w-full rounded-lg border border-[#232F43] bg-[#141D2C] pl-9 pr-3 text-sm text-[#F8FAFC] placeholder-[#A6B4C8]/70 focus:border-[#22D3EE]"
            />
          </div>
        </div>

        <div className="lg:col-span-3">
          <label
            htmlFor="service-category-select"
            className="block text-xs font-medium text-[#A6B4C8]"
          >
            Category filter
          </label>
          <select
            id="service-category-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#232F43] bg-[#141D2C] px-3 text-sm text-[#F8FAFC] focus:border-[#22D3EE]"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-4">
          <label
            htmlFor="fault-simulator-select"
            className="flex items-center gap-1.5 text-xs font-medium text-[#FBBF24]"
          >
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            QA Fault Simulation
          </label>
          <select
            id="fault-simulator-select"
            value={simulationMode === 'unavailable-slot' ? 'none' : simulationMode}
            onChange={(e) =>
              onChangeSimulation(e.target.value as FaultSimulationMode)
            }
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#FBBF24]/40 bg-[#141D2C] px-3 text-sm text-[#F8FAFC] focus:border-[#22D3EE]"
          >
            {FAULT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* State rendering: Loading -> Error -> Empty -> Populated */}
      {loading ? (
        <LoadingGrid count={6} />
      ) : error ? (
        <ErrorPanel
          error={error}
          onRetry={onRetry}
          onResetSimulation={
            simulationMode !== 'none'
              ? () => onChangeSimulation('none')
              : undefined
          }
        />
      ) : services.length === 0 ? (
        <EmptyStatePanel
          title="No services returned from API"
          description={
            simulationMode === 'empty'
              ? 'Simulated empty API response received. No fabricated rows were inserted.'
              : 'The service catalog is currently empty. Restore normal mode or reload.'
          }
          actionLabel={
            simulationMode === 'empty' ? 'Restore Normal Mode' : 'Reload Catalog'
          }
          onAction={() =>
            simulationMode === 'empty'
              ? onChangeSimulation('none')
              : onRetry()
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyStatePanel
          title="No matching services"
          description={`No validated services matched "${query}" in category "${category}". Clear filters to inspect all records.`}
          actionLabel="Clear Filters"
          onAction={() => {
            setQuery('');
            setCategory('All');
          }}
        />
      ) : (
        <div
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          data-testid="services-grid"
        >
          {filtered.map((service) => (
            <article
              key={service.service_id}
              className="flex flex-col justify-between rounded-xl border border-[#232F43] bg-[#141D2C] p-5 transition-colors hover:border-[#31425D]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-xs text-[#A6B4C8] tabular-nums">
                    {service.service_id} · {service.category}
                  </p>
                </div>
                <h2 className="mt-2 text-base font-semibold text-[#F8FAFC]">
                  {service.name}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#A6B4C8]">
                  {service.summary}
                </p>
              </div>

              <div className="mt-5 space-y-3 border-t border-[#232F43] pt-4">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#A6B4C8] tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
                    {formatDuration(service.duration_min)} ({service.duration_min} min)
                  </span>
                  <span className="font-mono font-semibold text-[#F8FAFC] tabular-nums">
                    {formatCurrency(service.price)}
                  </span>
                </div>

                <p className="flex items-center gap-1.5 text-xs text-[#A6B4C8]">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-[#34D399]" aria-hidden="true" />
                  <span className="truncate">{formatSlotLabel(service.available_slot)}</span>
                </p>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onInspectService(service)}
                    aria-label={`View details for ${service.name}`}
                    className="min-h-[44px] rounded-lg border border-[#31425D] bg-[#0E1522] px-3 text-sm font-medium text-[#F8FAFC] transition-colors hover:border-[#22D3EE]"
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickBook(service)}
                    aria-label={`Book ${service.name}`}
                    className="min-h-[44px] rounded-lg bg-[#10B981] px-3 text-sm font-semibold text-[#04140E] transition-colors hover:bg-[#34D399]"
                  >
                    Book
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
