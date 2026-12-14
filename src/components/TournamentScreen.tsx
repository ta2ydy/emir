import React from 'react';
import { Award, CheckCircle2, Lock, Play, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { TOURNAMENT_ROUNDS } from '../data/players';
import { SaveData, TournamentRoundKey } from '../types/game';
import { DessertEmblem, GoldChocolateIcon, WaferIcon } from './DessertEmblem';

interface TournamentScreenProps {
  saveData: SaveData;
  teamGen: number;
  onStartTournamentMatch: (round: TournamentRoundKey) => void;
  onResetTournament: () => void;
}

export const TournamentScreen: React.FC<TournamentScreenProps> = ({
  saveData,
  teamGen,
  onStartTournamentMatch,
  onResetTournament,
}) => {
  const rounds: TournamentRoundKey[] = ['quarter', 'semi', 'final'];
  const { tournament } = saveData;
  const activeRoundData = TOURNAMENT_ROUNDS[tournament.currentRound];

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Tournament Header */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-amber-400/30 bg-gradient-to-r from-[#381C10] via-[#27130B] to-[#1D0E08] p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/40 bg-amber-500/20 text-amber-300 shrink-0">
            <Trophy className="h-8 w-8" />
          </div>
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              ŞEKER KUPASI TURNUVASI
            </h1>
            <p className="text-xs sm:text-sm text-amber-100/80 mt-0.5">
              3 turlu eleme aşamasını geç, Büyük Final&apos;de{' '}
              <strong className="text-yellow-300">15 Yenilebilir Altın Çikolata</strong> + bonus Gofret Parçası kazan!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <div className="rounded-xl border border-amber-500/25 bg-[#180B06] px-4 py-2 text-center">
            <span className="block text-[10px] font-bold text-amber-200/75">KAZANILAN KUPA</span>
            <span className="font-display text-2xl font-extrabold text-amber-300 tabular-nums">
              {tournament.trophiesWon}
            </span>
          </div>
          {(tournament.status === 'champion' || tournament.status === 'eliminated' || tournament.completedRounds.length > 0) && (
            <button
              type="button"
              onClick={onResetTournament}
              className="flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-[#2A160E] px-3.5 py-2.5 text-xs font-bold text-amber-200 hover:bg-[#3A1F14] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Yeni Turnuva
            </button>
          )}
        </div>
      </section>

      {/* 3-Round Bracket */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {rounds.map((rKey, idx) => {
          const round = TOURNAMENT_ROUNDS[rKey];
          const isCompleted = tournament.completedRounds.includes(rKey);
          const isCurrent = tournament.status === 'active' && tournament.currentRound === rKey;
          const isEliminatedHere = tournament.status === 'eliminated' && tournament.currentRound === rKey;
          const isLocked = !isCompleted && !isCurrent && !isEliminatedHere;

          return (
            <div
              key={rKey}
              className={`relative flex flex-col justify-between rounded-2xl border p-5 transition-all ${
                isCurrent
                  ? 'border-amber-400 bg-gradient-to-b from-[#361B10] to-[#211009] shadow-[0_12px_30px_rgba(245,158,11,0.2)]'
                  : isCompleted
                    ? 'border-emerald-400/40 bg-[#1B2618]'
                    : isEliminatedHere
                      ? 'border-rose-400/45 bg-[#2B1214]'
                      : 'border-amber-500/15 bg-[#1D0F09] opacity-75'
              }`}
            >
              <div>
                {/* Stage Header */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-200/80">
                    0{idx + 1}. {round.subtitle}
                  </span>
                  {isCompleted && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" /> Geçildi
                    </span>
                  )}
                  {isCurrent && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300">
                      <Award className="h-4 w-4" /> Sıradaki Maç
                    </span>
                  )}
                  {isEliminatedHere && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-300">
                      <XCircle className="h-4 w-4" /> Elendi
                    </span>
                  )}
                  {isLocked && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-white/45">
                      <Lock className="h-3.5 w-3.5" /> Kilitli
                    </span>
                  )}
                </div>

                <h2 className="mt-2 font-display text-3xl font-extrabold text-white">
                  {round.title}
                </h2>

                {/* Opponent Matchup */}
                <div className="mt-4 flex items-center gap-4 rounded-xl border border-white/10 bg-black/30 p-3.5">
                  <DessertEmblem motif={round.opponent.crestMotif} className="h-12 w-12 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-white">{round.opponent.name}</p>
                    <p className="font-mono-num text-xs font-bold text-amber-300 tabular-nums">
                      Rakip GEN: {round.opponent.gen} · Senin GEN: {teamGen}
                    </p>
                    <p className="mt-0.5 text-[11px] text-amber-100/70 line-clamp-2">
                      {round.opponent.description}
                    </p>
                  </div>
                </div>
              </div>

              {/* Rewards & CTA */}
              <div className="mt-5 border-t border-white/10 pt-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-amber-100/75">Tur Ödülü:</span>
                  <div className="flex items-center gap-3 font-bold">
                    <span className="inline-flex items-center gap-1 text-amber-200 tabular-nums">
                      <WaferIcon className="h-4 w-4" />+{round.waferReward} Gofret
                    </span>
                    {round.goldReward > 0 && (
                      <span className="inline-flex items-center gap-1 text-yellow-300 tabular-nums">
                        <GoldChocolateIcon className="h-4 w-4" />+{round.goldReward} Altın Çikolata
                      </span>
                    )}
                  </div>
                </div>

                {isCurrent && (
                  <button
                    type="button"
                    onClick={() => onStartTournamentMatch(rKey)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 font-display text-xl font-extrabold tracking-wide text-[#1A0B06] shadow-lg transition-transform hover:scale-[1.01] active:scale-95 cursor-pointer"
                  >
                    <Play className="h-5 w-5 fill-current" />
                    MAÇA ÇIK
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Champion or Eliminated Banner */}
      {tournament.status === 'champion' && (
        <section className="rounded-2xl border-2 border-yellow-400/60 bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-amber-500/20 p-6 text-center space-y-3">
          <Trophy className="h-12 w-12 text-yellow-300 mx-auto" />
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-yellow-200">
            TEBRİKLER! ŞEKER KUPASI ŞAMPİYONUSUN!
          </h2>
          <p className="text-sm text-amber-100/85 max-w-xl mx-auto">
            Büyük Finali kazanarak 15 Yenilebilir Altın Çikolata ödülünü kaptın. Mağaza&apos;da Nadir Efsane transfer edebilir veya yeni bir turnuva başlatabilirsin.
          </p>
          <button
            type="button"
            onClick={onResetTournament}
            className="inline-flex items-center gap-2 rounded-xl bg-yellow-400 px-6 py-3 font-display text-xl font-extrabold text-[#1A0B06] hover:bg-yellow-300 cursor-pointer"
          >
            <RotateCcw className="h-5 w-5" />
            Yeni Turnuva Başlat
          </button>
        </section>
      )}

      {tournament.status === 'eliminated' && (
        <section className="rounded-2xl border border-rose-400/40 bg-rose-950/35 p-6 text-center space-y-3">
          <h2 className="font-display text-3xl font-extrabold text-rose-200">
            {activeRoundData.title} Aşamasında Elendin
          </h2>
          <p className="text-sm text-rose-100/80 max-w-xl mx-auto">
            Kadro ekranında Gofret Parçalarıyla oyuncularının GEN gücünü artırıp yeniden turnuvaya katılabilirsin!
          </p>
          <button
            type="button"
            onClick={onResetTournament}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-6 py-3 font-display text-xl font-extrabold text-white hover:bg-rose-400 cursor-pointer"
          >
            <RotateCcw className="h-5 w-5" />
            Turnuvayı Sıfırla ve Tekrar Dene
          </button>
        </section>
      )}
    </main>
  );
};
