import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Camera, CameraOff, RefreshCw, Zap, ZapOff, AlertCircle } from 'lucide-react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

interface BarcodeCameraScannerProps {
  onDetected: (barcode: string) => void;
  isScanningActive?: boolean;
}

export const BarcodeCameraScanner: React.FC<BarcodeCameraScannerProps> = ({
  onDetected,
  isScanningActive = true,
}) => {
  const containerId = 'swasthya-camera-scanner-reader';
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasTorch, setHasTorch] = useState(false);
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [selectedCameraIndex, setSelectedCameraIndex] = useState(0);
  const lastScannedCodeRef = useRef<string | null>(null);
  const lastScanTimestampRef = useRef<number>(0);

  // Initialize and list cameras
  const startScanningWithCamera = useCallback(async (cameraIdOrFacing: string | { facingMode: string }) => {
    try {
      setErrorMessage(null);

      // Stop existing instance if running
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            await scannerRef.current.stop();
          }
          await scannerRef.current.clear();
        } catch (_) {
          // ignore cleanup error
        }
      }

      const html5QrCode = new Html5Qrcode(containerId, {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.QR_CODE,
        ],
        verbose: false,
      });
      scannerRef.current = html5QrCode;

      const config = {
        fps: 15,
        qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
          const edge = Math.min(viewfinderWidth, viewfinderHeight);
          return {
            width: Math.floor(edge * 0.75),
            height: Math.floor(edge * 0.45),
          };
        },
        aspectRatio: 1.333333,
      };

      await html5QrCode.start(
        cameraIdOrFacing,
        config,
        (decodedText) => {
          const now = Date.now();
          // Debounce same code within 2 seconds
          if (lastScannedCodeRef.current === decodedText && now - lastScanTimestampRef.current < 2000) {
            return;
          }
          lastScannedCodeRef.current = decodedText;
          lastScanTimestampRef.current = now;

          // Haptic feedback if available
          if (navigator.vibrate) {
            try {
              navigator.vibrate([40, 30, 40]);
            } catch (_) {}
          }

          onDetected(decodedText);
        },
        () => {
          // Frame read non-matches are ignored
        }
      );

      setIsRunning(true);

      // Check torch capability
      try {
        const capabilities = html5QrCode.getRunningTrackCameraCapabilities();
        if (capabilities && 'torch' in capabilities) {
          setHasTorch(true);
        } else {
          setHasTorch(false);
        }
      } catch (_) {
        setHasTorch(false);
      }
    } catch (err: unknown) {
      console.warn('Camera scanner initialization error:', err);
      setIsRunning(false);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('NotAllowedError') || msg.includes('Permission')) {
        setErrorMessage('Camera access was denied. Please allow camera permissions in your browser settings.');
      } else if (msg.includes('NotFoundError') || msg.includes('DevicesNotFoundError')) {
        setErrorMessage('No camera device detected on this device. Please use manual barcode entry.');
      } else {
        setErrorMessage('Unable to start live camera stream. You can enter the barcode manually below.');
      }
    }
  }, [onDetected]);

  // Initial load
  useEffect(() => {
    let isMounted = true;

    async function initCameras() {
      try {
        const devices = await Html5Qrcode.getCameras();
        if (!isMounted) return;
        if (devices && devices.length > 0) {
          setCameras(devices);
          // Prefer back/environment camera if available
          const backCamIndex = devices.findIndex((d) =>
            d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('rear') || d.label.toLowerCase().includes('environment')
          );
          const initialIndex = backCamIndex !== -1 ? backCamIndex : 0;
          setSelectedCameraIndex(initialIndex);
          if (isScanningActive) {
            startScanningWithCamera(devices[initialIndex].id);
          }
        } else {
          // Fallback to generic environment facing
          if (isScanningActive) {
            startScanningWithCamera({ facingMode: 'environment' });
          }
        }
      } catch (_) {
        if (isMounted && isScanningActive) {
          startScanningWithCamera({ facingMode: 'environment' });
        }
      }
    }

    initCameras();

    return () => {
      isMounted = false;
      if (scannerRef.current) {
        if (scannerRef.current.isScanning) {
          scannerRef.current.stop().catch(() => {}).then(() => {
            scannerRef.current?.clear().catch(() => {});
          });
        } else {
          scannerRef.current.clear().catch(() => {});
        }
      }
    };
  }, [isScanningActive, startScanningWithCamera]);

  // Flip Camera
  const handleFlipCamera = () => {
    if (cameras.length <= 1) return;
    const nextIndex = (selectedCameraIndex + 1) % cameras.length;
    setSelectedCameraIndex(nextIndex);
    startScanningWithCamera(cameras[nextIndex].id);
  };

  // Toggle Torch
  const handleToggleTorch = async () => {
    if (!scannerRef.current || !hasTorch) return;
    try {
      await scannerRef.current.applyVideoConstraints({
        // @ts-expect-error torch is valid in HTML5 camera track constraints
        advanced: [{ torch: !isTorchOn }],
      });
      setIsTorchOn(!isTorchOn);
    } catch (_) {}
  };

  // Stop / Resume
  const handleToggleStopStart = () => {
    if (isRunning) {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().then(() => {
          setIsRunning(false);
        }).catch(() => {});
      }
    } else {
      if (cameras.length > 0 && cameras[selectedCameraIndex]) {
        startScanningWithCamera(cameras[selectedCameraIndex].id);
      } else {
        startScanningWithCamera({ facingMode: 'environment' });
      }
    }
  };

  return (
    <div className="relative w-full rounded-2xl bg-[#0c0c10] border border-white/[0.08] overflow-hidden flex flex-col items-center shadow-xl">
      {/* Top Camera Controls Overlay */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[11px] text-white font-medium">
          <span className={`w-2 h-2 rounded-full ${isRunning ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`} />
          <span>{isRunning ? 'Camera Active' : 'Camera Paused'}</span>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          {hasTorch && isRunning && (
            <button
              type="button"
              onClick={handleToggleTorch}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition border ${
                isTorchOn
                  ? 'bg-[#e05d38] text-white border-[#e05d38]'
                  : 'bg-black/60 backdrop-blur-md text-white border-white/15 hover:bg-black/80'
              }`}
              title={isTorchOn ? 'Turn Off Flashlight' : 'Turn On Flashlight'}
            >
              {isTorchOn ? <ZapOff className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
            </button>
          )}

          {cameras.length > 1 && (
            <button
              type="button"
              onClick={handleFlipCamera}
              className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md text-white border border-white/15 hover:bg-black/80 flex items-center justify-center transition"
              title="Switch Camera (Front/Rear)"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleStopStart}
            className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md text-white border border-white/15 hover:bg-black/80 flex items-center justify-center transition"
            title={isRunning ? 'Pause Camera' : 'Start Camera'}
          >
            {isRunning ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* html5-qrcode video viewport container */}
      <div className="relative w-full aspect-[4/3] max-h-[360px] bg-black overflow-hidden flex items-center justify-center">
        <div id={containerId} className="w-full h-full object-cover" />

        {/* Reticle Viewfinder Target Overlay */}
        {isRunning && (
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
            {/* Darkened backdrop around targeting reticle */}
            <div className="relative w-[75%] h-[45%] max-w-[280px] max-h-[160px] rounded-2xl border-2 border-[#e05d38]/60 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]">
              {/* Corner Accents */}
              <div className="absolute -top-1 -left-1 w-4 h-4 border-t-3 border-l-3 border-[#e05d38] rounded-tl-lg" />
              <div className="absolute -top-1 -right-1 w-4 h-4 border-t-3 border-r-3 border-[#e05d38] rounded-tr-lg" />
              <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-3 border-l-3 border-[#e05d38] rounded-bl-lg" />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-3 border-r-3 border-[#e05d38] rounded-br-lg" />

              {/* Animated Laser Scanning Line */}
              <div className="absolute inset-x-1 h-0.5 bg-gradient-to-r from-transparent via-[#e05d38] to-transparent shadow-[0_0_10px_#e05d38] animate-[scanLaser_2s_ease-in-out_infinite]" />
            </div>

            <p className="mt-3 text-[11px] font-semibold text-white/90 bg-black/60 px-3 py-1 rounded-full backdrop-blur-sm border border-white/10">
              Align barcode inside the frame
            </p>
          </div>
        )}

        {/* Error Fallback Box */}
        {errorMessage && (
          <div className="absolute inset-0 bg-[#12121a]/95 p-6 flex flex-col items-center justify-center text-center z-10 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-sm">
              <h4 className="text-sm font-bold text-white">Camera Scanner Notice</h4>
              <p className="text-xs text-[#8c8c9e] leading-relaxed">{errorMessage}</p>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => startScanningWithCamera({ facingMode: 'environment' })}
                className="px-4 py-2 rounded-xl bg-[#e05d38] hover:bg-[#c74d29] text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Camera</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Hint */}
      <div className="w-full px-4 py-2 bg-[#13131a] border-t border-white/[0.06] flex items-center justify-between text-[11px] text-[#8c8c9e]">
        <span>Supports UPC, EAN-13, EAN-8 & QR</span>
        <span>Auto-detects instantly</span>
      </div>

      <style>{`
        @keyframes scanLaser {
          0% { top: 5%; opacity: 0.3; }
          50% { top: 92%; opacity: 1; }
          100% { top: 5%; opacity: 0.3; }
        }
        #${containerId} video {
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
          border-radius: 1rem;
        }
      `}</style>
    </div>
  );
};
