import React, { useState } from 'react';
import { Trophy, Users, ShoppingBag, Play, Flame, Gamepad2, Layers } from 'lucide-react';
import { FORMATIONS, PLAYER_MAP, QUICK_MATCH_OPPONENTS, TOURNAMENT_ROUNDS } from '../data/players';
import { OpponentClub, SaveData, ScreenId } from '../types/game';
import { PlayerCard } from './PlayerCard';
import { DessertEmblem, GoldChocolateIcon, WaferIcon } from './DessertEmblem';

interface HomeHubProps {
  saveData: SaveData;
  teamGen: number;
  onNavigate: (screen: ScreenId) => void;
  onStartQuickMatch: (opponent: OpponentClub) => void;
}

export const HomeHub: React.FC<HomeHubProps> = ({
  saveData,
  teamGen,
  onNavigate,
  onStartQuickMatch,
}) => {
  const [selectedOpponentIdx, setSelectedOpponentIdx] = useState(0);
  const selectedOpponent = QUICK_MATCH_OPPONENTS[selectedOpponentIdx];

  // Pick highest GEN player in Starting 11 as squad showcase star
  const captainId = [...saveData.startingElevenIds].sort(
    (a, b) => (saveData.playerGens[b] ?? 100) - (saveData.playerGens[a] ?? 100)
  )[0];
  const captain = PLAYER_MAP[captainId];
  const captainGen = saveData.playerGens[captainId] ?? captain.baseGen;

  const activeTournamentRound = TOURNAMENT_ROUNDS[saveData.tournament.currentRound];
  const formationInfo = FORMATIONS[saveData.formation];

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      {/* Hero Grid: Active Team Showcase + Main Quick Match CTA */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Active Team Card */}
        <div className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-[#2B160E] via-[#21100A] to-[#170B06] p-6 shadow-xl flex flex-col justify-between">
          <div className="fc-card-sheen pointer-events-none absolute inset-0 opacity-45" />

          <div className="relative z-10 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-wide text-amber-300/90">
                AKTİF KULÜP KADROSU
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#FFF8F0] mt-1">
                TATLI İMPARATORLUK
              </h1>
              <p className="mt-1 text-xs text-amber-100/75">
                {formationInfo.name} · {saveData.matchesWon} Galibiyet / {saveData.matchesPlayed} Maç
              </p>
            </div>
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-amber-400/50 bg-[#1A0C07] px-4 py-2 text-center shrink-0">
              <span className="text-[10px] font-bold text-amber-200/80">TAKIM GEN</span>
              <span className="font-display text-4xl font-extrabold leading-none text-amber-300 tabular-nums">
                {teamGen}
              </span>
              <span className="text-[10px] text-amber-100/60 tabular-nums">Tavan 130</span>
            </div>
          </div>

          <div className="relative z-10 my-5 flex items-center gap-5">
            <PlayerCard player={captain} currentGen={captainGen} size="md" showMaxTag />
            <div className="space-y-2.5 flex-1 min-w-0">
              <p className="text-xs font-semibold text-amber-200/80">Takım Yıldızı</p>
              <h2 className="font-display text-2xl font-bold text-white truncate">{captain.name}</h2>
              <p className="text-xs leading-relaxed text-amber-100/75 line-clamp-3">
                {captain.description}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('squad')}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
              >
                <Users className="h-3.5 w-3.5" />
                İlk 11&apos;i Düzenle
              </button>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between border-t border-amber-500/20 pt-3 text-xs text-amber-100/75">
            <span>Kadroda {saveData.ownedPlayerIds.length} Oyuncu</span>
            <span className="tabular-nums">Turnuva Kupası: {saveData.tournament.trophiesWon}</span>
          </div>
        </div>

        {/* Main Match Launch Card */}
        <div className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-br from-[#381C10] via-[#26120A] to-[#1A0C07] p-6 sm:p-8 shadow-xl flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wide text-emerald-300">
                ARCADE HIZLI MAÇ · ÇİKOLATA NEHRİ SAHASI
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white mt-1 text-balance">
                GOFRET KALESİNİ PARÇALA
              </h2>
            </div>
          </div>

          <p className="mt-3 max-w-2xl text-sm text-amber-100/80 leading-relaxed">
            Vanilyalı dondurma topunu sür, topu Çikolata Nehri&apos;nden geçirerek{' '}
            <strong className="text-amber-300">1.5x hız ve şut gücü</strong> kazan! Kaleye{' '}
            <strong className="text-amber-300">Sert Şut</strong> çekip gofret bloklarını kırarak kalıcı Gofret Parçası topla.
          </p>

          {/* Opponent Selector */}
          <div className="mt-5">
            <p className="text-xs font-bold text-amber-200/80 mb-2">Rakip Seçimi</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {QUICK_MATCH_OPPONENTS.map((opp, idx) => {
                const isSelected = idx === selectedOpponentIdx;
                return (
                  <button
                    key={opp.id}
                    type="button"
                    onClick={() => setSelectedOpponentIdx(idx)}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-amber-400 bg-amber-500/20 shadow-md'
                        : 'border-amber-500/20 bg-[#1B0D08]/80 hover:border-amber-500/40'
                    }`}
                  >
                    <DessertEmblem motif={opp.crestMotif} className="w-9 h-9 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">{opp.name}</p>
                      <p className="font-mono-num text-[11px] font-semibold text-amber-300 tabular-nums">
                        {opp.gen} GEN
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Big MAÇA BAŞLA CTA */}
          <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onStartQuickMatch(selectedOpponent)}
              className="group flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-8 py-4 text-[#1A0B06] font-display text-3xl font-extrabold tracking-wide shadow-[0_10px_30px_rgba(245,158,11,0.35)] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <Play className="h-7 w-7 fill-current" />
              MAÇA BAŞLA
            </button>

            <div className="text-xs text-amber-100/75 space-y-1">
              <div className="flex items-center gap-1.5">
                <WaferIcon className="h-4 w-4" />
                <span>Galibiyet Bonusu: +40 Gofret Parçası + Kırılan Bloklar</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-orange-400" />
                <span>Rakip: {selectedOpponent.name} ({selectedOpponent.gen} GEN)</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Navigation Cards: Turnuva, Draft, Kadro, Mağaza */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Turnuva Card */}
        <button
          type="button"
          onClick={() => onNavigate('tournament')}
          className="group relative flex flex-col justify-between rounded-2xl border border-amber-500/25 bg-[#24130C] p-6 text-left transition-all duration-150 hover:-translate-y-1 hover:border-amber-400/60 cursor-pointer"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300">
                <Trophy className="h-6 w-6" />
              </div>
              <span className="text-xs font-bold text-amber-300 tabular-nums">
                {saveData.tournament.status === 'champion'
                  ? 'ŞAMPİYON'
                  : saveData.tournament.status === 'eliminated'
                    ? 'ELENDİ'
                    : activeTournamentRound.title}
              </span>
            </div>
            <h3 className="mt-4 font-display text-2xl font-extrabold text-white">TURNUVA</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-100/75">
              Çeyrek Final, Yarı Final ve Büyük Final aşamalarını kazanarak{' '}
              <strong className="text-yellow-300">15 Yenilebilir Altın Çikolata</strong> ve bonus Gofret Parçası kazan.
            </p>
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-amber-500/15 pt-3 text-xs font-bold text-amber-300">
            <span className="flex items-center gap-1.5">
              <GoldChocolateIcon className="h-4 w-4" />
              Büyük Ödül: 15 Altın Çikolata
            </span>
            <span className="group-hover:translate-x-1 transition-transform">Gir →</span>
          </div>
        </button>

        {/* Kadro Card */}
        <button
          type="button"
          onClick={() => onNavigate('squad')}
          className="group relative flex flex-col justify-between rounded-2xl border border-amber-500/25 bg-[#24130C] p-6 text-left transition-all duration-150 hover:-translate-y-1 hover:border-emerald-400/60 cursor-pointer"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                <Users className="h-6 w-6" />
              </div>
              <span className="text-xs font-bold text-emerald-300 tabular-nums">
                {teamGen} GEN · {saveData.formation}
              </span>
            </div>
            <h3 className="mt-4 font-display text-2xl font-extrabold text-white">KADRO (İLK 11)</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-100/75">
              Taktik sahada oyuncularına tıkla, Gofret Parçası harcayarak GEN seviyesini 126&apos;ya (Nadir Efsaneleri 136&apos;ya) yükselt.
            </p>
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-amber-500/15 pt-3 text-xs font-bold text-emerald-300">
            <span>Takımı Yükselt &amp; Değiştir</span>
            <span className="group-hover:translate-x-1 transition-transform">Gir →</span>
          </div>
        </button>

        {/* Draft Card */}
        <button
          type="button"
          onClick={() => onNavigate('draft')}
          className="group relative flex flex-col justify-between rounded-2xl border border-amber-500/25 bg-[#24130C] p-6 text-left transition-all duration-150 hover:-translate-y-1 hover:border-orange-400/60 cursor-pointer"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500/15 border border-orange-400/30 text-orange-300">
                <Layers className="h-6 w-6" />
              </div>
              <span className="text-xs font-bold text-orange-300 tabular-nums">
                {saveData.draftWins} Zafer
              </span>
            </div>
            <h3 className="mt-4 font-display text-2xl font-extrabold text-white">DRAFT MODU</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-100/75">
              11 pozisyon için 3 yıldız karttan birini seç, geçici rüya kadroyla 2 maçlık Draft Mücadelesi&apos;ni kazan!
            </p>
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-amber-500/15 pt-3 text-xs font-bold text-orange-300">
            <span>120-136 GEN Yıldızlar</span>
            <span className="group-hover:translate-x-1 transition-transform">Gir →</span>
          </div>
        </button>

        {/* Mağaza Card */}
        <button
          type="button"
          onClick={() => onNavigate('store')}
          className="group relative flex flex-col justify-between rounded-2xl border border-amber-500/25 bg-[#24130C] p-6 text-left transition-all duration-150 hover:-translate-y-1 hover:border-sky-400/60 cursor-pointer"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <span className="text-xs font-bold text-yellow-300 tabular-nums">
                {saveData.goldChocolates} Altın Çikolata
              </span>
            </div>
            <h3 className="mt-4 font-display text-2xl font-extrabold text-white">MAĞAZA</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-100/75">
              120 GEN Yıldızlar ve 136 GEN&apos;e yükseltilebilen 126 GEN Nadir Efsaneleri kulübüne transfer et.
            </p>
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-amber-500/15 pt-3 text-xs font-bold text-sky-300">
            <span>Karamel Ronaldo &amp; Kral Krokan</span>
            <span className="group-hover:translate-x-1 transition-transform">Gir →</span>
          </div>
        </button>
      </section>

      {/* Controls & Dessert Rules Strip */}
      <section className="rounded-2xl border border-amber-500/20 bg-[#1F100A] p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300 shrink-0">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Saha Kontrolleri ve Tatlı Fiziği</h3>
              <p className="text-xs text-amber-100/70">
                Bilgisayar klavyesi ve dokunmatik ekran sanal kumandası tam desteklenir.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="rounded-xl bg-[#2B160E] px-3 py-2 border border-amber-500/15">
              <span className="block font-bold text-amber-300">Hareket</span>
              <span className="text-amber-100/80">WASD / Oklar / Joystick</span>
            </div>
            <div className="rounded-xl bg-[#2B160E] px-3 py-2 border border-amber-500/15">
              <span className="block font-bold text-emerald-300">PAS / Oyuncu Değiş</span>
              <span className="text-amber-100/80">Boşluk (Space)</span>
            </div>
            <div className="rounded-xl bg-[#2B160E] px-3 py-2 border border-amber-500/15">
              <span className="block font-bold text-sky-300">ŞUT</span>
              <span className="text-amber-100/80">E Tuşu</span>
            </div>
            <div className="rounded-xl bg-[#2B160E] px-3 py-2 border border-amber-500/15">
              <span className="block font-bold text-rose-300">SERT ŞUT (Gofret Kır!)</span>
              <span className="text-amber-100/80">Shift Tuşu</span>
            </div>
            <div className="rounded-xl bg-[#2B160E] px-3 py-2 border border-orange-500/25">
              <span className="block font-bold text-orange-300">PRES (İkili Baskı)</span>
              <span className="text-amber-100/80">Q / C Tuşu</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
