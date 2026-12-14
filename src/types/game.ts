export type ScreenId = 'home' | 'squad' | 'store' | 'draft' | 'tournament' | 'match';

export type Position = 'KL' | 'STP' | 'SLB' | 'SĞB' | 'MO' | 'MOO' | 'SLK' | 'SĞK' | 'SNT';

export type Rarity = 'standard' | 'star' | 'legend';

export type DessertMotif =
  | 'lokum'
  | 'baklava'
  | 'sutlac'
  | 'kazandibi'
  | 'kunefe'
  | 'revani'
  | 'sekerpare'
  | 'tulumba'
  | 'asure'
  | 'gullac'
  | 'helva'
  | 'karamel'
  | 'fistik'
  | 'gofret'
  | 'dondurma'
  | 'bonibon'
  | 'krokan'
  | 'kakao'
  | 'vanilya'
  | 'sufle'
  | 'puding';

export interface Player {
  id: string;
  name: string;
  shortName: string;
  position: Position;
  baseGen: number;
  maxGen: number;
  rarity: Rarity;
  motif: DessertMotif;
  accentColor: string;
  secondaryColor: string;
  description: string;
  storeCost?: number;
  jerseyNumber: number;
  paceBias: number;
  shotBias: number;
}

export type FormationId = '3-3-4' | '4-3-3' | '3-5-2';

export interface FormationSlot {
  slotIndex: number;
  label: Position;
  acceptedPositions: Position[];
  /** Normalized pitch coordinates for Squad tactical view (x: 0..100 left-to-right, y: 0..100 top-to-bottom) */
  pitchX: number;
  pitchY: number;
  /** Normalized field coordinates for 2D match kickoff (x: 0.05..0.48 own half, y: 0.1..0.9) */
  matchX: number;
  matchY: number;
}

export type TournamentRoundKey = 'quarter' | 'semi' | 'final';

export interface OpponentClub {
  id: string;
  name: string;
  gen: number;
  primaryColor: string;
  secondaryColor: string;
  crestMotif: DessertMotif;
  description: string;
}

export interface TournamentState {
  currentRound: TournamentRoundKey;
  status: 'active' | 'eliminated' | 'champion';
  completedRounds: TournamentRoundKey[];
  trophiesWon: number;
}

export interface DraftSquadSlot {
  player: Player;
  gen: number;
}

export interface DraftSession {
  formation: FormationId;
  /** Selected card per slot index (0..10) */
  pickedSlots: (DraftSquadSlot | null)[];
  /** Pre-rolled 3 candidate choices per slot index */
  slotChoices: DraftSquadSlot[][];
  challengeStage: 1 | 2;
  status: 'drafting' | 'ready' | 'eliminated' | 'completed';
}

export interface MatchConfig {
  mode: 'quick' | 'tournament' | 'draft';
  tournamentRound?: TournamentRoundKey;
  draftStage?: 1 | 2;
  customSquad?: DraftSquadSlot[];
  customFormation?: FormationId;
  customTeamGen?: number;
  opponent: OpponentClub;
}

export interface MatchResult {
  mode: 'quick' | 'tournament' | 'draft';
  tournamentRound?: TournamentRoundKey;
  draftStage?: 1 | 2;
  opponent: OpponentClub;
  playerGoals: number;
  opponentGoals: number;
  waferCollectedInMatch: number;
  bonusWaferReward: number;
  goldChocolateReward: number;
  won: boolean;
  draw: boolean;
  scorers: string[];
}

export interface SaveData {
  waferPieces: number;
  goldChocolates: number;
  ownedPlayerIds: string[];
  /** Map of playerId -> current GEN rating */
  playerGens: Record<string, number>;
  /** Array of 11 playerIds currently in the Starting 11 */
  startingElevenIds: string[];
  formation: FormationId;
  tournament: TournamentState;
  matchesPlayed: number;
  matchesWon: number;
  draftWins: number;
  isMuted: boolean;
}
