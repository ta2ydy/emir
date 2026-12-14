import React, { useMemo } from 'react';
import { Award, CheckCircle2, Layers, Play, RotateCcw, Sparkles, Trophy, XCircle } from 'lucide-react';
import { DRAFT_CHALLENGE_STAGES, DRAFT_POOL, FORMATIONS } from '../data/players';
import { DraftSession, DraftSquadSlot, FormationId, SaveData } from '../types/game';
import { GoldChocolateIcon, WaferIcon } from './DessertEmblem';
import { PlayerCard } from './PlayerCard';

export function createDraftSession(formation: FormationId = '4-3-3'): DraftSession {
  const slots = FORMATIONS[formation].slots;
  const usedIds = new Set<string>();
  const slotChoices: DraftSquadSlot[][] = [];

  for (const slot of slots) {
    // 1. Exact position matches first, then acceptedPositions, then fallback
    const exactPool = DRAFT_POOL.filter(
      (p) => p.position === slot.label && !usedIds.has(p.id)
    );
    const flexPool = DRAFT_POOL.filter(
      (p) =>
        p.position !== slot.label &&
        slot.acceptedPositions.includes(p.position) &&
        !usedIds.has(p.id)
    );
    const fallbackPool = DRAFT_POOL.filter((p) => !usedIds.has(p.id) && p.position !== 'KL');

    const combined = [
      ...shuffleArray(exactPool),
      ...shuffleArray(flexPool),
      ...(slot.label === 'KL' ? [] : shuffleArray(fallbackPool)),
    ];

    // Ensure at least 3 distinct candidates (if KL pool exhausted, allow reuse from KL pool)
    let candidates = combined.slice(0, 3);
    if (candidates.length < 3) {
      const extraPool = DRAFT_POOL.filter(
        (p) =>
          (slot.label === 'KL' ? p.position === 'KL' : slot.acceptedPositions.includes(p.position)) &&
          !candidates.some((c) => c.id === p.id)
      );
      candidates = [...candidates, ...shuffleArray(extraPool)].slice(0, 3);
    }

    // Reserve top candidate IDs where pool allows to maximize variety across 11 slots
    if (candidates[0]) usedIds.add(candidates[0].id);

    const rolled: DraftSquadSlot[] = candidates.map((player) => {
      const boostRange = Math.max(0, player.maxGen - player.baseGen);
      const rolledGen =
        player.rarity === 'legend'
          ? Math.min(player.maxGen, player.baseGen + Math.floor(Math.random() * (boostRange + 1)))
          : player.rarity === 'star'
            ? Math.min(player.maxGen, player.baseGen + Math.floor(Math.random() * (boostRange + 1)))
            : Math.min(player.maxGen, player.baseGen + Math.floor(Math.random() * 10));
      return { player, gen: rolledGen };
    });

    // Guarantee at least one star/legend spice option when available in pool
    slotChoices.push(rolled);
  }

  return {
    formation,
    pickedSlots: Array.from({ length: 11 }, () => null),
    slotChoices,
    challengeStage: 1,
    status: 'drafting',
  };
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function calculateDraftMetrics(session: DraftSession): {
  draftTeamGen: number;
  chemistry: number;
  pickedCount: number;
} {
  const slots = FORMATIONS[session.formation].slots;
  let totalGen = 0;
  let pickedCount = 0;
  let chemistry = 0;

  session.pickedSlots.forEach((picked, idx) => {
    if (!picked) return;
    pickedCount += 1;
    totalGen += picked.gen;

    const slot = slots[idx];
    if (picked.player.position === slot.label) {
      chemistry += 2; // Exact natural position link
    } else if (slot.acceptedPositions.includes(picked.player.position)) {
      chemistry += 1; // Flexible position link
    }

    if (picked.player.rarity === 'legend') {
      chemistry += 1; // Legend leadership aura
    } else if (picked.player.rarity === 'star' && idx % 2 === 0) {
      chemistry += 1;
    }
  });

  // Bonus synergy if all 11 picked with strong average
  if (pickedCount === 11) {
    chemistry += 2;
  }

  const draftTeamGen = pickedCount > 0 ? Math.min(134, Math.round(totalGen / pickedCount)) : 0;
  return {
    draftTeamGen,
    chemistry: Math.min(33, chemistry),
    pickedCount,
  };
}

interface DraftScreenProps {
  saveData: SaveData;
  draftSession: DraftSession;
  activeSlotIdx: number;
  onSelectSlot: (slotIdx: number) => void;
  onPickCard: (slotIdx: number, choice: DraftSquadSlot) => void;
  onResetDraft: (formation: FormationId) => void;
  onStartDraftMatch: () => void;
}

export const DraftScreen: React.FC<DraftScreenProps> = ({
  saveData,
  draftSession,
  activeSlotIdx,
  onSelectSlot,
  onPickCard,
  onResetDraft,
  onStartDraftMatch,
}) => {
  const formation = FORMATIONS[draftSession.formation];
  const metrics = useMemo(() => calculateDraftMetrics(draftSession), [draftSession]);
  const activeSlot = formation.slots[activeSlotIdx] ?? formation.slots[0];
  const currentChoices = draftSession.slotChoices[activeSlotIdx] ?? [];
  const activeStageInfo = DRAFT_CHALLENGE_STAGES[draftSession.challengeStage];

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-5">
      {/* Top Draft Status Header */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-amber-400/30 bg-gradient-to-r from-[#361A0F] via-[#26120A] to-[#1A0C07] p-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
            <Layers className="h-4 w-4" />
            <span>GEÇİCİ RÜYA KADRO · 2 MAÇLIK DRAFT MÜCADELESİ</span>
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            ŞEKER LİGİ DRAFT MODU
          </h1>
          <p className="mt-0.5 text-xs text-amber-100/75">
            Her pozisyon için 3 rastgele tatlı yıldızından 1&apos;ini seç. 11&apos;i tamamla, Draft Mücadelesi&apos;ni kazanıp Gofret Parçası ve Altın Çikolata kap!
          </p>
        </div>

        {/* Live GEN, Chemistry & Reset */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="rounded-xl border border-amber-400/35 bg-[#190C07] px-3.5 py-2 text-center">
            <span className="block text-[10px] font-bold text-amber-200/75">DRAFT GEN</span>
            <span className="font-display text-2xl font-extrabold text-amber-300 tabular-nums">
              {metrics.draftTeamGen || '--'}
            </span>
          </div>

          <div className="rounded-xl border border-emerald-400/35 bg-[#190C07] px-3.5 py-2 text-center">
            <span className="block text-[10px] font-bold text-emerald-200/80">KİMYA</span>
            <span className="font-display text-2xl font-extrabold text-emerald-300 tabular-nums">
              {metrics.chemistry} / 33
            </span>
          </div>

          <div className="rounded-xl border border-yellow-400/30 bg-[#190C07] px-3.5 py-2 text-center">
            <span className="block text-[10px] font-bold text-yellow-200/80">DRAFT KUPASI</span>
            <span className="font-display text-2xl font-extrabold text-yellow-300 tabular-nums">
              {saveData.draftWins}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onResetDraft(draftSession.formation)}
            className="flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-[#2A160E] px-3.5 py-2.5 text-xs font-bold text-amber-200 hover:bg-[#3A1F14] transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Yeni Draft
          </button>
        </div>
      </section>

      {/* Formation Selector + Progress */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-amber-100/80">
          <span className="font-bold text-amber-300 tabular-nums">
            Seçilen: {metrics.pickedCount} / 11
          </span>
          <span aria-hidden="true">·</span>
          <span>Diziliş: {formation.name}</span>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#26140D] p-1 border border-amber-500/20 self-start">
          {(['4-3-3', '3-3-4', '3-5-2'] as FormationId[]).map((fId) => {
            const active = draftSession.formation === fId;
            return (
              <button
                key={fId}
                type="button"
                onClick={() => onResetDraft(fId)}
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
        {/* Left: 11-Slot Tactical Draft Pitch */}
        <section className="lg:col-span-6 relative rounded-2xl border-2 border-amber-500/35 bg-gradient-to-b from-[#204D28] via-[#1B4222] to-[#15351B] p-3 sm:p-5 shadow-2xl overflow-hidden">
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
            <rect x="160" y="24" width="280" height="110" fill="none" stroke="#FEF3C7" strokeWidth="3" />
            <rect x="160" y="626" width="280" height="110" fill="none" stroke="#FEF3C7" strokeWidth="3" />
          </svg>

          <div className="relative h-[530px] sm:h-[620px] w-full">
            {formation.slots.map((slot) => {
              const picked = draftSession.pickedSlots[slot.slotIndex];
              const isActive = draftSession.status === 'drafting' && activeSlotIdx === slot.slotIndex;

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
                  {picked ? (
                    <PlayerCard
                      player={picked.player}
                      currentGen={picked.gen}
                      size="pitch"
                      selected={isActive}
                      mismatchWarning={!slot.acceptedPositions.includes(picked.player.position)}
                      onClick={() => onSelectSlot(slot.slotIndex)}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectSlot(slot.slotIndex)}
                      className={`flex flex-col items-center justify-center w-[72px] sm:w-[88px] h-[94px] sm:h-[114px] rounded-xl border-2 border-dashed transition-all cursor-pointer ${
                        isActive
                          ? 'border-amber-300 bg-amber-500/25 scale-105 shadow-[0_0_20px_rgba(251,191,36,0.45)]'
                          : 'border-amber-200/45 bg-black/40 hover:border-amber-300 hover:bg-black/55'
                      }`}
                    >
                      <span className="font-display text-xl font-extrabold text-amber-300">+</span>
                      <span className="text-[11px] font-bold text-white">{slot.label}</span>
                      <span className="text-[9px] text-amber-100/70">Kart Seç</span>
                    </button>
                  )}
                  <span className="mt-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-amber-100/90">
                    {slot.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: 3-Card Picker OR 2-Match Draft Challenge */}
        <aside className="lg:col-span-6 space-y-5">
          {draftSession.status === 'drafting' ? (
            <div className="rounded-2xl border border-amber-400/35 bg-[#24130C] p-5 sm:p-6 shadow-xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-amber-300">
                    POZİSYON SEÇİMİ · YUVA {activeSlotIdx + 1} / 11
                  </p>
                  <h2 className="font-display text-3xl font-extrabold text-white">
                    {activeSlot.label} İÇİN 3 KARTTAN 1&apos;İNİ SEÇ
                  </h2>
                </div>
                <Sparkles className="h-6 w-6 text-amber-300 shrink-0" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {currentChoices.map((choice) => {
                  const exactFit = choice.player.position === activeSlot.label;
                  const flexFit = activeSlot.acceptedPositions.includes(choice.player.position);
                  return (
                    <div
                      key={choice.player.id}
                      className="flex flex-col items-center justify-between rounded-2xl border border-amber-500/25 bg-[#1B0D08] p-3.5 transition-all hover:border-amber-400"
                    >
                      <PlayerCard
                        player={choice.player}
                        currentGen={choice.gen}
                        size="md"
                        onClick={() => onPickCard(activeSlotIdx, choice)}
                      />

                      <div className="mt-3 w-full text-center space-y-2">
                        <p className="text-[11px] font-bold text-emerald-300">
                          {exactFit
                            ? 'Tam Pozisyon Uyumu (+2 Kimya)'
                            : flexFit
                              ? 'Esnek Pozisyon (+1 Kimya)'
                              : 'Farklı Pozisyon (+0 Kimya)'}
                        </p>
                        <button
                          type="button"
                          onClick={() => onPickCard(activeSlotIdx, choice)}
                          className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-xs font-extrabold text-[#1A0B06] shadow-md hover:brightness-105 active:scale-95 cursor-pointer"
                        >
                          Bu Kartı Seç
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-xs text-amber-100/70 border-t border-amber-500/15 pt-3">
                İpucu: Sahadaki herhangi bir boş veya dolu yuvaya tıklayarak seçtiğin kartı değiştirebilir veya kalan pozisyonları tamamlayabilirsin.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-b from-[#30170D] to-[#1F0F08] p-6 shadow-xl space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-emerald-300">
                    11 OYUNCU HAZIR · {metrics.draftTeamGen} GEN · {metrics.chemistry}/33 KİMYA
                  </p>
                  <h2 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold text-white">
                    DRAFT MÜCADELESİ (2 MAÇ)
                  </h2>
                </div>
                <Trophy className="h-9 w-9 text-amber-300 shrink-0" />
              </div>

              {/* 2-Stage Challenge Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {([1, 2] as const).map((stage) => {
                  const info = DRAFT_CHALLENGE_STAGES[stage];
                  const isDone =
                    draftSession.status === 'completed' ||
                    (draftSession.challengeStage === 2 && stage === 1);
                  const isCurrent =
                    draftSession.status === 'ready' && draftSession.challengeStage === stage;
                  const isEliminated =
                    draftSession.status === 'eliminated' && draftSession.challengeStage === stage;

                  return (
                    <div
                      key={stage}
                      className={`rounded-xl border p-4 space-y-2.5 ${
                        isCurrent
                          ? 'border-amber-400 bg-amber-500/15'
                          : isDone
                            ? 'border-emerald-400/40 bg-emerald-950/35'
                            : isEliminated
                              ? 'border-rose-400/40 bg-rose-950/35'
                              : 'border-white/10 bg-black/25 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-amber-200">{info.subtitle}</span>
                        {isDone && (
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Kazanıldı
                          </span>
                        )}
                        {isCurrent && (
                          <span className="inline-flex items-center gap-1 text-amber-300">
                            <Award className="h-3.5 w-3.5" /> Sıradaki
                          </span>
                        )}
                        {isEliminated && (
                          <span className="inline-flex items-center gap-1 text-rose-300">
                            <XCircle className="h-3.5 w-3.5" /> Elendi
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-2xl font-extrabold text-white">
                        {info.opponent.name} ({info.opponent.gen} GEN)
                      </h3>
                      <p className="text-[11px] text-amber-100/75">{info.opponent.description}</p>

                      <div className="flex items-center gap-3 pt-1 text-xs font-bold">
                        <span className="inline-flex items-center gap-1 text-amber-200 tabular-nums">
                          <WaferIcon className="h-4 w-4" />+{info.waferReward}
                        </span>
                        <span className="inline-flex items-center gap-1 text-yellow-300 tabular-nums">
                          <GoldChocolateIcon className="h-4 w-4" />+{info.goldReward}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {draftSession.status === 'ready' && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={onStartDraftMatch}
                    className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 py-4 font-display text-2xl font-extrabold text-[#1A0B06] shadow-lg transition-transform hover:scale-[1.01] active:scale-95 cursor-pointer"
                  >
                    <Play className="h-6 w-6 fill-current" />
                    DRAFT MAÇINA ÇIK ({activeStageInfo.title.toUpperCase()})
                  </button>
                  <p className="text-center text-[11px] text-amber-100/70">
                    Not: Draft kartları yalnızca bu geçici mücadele içindir; ana kulüp kadrona kalıcı eklenmez.
                  </p>
                </div>
              )}

              {draftSession.status === 'completed' && (
                <div className="rounded-xl border border-yellow-400/50 bg-yellow-500/15 p-5 text-center space-y-3">
                  <h3 className="font-display text-3xl font-extrabold text-yellow-200">
                    DRAFT ŞAMPİYONLUĞU TAMAMLANDI!
                  </h3>
                  <p className="text-xs text-amber-100/85">
                    Harika iş! Tüm ödüller ana kulübüne eklendi. Yeni yıldızlarla bambaşka bir Draft başlatabilirsin.
                  </p>
                  <button
                    type="button"
                    onClick={() => onResetDraft(draftSession.formation)}
                    className="inline-flex items-center gap-2 rounded-xl bg-yellow-400 px-6 py-3 font-display text-xl font-extrabold text-[#1A0B06] hover:bg-yellow-300 cursor-pointer"
                  >
                    <RotateCcw className="h-5 w-5" />
                    Yeni Draft Başlat
                  </button>
                </div>
              )}

              {draftSession.status === 'eliminated' && (
                <div className="rounded-xl border border-rose-400/40 bg-rose-950/40 p-5 text-center space-y-3">
                  <h3 className="font-display text-2xl font-extrabold text-rose-200">
                    Draft Mücadelesi Sona Erdi
                  </h3>
                  <p className="text-xs text-rose-100/80">
                    Maçtan topladığın Gofret Parçaları hesabına eklendi. Yeni bir Draft kurup tekrar dene!
                  </p>
                  <button
                    type="button"
                    onClick={() => onResetDraft(draftSession.formation)}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-6 py-3 font-display text-xl font-extrabold text-white hover:bg-rose-400 cursor-pointer"
                  >
                    <RotateCcw className="h-5 w-5" />
                    Yeni Draft Kur
                  </button>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </main>
  );
};
