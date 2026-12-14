import React, { useMemo, useState } from 'react';
import { ArrowUpCircle, ArrowLeftRight, CheckCircle2, Sparkles } from 'lucide-react';
import { FORMATIONS, PLAYER_MAP, POSITION_LABELS_TR } from '../data/players';
import { FormationId, SaveData } from '../types/game';
import { getUpgradeCost } from '../utils/storage';
import { PlayerCard } from './PlayerCard';
import { WaferIcon } from './DessertEmblem';

interface SquadScreenProps {
  saveData: SaveData;
  teamGen: number;
  onUpgradePlayer: (playerId: string) => void;
  onSwapSlotPlayer: (slotIndex: number, newPlayerId: string) => void;
  onChangeFormation: (formation: FormationId) => void;
}

export const SquadScreen: React.FC<SquadScreenProps> = ({
  saveData,
  teamGen,
  onUpgradePlayer,
  onSwapSlotPlayer,
  onChangeFormation,
}) => {
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(8);
  const formation = FORMATIONS[saveData.formation];

  const selectedPlayerId = saveData.startingElevenIds[selectedSlotIdx] ?? saveData.startingElevenIds[0];
  const selectedPlayer = PLAYER_MAP[selectedPlayerId];
  const selectedGen = saveData.playerGens[selectedPlayerId] ?? selectedPlayer.baseGen;
  const selectedSlot = formation.slots[selectedSlotIdx] ?? formation.slots[0];
  const upgradeCost = getUpgradeCost(selectedPlayer, selectedGen);
  const canUpgrade = selectedGen < selectedPlayer.maxGen && saveData.waferPieces >= upgradeCost;

  const benchPlayers = useMemo(() => {
    const startingSet = new Set(saveData.startingElevenIds);
    return saveData.ownedPlayerIds
      .filter((id) => !startingSet.has(id))
      .map((id) => PLAYER_MAP[id])
      .filter(Boolean)
      .sort((a, b) => (saveData.playerGens[b.id] ?? b.baseGen) - (saveData.playerGens[a.id] ?? a.baseGen));
  }, [saveData.ownedPlayerIds, saveData.startingElevenIds, saveData.playerGens]);

  const progressPct = Math.round(
    ((selectedGen - selectedPlayer.baseGen) / Math.max(1, selectedPlayer.maxGen - selectedPlayer.baseGen)) * 100
  );

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-5">
      {/* Header & Formation Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            KADRO VE TAKTİK DİZİLİŞ
          </h1>
          <p className="text-xs sm:text-sm text-amber-100/75">
            Takım GEN: <strong className="text-amber-300 tabular-nums">{teamGen} / 130</strong> · Bir oyuncuya tıkla, Gofret Parçası ile GEN yükselt veya yedeklerle değiştir.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#26140D] p-1 border border-amber-500/20 self-start">
          {(['3-3-4', '4-3-3', '3-5-2'] as FormationId[]).map((fId) => {
            const active = saveData.formation === fId;
            return (
              <button
                key={fId}
                type="button"
                onClick={() => onChangeFormation(fId)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'bg-amber-500 text-[#1A0D08]' : 'text-amber-100/75 hover:text-white'
                }`}
              >
                {fId}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Tactical Waffle-Turf Pitch */}
        <section className="lg:col-span-7 relative rounded-2xl border-2 border-amber-500/35 bg-gradient-to-b from-[#204D28] via-[#1B4222] to-[#15351B] p-3 sm:p-5 shadow-2xl overflow-hidden">
          {/* Pitch Markings SVG */}
          <svg
            viewBox="0 0 600 760"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <rect x="24" y="24" width="552" height="712" fill="none" stroke="#FEF3C7" strokeWidth="3" />
            <line x1="24" y1="380" x2="576" y2="380" stroke="#FEF3C7" strokeWidth="3" />
            <circle cx="300" cy="380" r="76" fill="none" stroke="#FEF3C7" strokeWidth="3" />
            <circle cx="300" cy="380" r="5" fill="#FEF3C7" />
            {/* Top Penalty Box */}
            <rect x="160" y="24" width="280" height="110" fill="none" stroke="#FEF3C7" strokeWidth="3" />
            <rect x="225" y="24" width="150" height="44" fill="none" stroke="#FEF3C7" strokeWidth="3" />
            {/* Bottom Penalty Box */}
            <rect x="160" y="626" width="280" height="110" fill="none" stroke="#FEF3C7" strokeWidth="3" />
            <rect x="225" y="692" width="150" height="44" fill="none" stroke="#FEF3C7" strokeWidth="3" />
          </svg>

          <div className="relative h-[530px] sm:h-[640px] w-full">
            {formation.slots.map((slot) => {
              const playerId = saveData.startingElevenIds[slot.slotIndex];
              const player = PLAYER_MAP[playerId];
              if (!player) return null;
              const currentGen = saveData.playerGens[playerId] ?? player.baseGen;
              const isSelected = selectedSlotIdx === slot.slotIndex;
              const isMatch = slot.acceptedPositions.includes(player.position);

              return (
                <div
                  key={slot.slotIndex}
                  style={{
                    left: `${slot.pitchX}%`,
                    top: `${slot.pitchY}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className="absolute flex flex-col items-center"
                >
                  <PlayerCard
                    player={player}
                    currentGen={currentGen}
                    size="pitch"
                    selected={isSelected}
                    mismatchWarning={!isMatch}
                    onClick={() => setSelectedSlotIdx(slot.slotIndex)}
                  />
                  <span className="mt-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-amber-100/90">
                    {slot.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Panel: Selected Player Upgrade + Bench Swap */}
        <aside className="lg:col-span-5 space-y-5">
          {/* Selected Player Inspector */}
          <div className="rounded-2xl border border-amber-500/30 bg-[#24130C] p-5 shadow-xl">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <PlayerCard player={selectedPlayer} currentGen={selectedGen} size="md" showMaxTag />

              <div className="flex-1 min-w-0 space-y-2.5 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-amber-200/80">
                  <span>{POSITION_LABELS_TR[selectedPlayer.position]}</span>
                  <span aria-hidden="true">·</span>
                  <span>Yuva: {selectedSlot.label}</span>
                  <span aria-hidden="true">·</span>
                  <span>#{selectedPlayer.jerseyNumber}</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white truncate">
                  {selectedPlayer.name}
                </h2>
                <p className="text-xs text-amber-100/75 leading-relaxed">
                  {selectedPlayer.description}
                </p>

                {/* GEN Progress */}
                <div className="pt-1">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-amber-100/80">GEN Gelişimi</span>
                    <span className="font-mono-num font-bold text-amber-300 tabular-nums">
                      {selectedGen} / {selectedPlayer.maxGen}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/50 border border-amber-500/20">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-200"
                      style={{ width: `${Math.max(6, progressPct)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Upgrade Action */}
            <div className="mt-5 border-t border-amber-500/20 pt-4">
              {selectedGen >= selectedPlayer.maxGen ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 py-3 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Maksimum GEN Seviyesine Ulaşıldı ({selectedPlayer.maxGen} GEN)
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-amber-100/85">
                    <WaferIcon className="h-5 w-5 shrink-0" />
                    <span>
                      Yükseltme Bedeli:{' '}
                      <strong className="font-mono-num text-amber-300 tabular-nums">
                        {upgradeCost} Gofret Parçası
                      </strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!canUpgrade}
                    onClick={() => onUpgradePlayer(selectedPlayer.id)}
                    className={`flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      canUpgrade
                        ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-[#1A0B06] hover:brightness-105 active:scale-95 shadow-lg'
                        : 'bg-white/10 text-white/40 cursor-not-allowed'
                    }`}
                  >
                    <ArrowUpCircle className="h-4 w-4" />
                    GEN Yükselt ({selectedGen} → {selectedGen + 1})
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Bench / Owned Reserve Players */}
          <div className="rounded-2xl border border-amber-500/25 bg-[#24130C] p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="h-4 w-4 text-amber-300" />
                <h3 className="font-display text-xl font-bold text-white">
                  YEDEK KULÜBESİ ({benchPlayers.length})
                </h3>
              </div>
              <span className="text-[11px] text-amber-100/70">
                Seçili Yuva: <strong className="text-amber-300">{selectedSlot.label}</strong>
              </span>
            </div>

            {benchPlayers.length === 0 ? (
              <div className="rounded-xl border border-amber-500/15 bg-[#190C07] p-4 text-center space-y-1.5">
                <Sparkles className="h-5 w-5 text-amber-300 mx-auto" />
                <p className="text-xs font-semibold text-amber-100">
                  Yedek kulübesinde bekleyen oyuncu yok.
                </p>
                <p className="text-[11px] text-amber-100/65">
                  Mağaza&apos;dan 120 GEN Yıldızlar veya 126 GEN Nadir Efsaneler alarak İlk 11&apos;e dahil edebilirsin!
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {benchPlayers.map((bench) => {
                  const benchGen = saveData.playerGens[bench.id] ?? bench.baseGen;
                  const roleFit = selectedSlot.acceptedPositions.includes(bench.position);
                  return (
                    <div
                      key={bench.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/20 bg-[#1B0D08] p-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/15 border border-amber-400/30 font-display text-lg font-extrabold text-amber-300 tabular-nums shrink-0">
                          {benchGen}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-white">{bench.name}</p>
                          <p className="text-[11px] text-amber-100/70">
                            {bench.position} · Maks {bench.maxGen} GEN
                            {roleFit ? ' · Doğal Uyum' : ''}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSwapSlotPlayer(selectedSlotIdx, bench.id)}
                        className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-extrabold text-[#071F12] transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        İlk 11&apos;e Al
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
};
