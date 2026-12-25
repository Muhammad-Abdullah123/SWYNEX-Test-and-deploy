import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, Clock, FlaskConical, Loader2, ShieldAlert } from 'lucide-react';
import { createBooking, SandboxApiError } from '../services/api';
import type {
  ApiErrorState,
  BookableService,
  BookingRecord,
  FaultSimulationMode,
} from '../types/booking';
import {
  formatCurrency,
  formatDuration,
  formatSlotLabel,
  getAllSlotsForService,
} from '../utils/booking';
import { type BookingFieldErrors, validateBookingInput } from '../utils/validation';
import { ErrorPanel } from './FeedbackStates';

interface BookingScreenProps {
  services: BookableService[];
  initialServiceId: string;
  initialSlot: string;
  onBookingConfirmed: (record: BookingRecord) => void;
  onBackToServices: () => void;
}

export function BookingScreen({
  services,
  initialServiceId,
  initialSlot,
  onBookingConfirmed,
  onBackToServices,
}: BookingScreenProps) {
  const [serviceId, setServiceId] = useState(initialServiceId);
  const [selectedSlot, setSelectedSlot] = useState(initialSlot);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmSynthetic, setConfirmSynthetic] = useState(false);
  const [simulateMode, setSimulateMode] = useState<FaultSimulationMode>('none');

  const [fieldErrors, setFieldErrors] = useState<BookingFieldErrors>({});
  const [apiError, setApiError] = useState<ApiErrorState | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedService = services.find((s) => s.service_id === serviceId) ?? null;
  const availableSlots = selectedService
    ? getAllSlotsForService(selectedService)
    : [];

  useEffect(() => {
    if (initialServiceId) setServiceId(initialServiceId);
  }, [initialServiceId]);

  useEffect(() => {
    if (initialSlot) setSelectedSlot(initialSlot);
  }, [initialSlot]);

  const handleServiceChange = (nextId: string) => {
    setServiceId(nextId);
    const nextSvc = services.find((s) => s.service_id === nextId);
    setSelectedSlot(nextSvc ? nextSvc.available_slot : '');
    setFieldErrors((prev) => ({ ...prev, service_id: undefined, selected_slot: undefined }));
    setApiError(null);
  };

  const submitBooking = async () => {
    setApiError(null);
    const result = validateBookingInput(
      {
        service_id: serviceId,
        selected_slot: selectedSlot,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        notes,
        confirm_synthetic: confirmSynthetic,
      },
      availableSlots.length > 0 ? availableSlots : undefined,
    );

    if (!result.valid) {
      setFieldErrors(result.errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const record = await createBooking(result.sanitized, simulateMode);
      onBookingConfirmed(record);
    } catch (err) {
      if (err instanceof SandboxApiError) {
        setApiError(err.detail);
      } else {
        setApiError({
          code: 'UNKNOWN_ERROR',
          title: 'Booking failed',
          message: 'An unexpected error prevented booking confirmation. Please try again.',
          retryable: true,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submitBooking();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs text-[#A6B4C8]">
          Sandbox Booking Form · Client + Server Validation · SYNTHETIC ONLY
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
          Book a Synthetic Service
        </h1>
        <p className="mt-1 text-sm text-[#A6B4C8]">
          Use placeholder test details only. Do not enter real names, emails, or phone numbers.
        </p>
      </div>

      {apiError && (
        <ErrorPanel
          error={apiError}
          onRetry={apiError.retryable ? () => void submitBooking() : undefined}
          onResetSimulation={
            simulateMode !== 'none'
              ? () => {
                  setSimulateMode('none');
                  setApiError(null);
                }
              : undefined
          }
        />
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 rounded-xl border border-[#232F43] bg-[#0E1522] p-5 sm:p-6 lg:col-span-8"
        >
          {/* Service selection */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="booking-service"
                className="block text-sm font-medium text-[#F8FAFC]"
              >
                Service <span className="text-[#FB7185]" aria-hidden="true">*</span>
              </label>
              <select
                id="booking-service"
                value={serviceId}
                onChange={(e) => handleServiceChange(e.target.value)}
                aria-invalid={Boolean(fieldErrors.service_id)}
                aria-describedby={fieldErrors.service_id ? 'err-service-id' : undefined}
                className={`mt-1.5 min-h-[44px] w-full rounded-lg border bg-[#141D2C] px-3 text-sm text-[#F8FAFC] ${
                  fieldErrors.service_id ? 'border-[#FB7185]' : 'border-[#232F43]'
                }`}
              >
                <option value="">Select a validated service</option>
                {services.map((svc) => (
                  <option key={svc.service_id} value={svc.service_id}>
                    {svc.service_id} — {svc.name} ({formatCurrency(svc.price)})
                  </option>
                ))}
              </select>
              {fieldErrors.service_id && (
                <p id="err-service-id" role="alert" className="mt-1.5 text-xs text-[#FB7185]">
                  {fieldErrors.service_id}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="booking-slot"
                className="block text-sm font-medium text-[#F8FAFC]"
              >
                Available time slot <span className="text-[#FB7185]" aria-hidden="true">*</span>
              </label>
              <select
                id="booking-slot"
                value={selectedSlot}
                onChange={(e) => {
                  setSelectedSlot(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, selected_slot: undefined }));
                }}
                disabled={!selectedService}
                aria-invalid={Boolean(fieldErrors.selected_slot)}
                aria-describedby={fieldErrors.selected_slot ? 'err-slot' : undefined}
                className={`mt-1.5 min-h-[44px] w-full rounded-lg border bg-[#141D2C] px-3 text-sm text-[#F8FAFC] disabled:opacity-50 ${
                  fieldErrors.selected_slot ? 'border-[#FB7185]' : 'border-[#232F43]'
                }`}
              >
                <option value="">
                  {selectedService ? 'Choose a time slot' : 'Select a service first'}
                </option>
                {availableSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {formatSlotLabel(slot)} ({slot})
                  </option>
                ))}
              </select>
              {fieldErrors.selected_slot && (
                <p id="err-slot" role="alert" className="mt-1.5 text-xs text-[#FB7185]">
                  {fieldErrors.selected_slot}
                </p>
              )}
            </div>
          </div>

          {/* Synthetic contact fields */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="customer-name"
                className="block text-sm font-medium text-[#F8FAFC]"
              >
                Full name (synthetic) <span className="text-[#FB7185]" aria-hidden="true">*</span>
              </label>
              <input
                id="customer-name"
                type="text"
                autoComplete="off"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, customer_name: undefined }));
                }}
                placeholder="e.g. Alex Rivera"
                aria-invalid={Boolean(fieldErrors.customer_name)}
                aria-describedby={fieldErrors.customer_name ? 'err-name' : undefined}
                className={`mt-1.5 min-h-[44px] w-full rounded-lg border bg-[#141D2C] px-3 text-sm text-[#F8FAFC] placeholder-[#A6B4C8]/65 ${
                  fieldErrors.customer_name ? 'border-[#FB7185]' : 'border-[#232F43]'
                }`}
              />
              {fieldErrors.customer_name && (
                <p id="err-name" role="alert" className="mt-1.5 text-xs text-[#FB7185]">
                  {fieldErrors.customer_name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="customer-email"
                className="block text-sm font-medium text-[#F8FAFC]"
              >
                Email (synthetic) <span className="text-[#FB7185]" aria-hidden="true">*</span>
              </label>
              <input
                id="customer-email"
                type="email"
                autoComplete="off"
                value={customerEmail}
                onChange={(e) => {
                  setCustomerEmail(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, customer_email: undefined }));
                }}
                placeholder="e.g. alex.rivera@example.test"
                aria-invalid={Boolean(fieldErrors.customer_email)}
                aria-describedby={fieldErrors.customer_email ? 'err-email' : undefined}
                className={`mt-1.5 min-h-[44px] w-full rounded-lg border bg-[#141D2C] px-3 text-sm text-[#F8FAFC] placeholder-[#A6B4C8]/65 ${
                  fieldErrors.customer_email ? 'border-[#FB7185]' : 'border-[#232F43]'
                }`}
              />
              {fieldErrors.customer_email && (
                <p id="err-email" role="alert" className="mt-1.5 text-xs text-[#FB7185]">
                  {fieldErrors.customer_email}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="customer-phone"
                className="block text-sm font-medium text-[#F8FAFC]"
              >
                Phone placeholder <span className="text-[#FB7185]" aria-hidden="true">*</span>
              </label>
              <input
                id="customer-phone"
                type="tel"
                autoComplete="off"
                value={customerPhone}
                onChange={(e) => {
                  setCustomerPhone(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, customer_phone: undefined }));
                }}
                placeholder="e.g. 555-0142"
                aria-invalid={Boolean(fieldErrors.customer_phone)}
                aria-describedby={fieldErrors.customer_phone ? 'err-phone' : undefined}
                className={`mt-1.5 min-h-[44px] w-full rounded-lg border bg-[#141D2C] px-3 text-sm text-[#F8FAFC] placeholder-[#A6B4C8]/65 ${
                  fieldErrors.customer_phone ? 'border-[#FB7185]' : 'border-[#232F43]'
                }`}
              />
              {fieldErrors.customer_phone && (
                <p id="err-phone" role="alert" className="mt-1.5 text-xs text-[#FB7185]">
                  {fieldErrors.customer_phone}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="booking-fault-mode"
                className="flex items-center gap-1.5 text-sm font-medium text-[#FBBF24]"
              >
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                Submit Fault Mode (QA)
              </label>
              <select
                id="booking-fault-mode"
                value={simulateMode}
                onChange={(e) => {
                  setSimulateMode(e.target.value as FaultSimulationMode);
                  setApiError(null);
                }}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#FBBF24]/40 bg-[#141D2C] px-3 text-sm text-[#F8FAFC]"
              >
                <option value="none">Normal (201 Created)</option>
                <option value="unavailable-slot">Unavailable Slot (409 Conflict)</option>
                <option value="500">Server Error (500)</option>
                <option value="404">Not Found (404)</option>
                <option value="network">Network Unavailable</option>
                <option value="timeout">Request Timeout</option>
                <option value="invalid-schema">Invalid Response Structure</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="booking-notes"
              className="block text-sm font-medium text-[#F8FAFC]"
            >
              Notes (optional, max 300 chars)
            </label>
            <textarea
              id="booking-notes"
              rows={3}
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional access instructions (no personal or sensitive data)"
              className="mt-1.5 w-full rounded-lg border border-[#232F43] bg-[#141D2C] px-3 py-2.5 text-sm text-[#F8FAFC] placeholder-[#A6B4C8]/65"
            />
          </div>

          <div>
            <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg border border-[#232F43] bg-[#141D2C] p-3">
              <input
                id="confirm-synthetic"
                type="checkbox"
                checked={confirmSynthetic}
                onChange={(e) => {
                  setConfirmSynthetic(e.target.checked);
                  setFieldErrors((prev) => ({
                    ...prev,
                    confirm_synthetic: undefined,
                  }));
                }}
                aria-invalid={Boolean(fieldErrors.confirm_synthetic)}
                aria-describedby={
                  fieldErrors.confirm_synthetic ? 'err-synthetic' : undefined
                }
                className="mt-0.5 h-5 w-5 shrink-0 accent-[#10B981]"
              />
              <span className="text-sm text-[#A6B4C8]">
                I confirm this booking uses <strong className="text-[#F8FAFC]">synthetic practice data</strong> only and does not represent a real reservation or payment.
              </span>
            </label>
            {fieldErrors.confirm_synthetic && (
              <p id="err-synthetic" role="alert" className="mt-1.5 text-xs text-[#FB7185]">
                {fieldErrors.confirm_synthetic}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-[#232F43] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={onBackToServices}
              className="min-h-[44px] rounded-lg border border-[#31425D] px-4 text-sm font-medium text-[#F8FAFC] transition-colors hover:bg-[#141D2C]"
            >
              Back to Services
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#10B981] px-6 text-sm font-semibold text-[#04140E] transition-colors hover:bg-[#34D399] disabled:opacity-60"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {submitting ? 'Submitting Booking…' : 'Confirm Synthetic Booking'}
            </button>
          </div>
        </form>

        {/* Sticky order summary panel */}
        <aside className="rounded-xl border border-[#232F43] bg-[#141D2C] p-5 lg:col-span-4">
          <h2 className="text-base font-semibold text-[#F8FAFC]">Booking Summary</h2>
          {selectedService ? (
            <div className="mt-4 space-y-4">
              <div className="border-b border-[#232F43] pb-4">
                <p className="font-mono text-xs text-[#A6B4C8] tabular-nums">
                  {selectedService.service_id} · {selectedService.category}
                </p>
                <p className="mt-1 text-base font-semibold text-[#F8FAFC]">
                  {selectedService.name}
                </p>
              </div>
              <dl className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#A6B4C8]">
                    <Clock className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
                    Duration
                  </dt>
                  <dd className="font-mono text-[#F8FAFC] tabular-nums">
                    {formatDuration(selectedService.duration_min)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#A6B4C8]">
                    <Calendar className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                    Slot
                  </dt>
                  <dd className="text-right font-mono text-xs text-[#F8FAFC] tabular-nums">
                    {selectedSlot ? formatSlotLabel(selectedSlot) : 'Not selected'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-[#232F43] pt-3">
                  <dt className="font-medium text-[#F8FAFC]">Estimated Total</dt>
                  <dd className="font-mono text-lg font-semibold text-[#34D399] tabular-nums">
                    {formatCurrency(selectedService.price)}
                  </dd>
                </div>
              </dl>
              <p className="text-xs leading-relaxed text-[#A6B4C8]">
                No payment is collected. Bookings remain strictly in memory for this local sandbox session.
              </p>
            </div>
          ) : (
            <div className="mt-4 flex items-start gap-2.5 text-sm text-[#A6B4C8]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" aria-hidden="true" />
              <p>Select a service from the form to review duration, time slot, and price.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
