/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { calculateDraftMetrics, createDraftSession, DraftScreen } from './components/DraftScreen';
import { HomeHub } from './components/HomeHub';
import { MatchCanvas } from './components/MatchCanvas';
import { SquadScreen } from './components/SquadScreen';
import { StoreScreen } from './components/StoreScreen';
import { TopResourceBar } from './components/TopResourceBar';
import { TournamentScreen } from './components/TournamentScreen';
import { DRAFT_CHALLENGE_STAGES, PLAYER_MAP, TOURNAMENT_ROUNDS } from './data/players';
import {
  DraftSession,
  DraftSquadSlot,
  FormationId,
  MatchConfig,
  MatchResult,
  OpponentClub,
  Player,
  SaveData,
  ScreenId,
  TournamentRoundKey,
} from './types/game';
import { calculateTeamGen, getUpgradeCost, loadSaveData, persistSaveData } from './utils/storage';

export default function App() {
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<ScreenId>('home');
  const [activeMatch, setActiveMatch] = useState<MatchConfig | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [draftSession, setDraftSession] = useState<DraftSession>(() => createDraftSession('4-3-3'));
  const [draftActiveSlot, setDraftActiveSlot] = useState<number>(0);

  useEffect(() => {
    soundEngine.setMuted(saveData.isMuted);
    persistSaveData(saveData);
  }, [saveData]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const teamGen = useMemo(
    () => calculateTeamGen(saveData.startingElevenIds, saveData.playerGens),
    [saveData.startingElevenIds, saveData.playerGens]
  );

  const handleNavigate = (next: ScreenId) => {
    soundEngine.playUI();
    setScreen(next);
  };

  const handleToggleMute = () => {
    setSaveData((prev) => {
      const nextMuted = !prev.isMuted;
      soundEngine.setMuted(nextMuted);
      if (!nextMuted) soundEngine.playUI();
      return { ...prev, isMuted: nextMuted };
    });
  };

  const handleUpgradePlayer = (playerId: string) => {
    const player = PLAYER_MAP[playerId];
    if (!player) return;

    setSaveData((prev) => {
      const currentGen = prev.playerGens[playerId] ?? player.baseGen;
      if (currentGen >= player.maxGen) return prev;
      const cost = getUpgradeCost(player, currentGen);
      if (prev.waferPieces < cost) return prev;

      soundEngine.playUpgrade();
      setToastMessage(`${player.name} yükseltildi: ${currentGen + 1} GEN!`);

      return {
        ...prev,
        waferPieces: prev.waferPieces - cost,
        playerGens: {
          ...prev.playerGens,
          [playerId]: currentGen + 1,
        },
      };
    });
  };

  const handleSwapSlotPlayer = (slotIndex: number, newPlayerId: string) => {
    const player = PLAYER_MAP[newPlayerId];
    if (!player) return;

    setSaveData((prev) => {
      if (!prev.ownedPlayerIds.includes(newPlayerId)) return prev;
      const nextEleven = [...prev.startingElevenIds];
      const existingIdx = nextEleven.indexOf(newPlayerId);
      if (existingIdx !== -1) {
        const temp = nextEleven[slotIndex];
        nextEleven[slotIndex] = newPlayerId;
        nextEleven[existingIdx] = temp;
      } else {
        nextEleven[slotIndex] = newPlayerId;
      }
      soundEngine.playUI();
      setToastMessage(`${player.name} İlk 11'e alındı!`);
      return {
        ...prev,
        startingElevenIds: nextEleven,
      };
    });
  };

  const handleChangeFormation = (formation: FormationId) => {
    soundEngine.playUI();
    setSaveData((prev) => ({
      ...prev,
      formation,
    }));
  };

  const handleBuyPlayer = (player: Player) => {
    const cost = player.storeCost ?? 10;
    setSaveData((prev) => {
      if (prev.ownedPlayerIds.includes(player.id)) return prev;
      if (prev.goldChocolates < cost) return prev;

      soundEngine.playUpgrade();
      setToastMessage(`${player.name} (${player.baseGen} GEN) transfer edildi!`);
      return {
        ...prev,
        goldChocolates: prev.goldChocolates - cost,
        ownedPlayerIds: [...prev.ownedPlayerIds, player.id],
        playerGens: {
          ...prev.playerGens,
          [player.id]: player.baseGen,
        },
      };
    });
  };

  const handleStartQuickMatch = (opponent: OpponentClub) => {
    soundEngine.playUI();
    setActiveMatch({
      mode: 'quick',
      opponent,
    });
    setScreen('match');
  };

  const handleStartTournamentMatch = (round: TournamentRoundKey) => {
    const roundInfo = TOURNAMENT_ROUNDS[round];
    soundEngine.playUI();
    setActiveMatch({
      mode: 'tournament',
      tournamentRound: round,
      opponent: roundInfo.opponent,
    });
    setScreen('match');
  };

  const handleResetTournament = () => {
    soundEngine.playUI();
    setSaveData((prev) => ({
      ...prev,
      tournament: {
        ...prev.tournament,
        currentRound: 'quarter',
        status: 'active',
        completedRounds: [],
      },
    }));
  };

  const handleSelectDraftSlot = (slotIdx: number) => {
    soundEngine.playUI();
    setDraftActiveSlot(slotIdx);
    if (draftSession.status !== 'drafting') return;
  };

  const handlePickDraftCard = (slotIdx: number, choice: DraftSquadSlot) => {
    soundEngine.playUpgrade();
    setDraftSession((prev) => {
      const nextPicked = [...prev.pickedSlots];
      nextPicked[slotIdx] = choice;
      const allFilled = nextPicked.every(Boolean);
      if (!allFilled) {
        const nextEmpty = nextPicked.findIndex((s, i) => !s && i > slotIdx);
        const fallbackEmpty = nextEmpty !== -1 ? nextEmpty : nextPicked.findIndex((s) => !s);
        if (fallbackEmpty !== -1) {
          setDraftActiveSlot(fallbackEmpty);
        }
      }
      return {
        ...prev,
        pickedSlots: nextPicked,
        status: allFilled ? 'ready' : 'drafting',
      };
    });
  };

  const handleResetDraft = (formation: FormationId) => {
    soundEngine.playUI();
    setDraftSession(createDraftSession(formation));
    setDraftActiveSlot(0);
  };

  const handleStartDraftMatch = () => {
    if (draftSession.pickedSlots.some((s) => !s)) return;
    const customSquad = draftSession.pickedSlots as DraftSquadSlot[];
    const metrics = calculateDraftMetrics(draftSession);
    const stageInfo = DRAFT_CHALLENGE_STAGES[draftSession.challengeStage];
    soundEngine.playUI();
    setActiveMatch({
      mode: 'draft',
      draftStage: draftSession.challengeStage,
      customSquad,
      customFormation: draftSession.formation,
      customTeamGen: metrics.draftTeamGen + (metrics.chemistry >= 26 ? 2 : 0),
      opponent: stageInfo.opponent,
    });
    setScreen('match');
  };

  const handleFinishMatch = (result: MatchResult) => {
    soundEngine.playUpgrade();
    setSaveData((prev) => {
      const totalWaferEarned = result.waferCollectedInMatch + result.bonusWaferReward;
      let nextTournament = { ...prev.tournament };

      if (result.mode === 'tournament' && result.tournamentRound) {
        if (result.won) {
          const completed = Array.from(
            new Set([...prev.tournament.completedRounds, result.tournamentRound])
          ) as TournamentRoundKey[];

          if (result.tournamentRound === 'quarter') {
            nextTournament = {
              ...prev.tournament,
              currentRound: 'semi',
              status: 'active',
              completedRounds: completed,
            };
          } else if (result.tournamentRound === 'semi') {
            nextTournament = {
              ...prev.tournament,
              currentRound: 'final',
              status: 'active',
              completedRounds: completed,
            };
          } else if (result.tournamentRound === 'final') {
            nextTournament = {
              ...prev.tournament,
              currentRound: 'final',
              status: 'champion',
              completedRounds: completed,
              trophiesWon: prev.tournament.trophiesWon + 1,
            };
          }
        } else {
          nextTournament = {
            ...prev.tournament,
            status: 'eliminated',
          };
        }
      }

      const draftWonFinal =
        result.mode === 'draft' && result.draftStage === 2 && result.won;

      return {
        ...prev,
        waferPieces: prev.waferPieces + totalWaferEarned,
        goldChocolates: prev.goldChocolates + result.goldChocolateReward,
        matchesPlayed: prev.matchesPlayed + 1,
        matchesWon: prev.matchesWon + (result.won ? 1 : 0),
        draftWins: prev.draftWins + (draftWonFinal ? 1 : 0),
        tournament: nextTournament,
      };
    });

    if (result.mode === 'draft' && result.draftStage) {
      setDraftSession((prev) => {
        if (!result.won) {
          return { ...prev, status: 'eliminated' };
        }
        if (result.draftStage === 1) {
          return { ...prev, challengeStage: 2, status: 'ready' };
        }
        return { ...prev, status: 'completed' };
      });
    }

    const returnScreen =
      result.mode === 'tournament'
        ? 'tournament'
        : result.mode === 'draft'
          ? 'draft'
          : 'home';
    setActiveMatch(null);
    setScreen(returnScreen);
  };

  const handleAbortMatch = () => {
    soundEngine.playUI();
    const returnScreen =
      activeMatch?.mode === 'tournament'
        ? 'tournament'
        : activeMatch?.mode === 'draft'
          ? 'draft'
          : 'home';
    setActiveMatch(null);
    setScreen(returnScreen);
  };

  return (
    <div className="min-h-screen bg-[#160B07] fc-waffle-bg text-[#FFF8F0]">
      {screen !== 'match' && (
        <TopResourceBar
          teamGen={teamGen}
          waferPieces={saveData.waferPieces}
          goldChocolates={saveData.goldChocolates}
          isMuted={saveData.isMuted}
          onToggleMute={handleToggleMute}
          activeScreen={screen}
          onNavigate={handleNavigate}
        />
      )}

      {screen === 'home' && (
        <HomeHub
          saveData={saveData}
          teamGen={teamGen}
          onNavigate={handleNavigate}
          onStartQuickMatch={handleStartQuickMatch}
        />
      )}

      {screen === 'squad' && (
        <SquadScreen
          saveData={saveData}
          teamGen={teamGen}
          onUpgradePlayer={handleUpgradePlayer}
          onSwapSlotPlayer={handleSwapSlotPlayer}
          onChangeFormation={handleChangeFormation}
        />
      )}

      {screen === 'store' && (
        <StoreScreen
          saveData={saveData}
          onBuyPlayer={handleBuyPlayer}
          onNavigate={handleNavigate}
        />
      )}

      {screen === 'draft' && (
        <DraftScreen
          saveData={saveData}
          draftSession={draftSession}
          activeSlotIdx={draftActiveSlot}
          onSelectSlot={handleSelectDraftSlot}
          onPickCard={handlePickDraftCard}
          onResetDraft={handleResetDraft}
          onStartDraftMatch={handleStartDraftMatch}
        />
      )}

      {screen === 'tournament' && (
        <TournamentScreen
          saveData={saveData}
          teamGen={teamGen}
          onStartTournamentMatch={handleStartTournamentMatch}
          onResetTournament={handleResetTournament}
        />
      )}

      {screen === 'match' && activeMatch && (
        <MatchCanvas
          saveData={saveData}
          teamGen={teamGen}
          matchConfig={activeMatch}
          isMuted={saveData.isMuted}
          onToggleMute={handleToggleMute}
          onFinishMatch={handleFinishMatch}
          onAbortMatch={handleAbortMatch}
        />
      )}

      {/* Subtle Transient Feedback Toast */}
      {toastMessage && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-amber-300/50 bg-[#26120A]/95 px-4 py-2.5 text-xs font-bold text-amber-200 shadow-2xl">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
