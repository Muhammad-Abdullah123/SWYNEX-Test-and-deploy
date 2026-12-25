import { useState } from 'react';
import { Check, CheckCircle2, Copy } from 'lucide-react';
import type { BookingRecord } from '../types/booking';
import { formatCurrency, formatDuration, formatSlotLabel } from '../utils/booking';

interface ConfirmationScreenProps {
  booking: BookingRecord | null;
  onBookAnother: () => void;
  onViewQaReport: () => void;
}

export function ConfirmationScreen({
  booking,
  onBookAnother,
  onViewQaReport,
}: ConfirmationScreenProps) {
  const [copied, setCopied] = useState(false);

  if (!booking) {
    return (
      <div className="rounded-xl border border-[#232F43] bg-[#141D2C] p-8 text-center">
        <h1 className="text-xl font-semibold text-[#F8FAFC]">No active booking confirmation</h1>
        <p className="mt-2 text-sm text-[#A6B4C8]">
          Complete the booking form with valid synthetic inputs to generate a confirmation record.
        </p>
        <button
          type="button"
          onClick={onBookAnother}
          className="mt-5 min-h-[44px] rounded-lg bg-[#10B981] px-5 text-sm font-semibold text-[#04140E] hover:bg-[#34D399]"
        >
          Go to Booking Form
        </button>
      </div>
    );
  }

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(booking.booking_id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-[#10B981]/50 bg-[#0E1522] p-6 sm:p-8"
      >
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#10B981]/15 text-[#34D399]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-xs text-[#34D399]">
              Confirmed · SYNTHETIC SANDBOX RECORD
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#F8FAFC]">
              Booking Confirmed
            </h1>
            <p className="mt-1.5 text-sm text-[#A6B4C8]">
              Your simulated booking passed both client and server validation. No real appointment or charge was created.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#232F43] bg-[#141D2C] px-4 py-3">
          <div>
            <p className="text-xs text-[#A6B4C8]">Reference ID</p>
            <p className="font-mono text-lg font-semibold text-[#22D3EE] tabular-nums">
              {booking.booking_id}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyRef()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#31425D] bg-[#0E1522] px-3.5 text-xs font-medium text-[#F8FAFC] transition-colors hover:border-[#22D3EE]"
          >
            {copied ? (
              <Check className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            {copied ? 'Copied' : 'Copy ID'}
          </button>
        </div>

        <dl className="mt-6 divide-y divide-[#232F43] text-sm">
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-[#A6B4C8]">Service</dt>
            <dd className="font-medium text-[#F8FAFC]">
              {booking.service_id} · {booking.service_name}
            </dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-[#A6B4C8]">Time Slot</dt>
            <dd className="font-mono text-xs text-[#F8FAFC] tabular-nums">
              {formatSlotLabel(booking.selected_slot)} ({booking.selected_slot})
            </dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-[#A6B4C8]">Duration</dt>
            <dd className="font-mono text-[#F8FAFC] tabular-nums">
              {formatDuration(booking.duration_min)} ({booking.duration_min} min)
            </dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-[#A6B4C8]">Synthetic Price</dt>
            <dd className="font-mono font-semibold text-[#34D399] tabular-nums">
              {formatCurrency(booking.price)}
            </dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-[#A6B4C8]">Contact (Synthetic)</dt>
            <dd className="text-right text-[#F8FAFC]">
              {booking.customer_name} · {booking.customer_email} · {booking.customer_phone}
            </dd>
          </div>
          {booking.notes && (
            <div className="flex flex-wrap justify-between gap-2 py-3">
              <dt className="text-[#A6B4C8]">Notes</dt>
              <dd className="max-w-sm text-right text-[#A6B4C8]">{booking.notes}</dd>
            </div>
          )}
        </dl>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onViewQaReport}
            className="min-h-[44px] rounded-lg border border-[#31425D] bg-[#141D2C] px-4 text-sm font-medium text-[#F8FAFC] transition-colors hover:border-[#22D3EE]"
          >
            Inspect QA Report
          </button>
          <button
            type="button"
            onClick={onBookAnother}
            className="min-h-[44px] rounded-lg bg-[#10B981] px-5 text-sm font-semibold text-[#04140E] transition-colors hover:bg-[#34D399]"
          >
            Book Another Service
          </button>
        </div>
      </div>
    </div>
  );
}
