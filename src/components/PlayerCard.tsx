import React from 'react';
import { Player } from '../types/game';
import { DessertEmblem } from './DessertEmblem';

interface PlayerCardProps {
  player: Player;
  currentGen: number;
  size?: 'pitch' | 'md' | 'lg';
  selected?: boolean;
  onClick?: () => void;
  mismatchWarning?: boolean;
  showMaxTag?: boolean;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({
  player,
  currentGen,
  size = 'md',
  selected = false,
  onClick,
  mismatchWarning = false,
  showMaxTag = false,
}) => {
  const isLegend = player.rarity === 'legend';
  const isStar = player.rarity === 'star';

  const frameGradient = isLegend
    ? 'from-[#422006] via-[#92400E] to-[#1F0F05] border-amber-300/90 shadow-[0_10px_28px_rgba(251,191,36,0.28)]'
    : isStar
      ? 'from-[#0C4A6E] via-[#0369A1] to-[#082F49] border-sky-300/85 shadow-[0_10px_25px_rgba(56,189,248,0.22)]'
      : 'from-[#3B1E12] via-[#5C2E1B] to-[#241008] border-amber-500/60 shadow-[0_8px_20px_rgba(0,0,0,0.45)]';

  const genColor = isLegend
    ? 'text-amber-200'
    : isStar
      ? 'text-sky-200'
      : 'text-amber-300';

  if (size === 'pitch') {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`group relative flex flex-col items-center justify-between w-[74px] sm:w-[92px] h-[98px] sm:h-[120px] rounded-xl border-2 bg-gradient-to-b ${frameGradient} p-1.5 transition-transform duration-150 hover:-translate-y-1 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer select-none ${
          selected ? 'ring-2 ring-white scale-105 -translate-y-1' : ''
        }`}
      >
        <div className="fc-card-sheen pointer-events-none absolute inset-0 rounded-[10px]" />

        {/* Top GEN + Position */}
        <div className="relative z-10 flex w-full items-start justify-between px-0.5 leading-none">
          <div className="flex flex-col items-start">
            <span className={`font-display text-lg sm:text-2xl font-extrabold tracking-tight tabular-nums ${genColor}`}>
              {currentGen}
            </span>
            <span className="text-[9px] sm:text-[10px] font-bold tracking-wide text-amber-100/90">
              {player.position}
            </span>
          </div>
          {isLegend && (
            <span className="text-[9px] font-extrabold text-amber-200 tracking-tighter">EFS</span>
          )}
          {isStar && (
            <span className="text-[9px] font-extrabold text-sky-200 tracking-tighter">YLD</span>
          )}
        </div>

        {/* Center Dessert Crest */}
        <div className="relative z-10 flex items-center justify-center my-auto">
          <DessertEmblem motif={player.motif} className="w-8 h-8 sm:w-11 sm:h-11 drop-shadow-md transition-transform group-hover:scale-105" />
        </div>

        {/* Bottom Nameplate */}
        <div className="relative z-10 w-full rounded-md bg-black/45 px-1 py-0.5 text-center border border-white/10">
          <p className="truncate text-[9px] sm:text-[11px] font-bold text-[#FFF8F0]">
            {player.shortName}
          </p>
        </div>

        {mismatchWarning && (
          <span
            title="Doğal pozisyon dışı"
            className="absolute -top-1.5 -right-1.5 z-20 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white border border-white/80"
          >
            !
          </span>
        )}
      </button>
    );
  }

  const cardWidth = size === 'lg' ? 'w-44 h-60' : 'w-36 h-48';

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`relative flex flex-col justify-between ${cardWidth} rounded-2xl border-2 bg-gradient-to-b ${frameGradient} p-3 transition-transform duration-150 select-none ${
        onClick ? 'cursor-pointer hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300' : ''
      } ${selected ? 'ring-2 ring-white' : ''}`}
    >
      <div className="fc-card-sheen pointer-events-none absolute inset-0 rounded-[14px]" />

      <div className="relative z-10 flex items-start justify-between">
        <div className="flex flex-col leading-none">
          <span className={`font-display text-3xl font-extrabold tabular-nums ${genColor}`}>
            {currentGen}
          </span>
          <span className="mt-0.5 text-xs font-bold text-amber-100/90">{player.position}</span>
        </div>
        <div className="text-right leading-tight">
          <span className="block text-[10px] font-bold tracking-wide text-amber-100/80">
            {isLegend ? 'NADİR EFSANE' : isStar ? 'YILDIZ' : 'TATLI LİGİ'}
          </span>
          {showMaxTag && (
            <span className="block text-[10px] font-semibold text-white/70 tabular-nums">
              Maks {player.maxGen}
            </span>
          )}
        </div>
      </div>

      <div className="relative z-10 flex flex-1 items-center justify-center">
        <DessertEmblem motif={player.motif} className={size === 'lg' ? 'w-20 h-20 drop-shadow-lg' : 'w-14 h-14 drop-shadow-md'} />
      </div>

      <div className="relative z-10 rounded-lg bg-black/45 px-2 py-1.5 text-center border border-white/10">
        <p className="truncate text-xs font-extrabold tracking-tight text-[#FFF8F0]">
          {player.name}
        </p>
      </div>
    </div>
  );
};
