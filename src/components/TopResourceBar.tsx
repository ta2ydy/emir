import React from 'react';
import { Volume2, VolumeX, ArrowLeft } from 'lucide-react';
import { ScreenId } from '../types/game';
import { GoldChocolateIcon, WaferIcon } from './DessertEmblem';

interface TopResourceBarProps {
  teamGen: number;
  waferPieces: number;
  goldChocolates: number;
  isMuted: boolean;
  onToggleMute: () => void;
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
}

export const TopResourceBar: React.FC<TopResourceBarProps> = ({
  teamGen,
  waferPieces,
  goldChocolates,
  isMuted,
  onToggleMute,
  activeScreen,
  onNavigate,
}) => {
  const navItems: { id: ScreenId; label: string }[] = [
    { id: 'home', label: 'Ana Merkez' },
    { id: 'squad', label: 'Kadro' },
    { id: 'store', label: 'Mağaza' },
    { id: 'draft', label: 'Draft' },
    { id: 'tournament', label: 'Turnuva' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-amber-500/20 bg-[#1A0D08]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        {/* Left: Brand & Back */}
        <div className="flex items-center gap-3 shrink-0">
          {activeScreen !== 'home' && (
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/25 bg-[#2A160E] text-amber-200 transition-colors hover:bg-[#3A2015] cursor-pointer"
              aria-label="Ana Merkeze Dön"
              title="Ana Merkeze Dön"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-amber-300">
              ŞEKER LİGİ FC
            </span>
          </button>
        </div>

        {/* Center: Clean Navigation */}
        <nav className="hidden md:flex items-center gap-1 rounded-xl bg-[#27140D] p-1 border border-amber-500/15">
          {navItems.map((item) => {
            const active = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-[#1A0D08] shadow-sm'
                    : 'text-amber-100/75 hover:text-amber-100 hover:bg-white/5'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Resources + Mute */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Team GEN */}
          <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-gradient-to-b from-[#3A1E11] to-[#231109] px-2.5 py-1.5">
            <span className="text-[10px] font-bold text-amber-200/80 whitespace-nowrap">TAKIM GEN</span>
            <span className="font-display text-xl font-extrabold leading-none text-amber-300 tabular-nums">
              {teamGen}
            </span>
          </div>

          {/* Wafer Pieces */}
          <div
            className="flex items-center gap-1.5 rounded-xl border border-amber-500/25 bg-[#2A160E] px-2.5 py-1.5"
            title="Gofret Parçası"
          >
            <WaferIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
            <div className="leading-none">
              <span className="hidden lg:block text-[9px] font-semibold text-amber-200/70 whitespace-nowrap">
                Gofret Parçası
              </span>
              <span className="font-mono-num text-xs sm:text-sm font-bold text-amber-100 tabular-nums">
                {waferPieces}
              </span>
            </div>
          </div>

          {/* Gold Chocolates */}
          <div
            className="flex items-center gap-1.5 rounded-xl border border-yellow-400/30 bg-[#2A160E] px-2.5 py-1.5"
            title="Yenilebilir Altın Çikolata"
          >
            <GoldChocolateIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
            <div className="leading-none">
              <span className="hidden lg:block text-[9px] font-semibold text-yellow-200/75 whitespace-nowrap">
                Altın Çikolata
              </span>
              <span className="font-mono-num text-xs sm:text-sm font-bold text-yellow-200 tabular-nums">
                {goldChocolates}
              </span>
            </div>
          </div>

          {/* Mute / Unmute */}
          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-amber-500/25 bg-[#2A160E] px-2.5 text-xs font-semibold text-amber-100 transition-colors hover:bg-[#3A2015] whitespace-nowrap shrink-0 cursor-pointer"
            title={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
            aria-label={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
          >
            {isMuted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
            <span className="hidden xl:inline">{isMuted ? 'Sesi Aç' : 'Sesi Kapat'}</span>
          </button>
        </div>
      </div>

      {/* Mobile bottom-strip sub-nav inside header only on small screens */}
      <div className="flex md:hidden border-t border-amber-500/15 bg-[#1E0F09] px-2 py-1.5 gap-1 overflow-x-auto">
        {navItems.map((item) => {
          const active = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex-1 px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-amber-500 text-[#1A0D08]'
                  : 'text-amber-100/75 hover:text-amber-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};
