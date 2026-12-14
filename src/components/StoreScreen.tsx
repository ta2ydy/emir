import React from 'react';
import { CheckCircle2, Crown, Sparkles, Users } from 'lucide-react';
import { STORE_LEGENDS, STORE_STARS } from '../data/players';
import { Player, SaveData, ScreenId } from '../types/game';
import { GoldChocolateIcon } from './DessertEmblem';
import { PlayerCard } from './PlayerCard';

interface StoreScreenProps {
  saveData: SaveData;
  onBuyPlayer: (player: Player) => void;
  onNavigate: (screen: ScreenId) => void;
}

export const StoreScreen: React.FC<StoreScreenProps> = ({
  saveData,
  onBuyPlayer,
  onNavigate,
}) => {
  const renderStoreCard = (player: Player) => {
    const owned = saveData.ownedPlayerIds.includes(player.id);
    const cost = player.storeCost ?? 10;
    const canAfford = saveData.goldChocolates >= cost;
    const currentGen = saveData.playerGens[player.id] ?? player.baseGen;

    return (
      <div
        key={player.id}
        className="flex flex-col justify-between rounded-2xl border border-amber-500/25 bg-[#23120B] p-4 shadow-lg"
      >
        <div className="flex flex-col items-center">
          <PlayerCard player={player} currentGen={currentGen} size="md" showMaxTag />
          <p className="mt-3 text-center text-xs leading-relaxed text-amber-100/75 min-h-[3.2rem]">
            {player.description}
          </p>
        </div>

        <div className="mt-4 border-t border-amber-500/15 pt-3">
          {owned ? (
            <div className="space-y-2">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Kulübünde Mevcut
              </div>
              <button
                type="button"
                onClick={() => onNavigate('squad')}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 py-2 text-xs font-bold text-emerald-200 transition-colors hover:bg-emerald-500/25 cursor-pointer"
              >
                <Users className="h-3.5 w-3.5" />
                Kadroda Kullan
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onBuyPlayer(player)}
              className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs font-extrabold transition-all cursor-pointer ${
                canAfford
                  ? 'bg-gradient-to-r from-yellow-300 via-amber-400 to-amber-500 text-[#1A0B06] hover:brightness-105 active:scale-95 shadow-md'
                  : 'bg-white/10 text-white/40 cursor-not-allowed'
              }`}
            >
              <GoldChocolateIcon className="h-4 w-4 shrink-0" />
              <span>{cost} Altın Çikolata ile Transfer Et</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-8">
      {/* Store Banner */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-amber-400/30 bg-gradient-to-r from-[#341A0F] via-[#26120A] to-[#1D0E08] p-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            TATLI TRANSFER MAĞAZASI
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-amber-100/80">
            Turnuva şampiyonluklarından kazandığın Yenilebilir Altın Çikolatalar ile süper yıldızları ve efsaneleri transfer et.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-yellow-400/40 bg-[#180B06] px-4 py-3 shrink-0 self-start sm:self-auto">
          <GoldChocolateIcon className="h-7 w-7" />
          <div>
            <span className="block text-[10px] font-bold text-yellow-200/80">BAKİYEN</span>
            <span className="font-display text-2xl font-extrabold text-yellow-300 tabular-nums">
              {saveData.goldChocolates} Altın Çikolata
            </span>
          </div>
        </div>
      </section>

      {/* Tier 1: 120 GEN Yıldızlar */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-400/20 pb-2.5">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-sky-300" />
            <h2 className="font-display text-2xl font-extrabold text-white tracking-wide">
              120 GEN YILDIZLAR
            </h2>
          </div>
          <span className="text-xs font-bold text-sky-300">
            Her biri 10 Yenilebilir Altın Çikolata · Maksimum 126 GEN
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {STORE_STARS.map(renderStoreCard)}
        </div>
      </section>

      {/* Tier 2: 126 GEN Nadir Efsaneler */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/25 pb-2.5">
          <div className="flex items-center gap-2.5">
            <Crown className="h-5 w-5 text-amber-300" />
            <h2 className="font-display text-2xl font-extrabold text-amber-200 tracking-wide">
              126 GEN NADİR EFSANELER
            </h2>
          </div>
          <span className="text-xs font-bold text-amber-300">
            Her biri 25 Yenilebilir Altın Çikolata · 136 GEN&apos;e Yükseltilebilir!
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {STORE_LEGENDS.map(renderStoreCard)}
        </div>
      </section>
    </main>
  );
};
