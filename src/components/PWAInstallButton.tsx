import React, { useState } from 'react';
import { Download, Share2, PlusSquare, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'header' | 'banner' | 'settings' }> = ({
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // If already installed in standalone mode, hide
  if (isInstalled) {
    return null;
  }

  // Desktop / Chromium / Android Web APK flow
  if (isInstallable) {
    if (variant === 'settings') {
      return (
        <button
          onClick={install}
          className="flex w-full items-center justify-between rounded-xl bg-[#e05d38] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#e05d38]/20 hover:bg-[#d0532f] transition active:scale-[0.98]"
        >
          <span className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Install SwasthyaFit App
          </span>
          <span className="rounded-md bg-white/20 px-2 py-0.5 text-xs font-bold">PWA Ready</span>
        </button>
      );
    }

    return (
      <button
        onClick={install}
        className="flex items-center gap-1.5 rounded-full bg-[#e05d38] px-3 py-1.5 text-xs font-bold text-white shadow-md shadow-[#e05d38]/20 hover:bg-[#d0532f] transition active:scale-95"
        title="Install app to your home screen"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Install App</span>
      </button>
    );
  }

  // iOS Safari flow
  if (isIOS) {
    return (
      <>
        {variant === 'settings' ? (
          <button
            onClick={() => setShowIOSGuide(true)}
            className="flex w-full items-center justify-between rounded-xl border border-white/[0.08] bg-[#1a1a24] px-4 py-3 text-sm font-medium text-stone-200 hover:bg-[#20202c] transition"
          >
            <span className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-[#e05d38]" />
              Add to iPhone / iPad Home Screen
            </span>
            <span className="text-xs text-stone-400">iOS Guide →</span>
          </button>
        ) : (
          <button
            onClick={() => setShowIOSGuide(true)}
            className="flex items-center gap-1.5 rounded-full border border-[#e05d38]/30 bg-[#e05d38]/10 px-3 py-1.5 text-xs font-medium text-[#e05d38] hover:bg-[#e05d38]/20 transition active:scale-95"
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Install on iOS</span>
          </button>
        )}

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
            <div className="relative w-full max-w-sm rounded-3xl border border-white/[0.08] bg-[#13131a] p-6 text-stone-100 shadow-2xl">
              <button
                onClick={() => setShowIOSGuide(false)}
                className="absolute right-4 top-4 rounded-full p-1.5 text-stone-400 hover:bg-white/[0.06] hover:text-white"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e05d38] text-white font-black text-xl shadow-md">
                  S
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Install on iPhone / iPad</h3>
                  <p className="text-xs text-stone-400">Add SwasthyaFit to your home screen</p>
                </div>
              </div>

              <div className="mt-5 space-y-3 text-xs text-stone-300">
                <div className="flex items-start gap-3 rounded-2xl bg-[#1a1a24] p-3 border border-white/[0.04]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e05d38]/20 font-bold text-[#e05d38]">
                    1
                  </span>
                  <div>
                    Tap the <strong className="text-white">Share</strong> button (
                    <Share2 className="inline h-3.5 w-3.5 text-[#e05d38]" />) in the Safari bottom toolbar.
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl bg-[#1a1a24] p-3 border border-white/[0.04]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e05d38]/20 font-bold text-[#e05d38]">
                    2
                  </span>
                  <div>
                    Scroll down and tap <strong className="text-white">Add to Home Screen</strong> (
                    <PlusSquare className="inline h-3.5 w-3.5 text-[#e05d38]" />).
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl bg-[#1a1a24] p-3 border border-white/[0.04]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e05d38]/20 font-bold text-[#e05d38]">
                    3
                  </span>
                  <div>
                    Tap <strong className="text-white">Add</strong> in the top right. SwasthyaFit will launch full-screen like a native app with offline support!
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full rounded-xl bg-[#e05d38] py-2.5 text-sm font-bold text-white hover:bg-[#d0532f] transition"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
