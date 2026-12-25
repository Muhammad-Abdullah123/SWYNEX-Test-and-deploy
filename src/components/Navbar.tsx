import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppScreen } from '../types/booking';

interface NavbarProps {
  activeScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
  onNewBooking: () => void;
}

const NAV_ITEMS: { id: AppScreen; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'services', label: 'Services' },
  { id: 'booking', label: 'Booking' },
  { id: 'qa-report', label: 'QA Report' },
  { id: 'data-security', label: 'Data Audit' },
];

export function Navbar({ activeScreen, onNavigate, onNewBooking }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        toggleBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleSelect = (screen: AppScreen) => {
    onNavigate(screen);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#232F43] bg-[#0B111C]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="shrink-0 whitespace-nowrap text-left text-xl font-bold tracking-tight text-[#34D399] transition-colors hover:text-[#6EE7B7]"
          aria-label="SlotVerify home"
        >
          SlotVerify
        </button>

        {/* Zone 2: Desktop single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden h-full items-center gap-6 md:flex lg:gap-8"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeScreen === item.id ||
              (activeScreen === 'confirmation' && item.id === 'booking');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex h-full shrink-0 items-center whitespace-nowrap text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#F8FAFC]'
                    : 'text-[#A6B4C8] hover:text-[#F8FAFC]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#10B981]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Menu Button */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNewBooking();
            }}
            className="hidden min-h-[40px] shrink-0 whitespace-nowrap rounded-lg bg-[#10B981] px-4 py-2 text-sm font-semibold text-[#04140E] transition-colors hover:bg-[#34D399] sm:inline-flex sm:items-center"
          >
            New Booking
          </button>

          <button
            ref={toggleBtnRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-panel"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#232F43] bg-[#141D2C] text-[#F8FAFC] transition-colors hover:border-[#31425D] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-panel"
          aria-label="Mobile navigation"
          className="border-t border-[#232F43] bg-[#0E1522] px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive =
                activeScreen === item.id ||
                (activeScreen === 'confirmation' && item.id === 'booking');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#141D2C] text-[#34D399]'
                      : 'text-[#A6B4C8] hover:bg-[#141D2C] hover:text-[#F8FAFC]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="text-xs text-[#34D399]">Current</span>}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNewBooking();
              }}
              className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#10B981] px-4 text-sm font-semibold text-[#04140E] transition-colors hover:bg-[#34D399]"
            >
              New Booking
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
