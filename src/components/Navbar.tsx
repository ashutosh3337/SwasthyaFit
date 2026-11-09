import React from 'react';
import { Flame, Sun, Moon, User as UserIcon, Cloud, CloudOff, LogIn } from 'lucide-react';
import { AppUser, UserProfile } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  profile: UserProfile;
  currentUser: AppUser | null;
  streak: number;
  currentTheme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenProfile: () => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  profile,
  currentUser,
  streak,
  currentTheme,
  onToggleTheme,
  onOpenProfile,
  onOpenAuth,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#0c0c10]/90 backdrop-blur-md pt-safe">
      <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#e05d38] via-[#d4af37] to-[#6e9975] p-[1.5px] shadow-lg shadow-[#e05d38]/10">
            <div className="flex h-full w-full items-center justify-center rounded-[14px] bg-[#0a0a0d] font-black text-white text-base">
              S
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-black text-base tracking-tight text-white">
                Swasthya<span className="text-[#e05d38]">Fit</span>
              </span>
              <span className="rounded-md bg-[#e05d38]/10 px-1.5 py-0.2 text-[10px] font-bold text-[#e05d38] border border-[#e05d38]/20">
                PRO
              </span>
            </div>
            <span className="text-[10px] text-zinc-400 block -mt-0.5 tracking-wide">
              Nutrition & Body Architecture
            </span>
          </div>
        </div>

        {/* Right Actions: Cloud Sync + Install + Streak + Auth/Profile */}
        <div className="flex items-center gap-2">
          {/* Cloud Sync Status Pill */}
          {currentUser ? (
            <div
              onClick={onOpenProfile}
              className="cursor-pointer hidden sm:flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-400"
              title={`Logged in as ${currentUser.email || currentUser.phoneNumber || 'User'}`}
            >
              <Cloud className="h-3.5 w-3.5" />
              <span>Cloud Synced</span>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 rounded-full bg-white/[0.05] border border-white/[0.1] px-2.5 py-1 text-[11px] font-semibold text-zinc-300 hover:text-white hover:bg-white/[0.08] transition active:scale-95"
            >
              <LogIn className="h-3 w-3 text-[#e05d38]" />
              <span>Sign In</span>
            </button>
          )}

          {/* PWA Install Button */}
          <PWAInstallButton variant="header" />

          {/* Streak Badge */}
          <div className="flex items-center gap-1 bg-[#d4af37]/10 border border-[#d4af37]/25 text-[#d4af37] px-2.5 py-1 rounded-full text-xs font-bold">
            <Flame className="h-3.5 w-3.5 fill-[#d4af37]" />
            <span>{streak}</span>
          </div>

          {/* User Profile Avatar */}
          <button
            onClick={onOpenProfile}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] border border-white/[0.1] text-xs font-bold text-white hover:border-[#e05d38] transition active:scale-95"
            aria-label="Profile and settings"
            title="Profile & Settings"
          >
            {currentUser?.photoURL ? (
              <img
                src={currentUser.photoURL}
                alt="Profile"
                className="h-full w-full rounded-xl object-cover"
              />
            ) : profile.name ? (
              profile.name[0].toUpperCase()
            ) : (
              <UserIcon className="h-4 w-4 text-zinc-300" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
