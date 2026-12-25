import { useCallback, useEffect, useState } from 'react';
import { BookingScreen } from './components/BookingScreen';
import { ConfirmationScreen } from './components/ConfirmationScreen';
import { DataSecurityScreen } from './components/DataSecurityScreen';
import { Navbar } from './components/Navbar';
import { OverviewScreen } from './components/OverviewScreen';
import { QaReportScreen } from './components/QaReportScreen';
import { ServiceDetailModal } from './components/ServiceDetailModal';
import { ServicesScreen } from './components/ServicesScreen';
import { INITIAL_QA_CASES, RECORDED_RUN_META } from './data/recordedQaResults';
import {
  fetchBookings,
  fetchDataAudit,
  fetchServices,
  SandboxApiError,
} from './services/api';
import type {
  ApiErrorState,
  AppScreen,
  AuditResponse,
  BookableService,
  BookingRecord,
  FaultSimulationMode,
} from './types/booking';

export default function App() {
  const [activeScreen, setActiveScreen] = useState<AppScreen>('overview');
  const [services, setServices] = useState<BookableService[]>([]);
  const [flaggedExcluded, setFlaggedExcluded] = useState(0);
  const [audit, setAudit] = useState<AuditResponse | null>(null);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [servicesError, setServicesError] = useState<ApiErrorState | null>(null);
  const [simulationMode, setSimulationMode] =
    useState<FaultSimulationMode>('none');

  const [detailService, setDetailService] = useState<BookableService | null>(null);
  const [detailSlot, setDetailSlot] = useState('');
  const [bookingServiceId, setBookingServiceId] = useState('');
  const [bookingSlot, setBookingSlot] = useState('');
  const [latestBooking, setLatestBooking] = useState<BookingRecord | null>(null);

  const loadServices = useCallback(async (mode: FaultSimulationMode) => {
    setLoadingServices(true);
    setServicesError(null);
    try {
      const payload = await fetchServices(mode);
      setServices(payload.services);
      setFlaggedExcluded(payload.flaggedExcluded);
    } catch (err) {
      if (err instanceof SandboxApiError) {
        setServicesError(err.detail);
      } else {
        setServicesError({
          code: 'UNKNOWN_ERROR',
          title: 'Could not load services',
          message: 'An unexpected error occurred while reading the local service catalog.',
          retryable: true,
        });
      }
      setServices([]);
    } finally {
      setLoadingServices(false);
    }
  }, []);

  const loadAuxiliary = useCallback(async () => {
    try {
      const [auditRes, bookingRes] = await Promise.all([
        fetchDataAudit(),
        fetchBookings(),
      ]);
      setAudit(auditRes);
      setBookings(bookingRes);
    } catch {
      // Non-blocking secondary load; primary screens remain usable
    }
  }, []);

  useEffect(() => {
    void loadServices(simulationMode);
  }, [loadServices, simulationMode]);

  useEffect(() => {
    void loadAuxiliary();
  }, [loadAuxiliary]);

  const handleInspectService = (service: BookableService) => {
    setDetailService(service);
    setDetailSlot(service.available_slot);
  };

  const handleProceedToBooking = (service: BookableService, slot: string) => {
    setDetailService(null);
    setBookingServiceId(service.service_id);
    setBookingSlot(slot || service.available_slot);
    setActiveScreen('booking');
  };

  const handleBookingConfirmed = (record: BookingRecord) => {
    setLatestBooking(record);
    setBookings((prev) => [record, ...prev]);
    setActiveScreen('confirmation');
  };

  const handleNewBooking = () => {
    if (!bookingServiceId && services.length > 0) {
      setBookingServiceId(services[0].service_id);
      setBookingSlot(services[0].available_slot);
    }
    setActiveScreen('booking');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#090E17] text-[#F8FAFC]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Navbar
        activeScreen={activeScreen}
        onNavigate={setActiveScreen}
        onNewBooking={handleNewBooking}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8"
      >
        {activeScreen === 'overview' && (
          <OverviewScreen
            services={services}
            audit={audit}
            bookings={bookings}
            qaCases={INITIAL_QA_CASES}
            onNavigate={setActiveScreen}
            onInspectService={handleInspectService}
          />
        )}

        {activeScreen === 'services' && (
          <ServicesScreen
            services={services}
            flaggedExcluded={flaggedExcluded}
            loading={loadingServices}
            error={servicesError}
            simulationMode={simulationMode}
            onChangeSimulation={setSimulationMode}
            onRetry={() => void loadServices(simulationMode)}
            onInspectService={handleInspectService}
            onQuickBook={(svc) => handleProceedToBooking(svc, svc.available_slot)}
          />
        )}

        {activeScreen === 'booking' && (
          <BookingScreen
            services={services}
            initialServiceId={bookingServiceId}
            initialSlot={bookingSlot}
            onBookingConfirmed={handleBookingConfirmed}
            onBackToServices={() => setActiveScreen('services')}
          />
        )}

        {activeScreen === 'confirmation' && (
          <ConfirmationScreen
            booking={latestBooking}
            onBookAnother={() => setActiveScreen('booking')}
            onViewQaReport={() => setActiveScreen('qa-report')}
          />
        )}

        {activeScreen === 'qa-report' && (
          <QaReportScreen
            qaCases={INITIAL_QA_CASES}
            runMeta={RECORDED_RUN_META}
            onJumpToPreview={() => setActiveScreen('services')}
          />
        )}

        {activeScreen === 'data-security' && (
          <DataSecurityScreen audit={audit} />
        )}
      </main>

      <footer className="border-t border-[#232F43] bg-[#0B111C] px-4 py-5 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 text-xs text-[#A6B4C8] sm:flex-row sm:items-center sm:justify-between">
          <p>
            SlotVerify Service Booking Sandbox · All records are <span className="font-medium text-[#F8FAFC]">SYNTHETIC</span> practice data.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveScreen('qa-report')}
              className="hover:text-[#F8FAFC] hover:underline"
            >
              QA Report
            </button>
            <button
              type="button"
              onClick={() => setActiveScreen('data-security')}
              className="hover:text-[#F8FAFC] hover:underline"
            >
              Security & Data Audit
            </button>
          </div>
        </div>
      </footer>

      <ServiceDetailModal
        service={detailService}
        selectedSlot={detailSlot}
        onSelectSlot={setDetailSlot}
        onClose={() => setDetailService(null)}
        onBookService={handleProceedToBooking}
      />
    </div>
  );
}
