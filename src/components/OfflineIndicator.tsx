import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full border border-[#e05d38]/40 bg-[#13131a]/95 backdrop-blur-md px-4 py-1.5 text-xs font-semibold text-[#e05d38] shadow-2xl">
      <WifiOff className="h-3.5 w-3.5 text-[#e05d38] animate-pulse" />
      <span>Offline Mode — All changes cached locally in PWA</span>
    </div>
  );
};
