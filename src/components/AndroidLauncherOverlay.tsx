import React, { useEffect, useState } from 'react';
import { Search, Mic } from 'lucide-react';

interface AndroidLauncherOverlayProps {
  pageIndex: number;
  onSelectPage: (index: number) => void;
}

const DOCK_APPS = [
  {
    src: '/assets/mainicon/phone_63f6bf4b.png',
    label: 'Phone',
  },
  {
    src: '/assets/mainicon/camera_84268098.png',
    label: 'Camera',
  },
  {
    src: '/assets/mainicon/s3app_d80a1b73.png',
    label: 'Apps',
  },
  {
    src: '/assets/mainicon/messaging_46a2f3fd.png',
    label: 'Messaging',
  },
  {
    src: '/assets/mainicon/browser_3c416b98.png',
    label: 'Browser',
  },
];

export const AndroidLauncherOverlay: React.FC<AndroidLauncherOverlayProps> = ({
  pageIndex,
  onSelectPage,
}) => {
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setClock(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  const timeStr = clock.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateStr = clock.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between pt-16 sm:pt-20 pb-4 sm:pb-6 px-3 sm:px-6">
      {/* Top launcher search & clock preview */}
      <div className="max-w-md w-full mx-auto flex flex-col items-center gap-4 sm:gap-6">
        <div className="w-full h-10 sm:h-11 rounded-full bg-[var(--ui-header-bg)] backdrop-blur-md border border-[var(--ui-header-border)] px-4 flex items-center justify-between text-[var(--ui-header-text)] shadow-lg transition-colors duration-300">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
            <Search className="w-4 h-4 text-[var(--ui-header-muted)] shrink-0" />
            <span className="text-[var(--ui-header-muted)] truncate">Search apps & web</span>
          </div>
          <Mic className="w-4 h-4 text-[var(--ui-header-muted)] shrink-0" />
        </div>

        <div className="text-center select-none [text-shadow:var(--ui-clock-shadow)]">
          <div className="text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums text-[var(--ui-clock-color)] transition-colors duration-300">
            {timeStr}
          </div>
          <div className="text-xs sm:text-sm font-medium text-[var(--ui-clock-sub)] mt-1 transition-colors duration-300">
            {dateStr}
          </div>
        </div>
      </div>

      {/* Bottom home-screen page dots & classic Android 4 dock */}
      <div className="max-w-md w-full mx-auto flex flex-col items-center gap-2.5 sm:gap-3.5 pointer-events-auto pb-[env(safe-area-inset-bottom)]">
        <div
          className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/25 backdrop-blur-sm"
          role="tablist"
          aria-label="Home screen pages"
        >
          {[0, 1, 2, 3, 4].map((idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectPage(idx)}
              aria-label={`Launcher page ${idx + 1}`}
              aria-selected={pageIndex === idx}
              className="min-w-[24px] min-h-[24px] flex items-center justify-center"
            >
              <span
                className={`block transition-all duration-200 rounded-full ${
                  pageIndex === idx
                    ? 'w-5 h-2 bg-white'
                    : 'w-2 h-2 bg-white/45 hover:bg-white/75'
                }`}
              />
            </button>
          ))}
        </div>

        <div className="w-full grid grid-cols-5 gap-2 sm:gap-3 px-2.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl bg-black/35 backdrop-blur-md border border-white/15 shadow-xl">
          {DOCK_APPS.map((item) => (
            <div
              key={item.label}
              className="flex flex-col items-center gap-1 select-none min-w-0"
            >
              <div className="w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center">
                <img
                  src={item.src}
                  alt={item.label}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 sm:w-11 sm:h-11 object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.5)]"
                />
              </div>
              <span className="text-[10px] sm:text-[11px] font-medium text-white/90 truncate max-w-full drop-shadow-sm">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
