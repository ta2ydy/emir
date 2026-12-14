import { DEFAULT_STARTING_ELEVEN_IDS, PLAYER_MAP, STARTER_PLAYERS } from '../data/players';
import { Player, SaveData } from '../types/game';

const STORAGE_KEY = 'seker_ligi_fc_save_v1';

export function createInitialSaveData(): SaveData {
  const playerGens: Record<string, number> = {};
  for (const player of STARTER_PLAYERS) {
    playerGens[player.id] = player.baseGen;
  }

  return {
    waferPieces: 150,
    goldChocolates: 10,
    ownedPlayerIds: STARTER_PLAYERS.map((p) => p.id),
    playerGens,
    startingElevenIds: [...DEFAULT_STARTING_ELEVEN_IDS],
    formation: '3-3-4',
    tournament: {
      currentRound: 'quarter',
      status: 'active',
      completedRounds: [],
      trophiesWon: 0,
    },
    matchesPlayed: 0,
    matchesWon: 0,
    draftWins: 0,
    isMuted: false,
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSaveData();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const initial = createInitialSaveData();

    const ownedPlayerIds = Array.isArray(parsed.ownedPlayerIds)
      ? parsed.ownedPlayerIds.filter((id) => Boolean(PLAYER_MAP[id]))
      : initial.ownedPlayerIds;

    // Ensure all starter players are present if save was partial
    for (const starter of STARTER_PLAYERS) {
      if (!ownedPlayerIds.includes(starter.id)) {
        ownedPlayerIds.push(starter.id);
      }
    }

    const playerGens: Record<string, number> = { ...initial.playerGens };
    if (parsed.playerGens && typeof parsed.playerGens === 'object') {
      for (const id of ownedPlayerIds) {
        const player = PLAYER_MAP[id];
        if (!player) continue;
        const val = parsed.playerGens[id];
        if (typeof val === 'number' && Number.isFinite(val)) {
          playerGens[id] = Math.max(player.baseGen, Math.min(player.maxGen, Math.round(val)));
        } else {
          playerGens[id] = player.baseGen;
        }
      }
    }

    let startingElevenIds = Array.isArray(parsed.startingElevenIds)
      ? parsed.startingElevenIds.filter((id) => ownedPlayerIds.includes(id))
      : [...initial.startingElevenIds];

    if (startingElevenIds.length !== 11) {
      startingElevenIds = [...initial.startingElevenIds];
    }

    return {
      waferPieces: typeof parsed.waferPieces === 'number' ? Math.max(0, Math.round(parsed.waferPieces)) : initial.waferPieces,
      goldChocolates:
        typeof parsed.goldChocolates === 'number' ? Math.max(0, Math.round(parsed.goldChocolates)) : initial.goldChocolates,
      ownedPlayerIds,
      playerGens,
      startingElevenIds,
      formation:
        parsed.formation === '3-3-4' || parsed.formation === '4-3-3' || parsed.formation === '3-5-2'
          ? parsed.formation
          : initial.formation,
      tournament:
        parsed.tournament && typeof parsed.tournament === 'object'
          ? {
              currentRound: parsed.tournament.currentRound || 'quarter',
              status: parsed.tournament.status || 'active',
              completedRounds: Array.isArray(parsed.tournament.completedRounds)
                ? parsed.tournament.completedRounds
                : [],
              trophiesWon:
                typeof parsed.tournament.trophiesWon === 'number' ? parsed.tournament.trophiesWon : 0,
            }
          : initial.tournament,
      matchesPlayed: typeof parsed.matchesPlayed === 'number' ? parsed.matchesPlayed : 0,
      matchesWon: typeof parsed.matchesWon === 'number' ? parsed.matchesWon : 0,
      draftWins: typeof parsed.draftWins === 'number' ? parsed.draftWins : 0,
      isMuted: Boolean(parsed.isMuted),
    };
  } catch {
    return createInitialSaveData();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Dynamically calculates Team GEN from the Starting 11.
 * Standard players scale up to 126 GEN, while Rare Legends up to 136 GEN
 * allow the overall team rating to reach the 130 GEN cap.
 */
export function calculateTeamGen(startingElevenIds: string[], playerGens: Record<string, number>): number {
  if (!startingElevenIds.length) return 100;
  let total = 0;
  for (const id of startingElevenIds) {
    const p = PLAYER_MAP[id];
    const gen = playerGens[id] ?? p?.baseGen ?? 105;
    total += gen;
  }
  const avg = Math.round(total / startingElevenIds.length);
  return Math.min(130, avg);
}

export function getUpgradeCost(player: Player, currentGen: number): number {
  if (currentGen >= player.maxGen) return 0;
  if (player.rarity === 'legend') {
    const step = currentGen - 126;
    return 45 + step * 14;
  }
  if (player.rarity === 'star') {
    const step = currentGen - 120;
    return 35 + step * 10;
  }
  const step = Math.max(0, currentGen - 100);
  return 16 + Math.floor(step * 2.1);
}

