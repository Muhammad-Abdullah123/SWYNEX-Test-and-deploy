import { useEffect, useRef } from 'react';
import { Calendar, Check, Clock, DollarSign, X } from 'lucide-react';
import type { BookableService } from '../types/booking';
import {
  formatCurrency,
  formatDuration,
  formatSlotLabel,
  getAllSlotsForService,
} from '../utils/booking';

interface ServiceDetailModalProps {
  service: BookableService | null;
  selectedSlot: string;
  onSelectSlot: (slot: string) => void;
  onClose: () => void;
  onBookService: (service: BookableService, slot: string) => void;
}

export function ServiceDetailModal({
  service,
  selectedSlot,
  onSelectSlot,
  onClose,
  onBookService,
}: ServiceDetailModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!service) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [service, onClose]);

  if (!service) return null;

  const slots = getAllSlotsForService(service);
  const activeSlot = slots.includes(selectedSlot) ? selectedSlot : slots[0] ?? '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-detail-title"
        aria-describedby="service-detail-summary"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#31425D] bg-[#0E1522] p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-[#A6B4C8] tabular-nums">
              {service.service_id} · {service.category} · SYNTHETIC
            </p>
            <h2
              id="service-detail-title"
              className="mt-1.5 text-xl font-semibold text-[#F8FAFC]"
            >
              {service.name}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close service details"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#232F43] bg-[#141D2C] text-[#F8FAFC] transition-colors hover:border-[#31425D]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p
          id="service-detail-summary"
          className="mt-3 text-sm leading-relaxed text-[#A6B4C8]"
        >
          {service.summary}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#232F43] py-4">
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
            <div>
              <p className="text-xs text-[#A6B4C8]">Duration</p>
              <p className="font-mono text-sm font-medium text-[#F8FAFC] tabular-nums">
                {formatDuration(service.duration_min)} ({service.duration_min} min)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <DollarSign className="h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
            <div>
              <p className="text-xs text-[#A6B4C8]">Price (USD)</p>
              <p className="font-mono text-sm font-medium text-[#F8FAFC] tabular-nums">
                {formatCurrency(service.price)}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">Included checklist</h3>
          <ul className="mt-2.5 space-y-2">
            {service.included.map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-sm text-[#A6B4C8]">
                <Check className="h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <fieldset className="mt-6">
          <legend className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
            <Calendar className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
            Available booking slots
          </legend>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {slots.map((slot) => {
              const isSelected = activeSlot === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => onSelectSlot(slot)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[44px] flex-col items-start justify-center rounded-lg border px-3 py-2 text-left transition-colors ${
                    isSelected
                      ? 'border-[#10B981] bg-[#10B981]/15 text-[#F8FAFC]'
                      : 'border-[#232F43] bg-[#141D2C] text-[#A6B4C8] hover:border-[#31425D] hover:text-[#F8FAFC]'
                  }`}
                >
                  <span className="text-sm font-medium">{formatSlotLabel(slot)}</span>
                  <span className="font-mono text-xs text-[#A6B4C8] tabular-nums">
                    {slot}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[#232F43] pt-5 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg border border-[#31425D] bg-transparent px-4 text-sm font-medium text-[#F8FAFC] transition-colors hover:bg-[#141D2C]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onBookService(service, activeSlot)}
            className="min-h-[44px] rounded-lg bg-[#10B981] px-5 text-sm font-semibold text-[#04140E] transition-colors hover:bg-[#34D399]"
          >
            Continue to Booking
          </button>
        </div>
      </div>
    </div>
  );
}
