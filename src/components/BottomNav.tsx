import React from 'react';
import { Home, UtensilsCrossed, Camera, Scale, User } from 'lucide-react';

interface BottomNavProps {
  activeTab: 'dashboard' | 'journey' | 'metrics' | 'profile';
  onSelectTab: (tab: 'dashboard' | 'journey' | 'metrics' | 'profile') => void;
  onOpenFoodLogger: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenFoodLogger,
}) => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-[#0c0c10]/95 backdrop-blur-md pb-safe">
      <div className="mx-auto flex h-16 max-w-3xl items-center justify-around px-2">
        {/* Dashboard */}
        <button
          onClick={() => onSelectTab('dashboard')}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition ${
            activeTab === 'dashboard'
              ? 'text-white font-bold'
              : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <Home className={`h-5 w-5 ${activeTab === 'dashboard' ? 'text-[#e05d38]' : ''}`} />
          <span className="text-[10px] mt-1">Today</span>
        </button>

        {/* Progress Journey */}
        <button
          onClick={() => onSelectTab('journey')}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition ${
            activeTab === 'journey'
              ? 'text-white font-bold'
              : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <Camera className={`h-5 w-5 ${activeTab === 'journey' ? 'text-[#d4af37]' : ''}`} />
          <span className="text-[10px] mt-1">Journey</span>
        </button>

        {/* Floating Center "+ Food" Button */}
        <div className="flex-1 flex justify-center -mt-5">
          <button
            onClick={onOpenFoodLogger}
            className="flex h-13 w-13 items-center justify-center rounded-full bg-gradient-to-tr from-[#e05d38] to-[#f0714c] text-white shadow-xl shadow-[#e05d38]/25 hover:scale-105 active:scale-95 transition"
            aria-label="Log food"
            title="Log Indian Food"
          >
            <UtensilsCrossed className="h-6 w-6 stroke-[2.5]" />
          </button>
        </div>

        {/* Body Metrics */}
        <button
          onClick={() => onSelectTab('metrics')}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition ${
            activeTab === 'metrics'
              ? 'text-white font-bold'
              : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <Scale className={`h-5 w-5 ${activeTab === 'metrics' ? 'text-[#6e9975]' : ''}`} />
          <span className="text-[10px] mt-1">Metrics</span>
        </button>

        {/* Profile */}
        <button
          onClick={() => onSelectTab('profile')}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition ${
            activeTab === 'profile'
              ? 'text-white font-bold'
              : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <User className={`h-5 w-5 ${activeTab === 'profile' ? 'text-white' : ''}`} />
          <span className="text-[10px] mt-1">Profile</span>
        </button>
      </div>
    </nav>
  );
};
