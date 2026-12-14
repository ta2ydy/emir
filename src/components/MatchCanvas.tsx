import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, LogOut, Smartphone, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { DRAFT_CHALLENGE_STAGES, FORMATIONS, PLAYER_MAP, TOURNAMENT_ROUNDS } from '../data/players';
import { MatchConfig, MatchResult, SaveData } from '../types/game';
import { DessertEmblem, WaferIcon } from './DessertEmblem';

interface MatchCanvasProps {
  saveData: SaveData;
  teamGen: number;
  matchConfig: MatchConfig;
  isMuted: boolean;
  onToggleMute: () => void;
  onFinishMatch: (result: MatchResult) => void;
  onAbortMatch: () => void;
}

// Logical pitch dimensions
const CANVAS_W = 1200;
const CANVAS_H = 700;
const RIVER_H = 62;
const PITCH_LEFT = 68;
const PITCH_RIGHT = 1132;
const PITCH_TOP = RIVER_H;
const PITCH_BOTTOM = CANVAS_H - RIVER_H;
const PITCH_W = PITCH_RIGHT - PITCH_LEFT;
const PITCH_H = PITCH_BOTTOM - PITCH_TOP;
const GOAL_TOP = 250;
const GOAL_BOTTOM = 450;
const GOAL_DEPTH = 44;
const MATCH_DURATION_SECONDS = 90;

interface SimPlayer {
  id: string;
  name: string;
  shortName: string;
  jerseyNumber: number;
  team: 'player' | 'opponent';
  isGk: boolean;
  gen: number;
  paceBias: number;
  shotBias: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  homeX: number;
  homeY: number;
  facingX: number;
  facingY: number;
  tackleCooldown: number;
  stunTimer: number;
}

interface WaferBlock {
  team: 'player' | 'opponent';
  role: 'net' | 'post';
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
}

interface WaferChunk {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  age: number;
  flyingToHud: boolean;
  collected: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'choc' | 'crumb' | 'spark';
}

interface CandyDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  color: string;
  shape: 'bonbon' | 'bar' | 'wrapper' | 'star';
  size: number;
}

interface BallState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  spin: number;
  ownerId: string | null;
  lastTouchId: string | null;
  lastTouchTeam: 'player' | 'opponent' | null;
  lastTouchName: string;
  isPowerShot: boolean;
  chocolateTimer: number; // > 0 => "Çikolatalı Dondurma" 1.5x boost
  riverCooldown: number;
  pickupCooldown: number;
}

export const MatchCanvas: React.FC<MatchCanvasProps> = ({
  saveData,
  teamGen,
  matchConfig,
  isMuted,
  onToggleMute,
  onFinishMatch,
  onAbortMatch,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const joystickVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pendingActionRef = useRef<'pass' | 'shoot' | 'power' | null>(null);
  const touchPressHeldRef = useRef(false);
  const pressLatchRef = useRef(0);

  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 1024;
  });

  const [hudState, setHudState] = useState({
    playerGoals: 0,
    opponentGoals: 0,
    timeLeft: MATCH_DURATION_SECONDS,
    goldenGoal: false,
    wafersCollected: 0,
    chocolateSeconds: 0,
    goalBanner: '' as string,
    controlledName: '',
    pressStamina: 100,
    pressCooldown: 0,
    pressActive: false,
  });

  const [finalResult, setFinalResult] = useState<MatchResult | null>(null);

  // Virtual joystick pointer state
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const joyOriginRef = useRef<{ x: number; y: number; pointerId: number | null }>({
    x: 0,
    y: 0,
    pointerId: null,
  });

  const buildWaferBlocks = useCallback((): WaferBlock[] => {
    const blocks: WaferBlock[] = [];
    const count = 5;
    const blockH = (GOAL_BOTTOM - GOAL_TOP) / count;

    for (let i = 0; i < count; i++) {
      // Left goal inner back-net wafers (player defends)
      blocks.push({
        team: 'player',
        role: 'net',
        index: i,
        x: PITCH_LEFT - GOAL_DEPTH,
        y: GOAL_TOP + i * blockH + 2,
        w: 16,
        h: blockH - 4,
        hp: 3,
        maxHp: 3,
        hitFlash: 0,
      });
      // Right goal inner back-net wafers (opponent defends)
      blocks.push({
        team: 'opponent',
        role: 'net',
        index: i,
        x: PITCH_RIGHT + GOAL_DEPTH - 16,
        y: GOAL_TOP + i * blockH + 2,
        w: 16,
        h: blockH - 4,
        hp: 3,
        maxHp: 3,
        hitFlash: 0,
      });
    }

    // Top & bottom wafer goalposts / frame blocks
    const postSpecs: Array<{ team: 'player' | 'opponent'; x: number; y: number }> = [
      { team: 'player', x: PITCH_LEFT - GOAL_DEPTH, y: GOAL_TOP - 10 },
      { team: 'player', x: PITCH_LEFT - GOAL_DEPTH, y: GOAL_BOTTOM - 2 },
      { team: 'opponent', x: PITCH_RIGHT, y: GOAL_TOP - 10 },
      { team: 'opponent', x: PITCH_RIGHT, y: GOAL_BOTTOM - 2 },
    ];
    postSpecs.forEach((spec, idx) => {
      blocks.push({
        team: spec.team,
        role: 'post',
        index: 10 + idx,
        x: spec.x,
        y: spec.y,
        w: GOAL_DEPTH,
        h: 12,
        hp: 3,
        maxHp: 3,
        hitFlash: 0,
      });
    });

    return blocks;
  }, []);

  const buildTeams = useCallback((): SimPlayer[] => {
    const activeFormation = matchConfig.customFormation ?? saveData.formation;
    const formation = FORMATIONS[activeFormation];
    const players: SimPlayer[] = [];

    // User Starting 11 (left half, attacking right)
    formation.slots.forEach((slot, idx) => {
      const draftSlot = matchConfig.mode === 'draft' ? matchConfig.customSquad?.[idx] : undefined;
      const pId = saveData.startingElevenIds[idx];
      const data = draftSlot?.player ?? PLAYER_MAP[pId];
      const gen = draftSlot?.gen ?? saveData.playerGens[pId] ?? data?.baseGen ?? 106;
      const hx = PITCH_LEFT + slot.matchX * PITCH_W;
      const hy = PITCH_TOP + slot.matchY * PITCH_H;
      players.push({
        id: `p_${idx}`,
        name: data?.name ?? `Tatlı #${idx + 1}`,
        shortName: data?.shortName ?? `Oyuncu ${idx + 1}`,
        jerseyNumber: data?.jerseyNumber ?? idx + 1,
        team: 'player',
        isGk: idx === 0,
        gen,
        paceBias: data?.paceBias ?? 1,
        shotBias: data?.shotBias ?? 1,
        x: hx,
        y: hy,
        vx: 0,
        vy: 0,
        homeX: hx,
        homeY: hy,
        facingX: 1,
        facingY: 0,
        tackleCooldown: 0,
        stunTimer: 0,
      });
    });

    // Opponent 11 mirrored (right half, attacking left)
    const oppSlots = FORMATIONS['4-3-3'].slots;
    const oppNames = [
      'Şeker Kaleci',
      'Karamel Bek',
      'Fındık Stoper',
      'Badem Stoper',
      'Gofret Bek',
      'Kakaolu Orta',
      'Naneli Maestro',
      'Çilekli Dinamo',
      'Bisküvi Kanat',
      'Truffle Golcü',
      'Muzlu Kanat',
    ];
    oppSlots.forEach((slot, idx) => {
      const hx = PITCH_RIGHT - slot.matchX * PITCH_W;
      const hy = PITCH_TOP + slot.matchY * PITCH_H;
      players.push({
        id: `o_${idx}`,
        name: oppNames[idx] ?? `Rakip ${idx + 1}`,
        shortName: oppNames[idx] ?? `Rakip ${idx + 1}`,
        jerseyNumber: idx + 1,
        team: 'opponent',
        isGk: idx === 0,
        gen: matchConfig.opponent.gen,
        paceBias: 1.0,
        shotBias: 1.0,
        x: hx,
        y: hy,
        vx: 0,
        vy: 0,
        homeX: hx,
        homeY: hy,
        facingX: -1,
        facingY: 0,
        tackleCooldown: 0,
        stunTimer: 0,
      });
    });

    return players;
  }, [
    saveData.formation,
    saveData.startingElevenIds,
    saveData.playerGens,
    matchConfig.opponent.gen,
    matchConfig.mode,
    matchConfig.customSquad,
    matchConfig.customFormation,
  ]);

  // Main Game Loop Effect
  useEffect(() => {
    soundEngine.playWhistle(false);

    const players = buildTeams();
    let waferBlocks = buildWaferBlocks();
    const chunks: WaferChunk[] = [];
    const particles: Particle[] = [];
    const candies: CandyDrop[] = [];
    const scorers: string[] = [];

    const ball: BallState = {
      x: CANVAS_W / 2,
      y: CANVAS_H / 2,
      vx: 0,
      vy: 0,
      radius: 13,
      spin: 0,
      ownerId: null,
      lastTouchId: null,
      lastTouchTeam: null,
      lastTouchName: '',
      isPowerShot: false,
      chocolateTimer: 0,
      riverCooldown: 0,
      pickupCooldown: 0,
    };

    const DANCE_NAMES = [
      'Sütlaç Zıplaması',
      'Lokum Dansı',
      'Karamel Kayışı',
      'Şeker Halayı',
    ] as const;
    const CELEBRATION_CHEERS = ['TATLIII!', 'EFSANE!', 'NEFİS GOL!', 'ŞAMPİYON!'] as const;

    let controlledId = 'p_9'; // Primary striker
    let playerGoals = 0;
    let opponentGoals = 0;
    let wafersCollected = 0;
    let timeLeft = MATCH_DURATION_SECONDS;
    let goldenGoal = false;
    let goalCelebrationTimer = 0;
    let goalBanner = '';
    let celebratingTeam: 'player' | 'opponent' | null = null;
    let celebratingScorerId: string | null = null;
    let celebrationElapsed = 0;
    let celebrationDanceIndex = 0;
    let fireworkCooldown = 0;
    let shakeTimer = 0;
    let riverAnimPhase = 0;
    let matchEnded = false;
    let hudSyncAccum = 0;
    let pressStamina = 100;
    let pressCooldown = 0;
    let pressActive = false;
    let pressingMateId = '';
    let pressBannerTimer = 0;

    const resetPositionsForKickoff = (kickoffTeam: 'player' | 'opponent') => {
      players.forEach((p) => {
        p.x = p.homeX;
        p.y = p.homeY;
        p.vx = 0;
        p.vy = 0;
        p.stunTimer = 0;
      });
      ball.x = CANVAS_W / 2;
      ball.y = CANVAS_H / 2;
      ball.vx = kickoffTeam === 'player' ? 40 : -40;
      ball.vy = 0;
      ball.ownerId = null;
      ball.isPowerShot = false;
      ball.pickupCooldown = 0.25;
      controlledId = 'p_9';

      // Restore shattered wafer blocks on kickoff so player can keep earning wafer chunks
      waferBlocks = buildWaferBlocks();
    };

    const spawnCandyRain = () => {
      const colors = ['#F43F5E', '#FBBF24', '#38BDF8', '#A855F7', '#34D399', '#FB923C', '#EC4899'];
      const shapes: CandyDrop['shape'][] = ['bonbon', 'bar', 'wrapper', 'star'];
      for (let i = 0; i < 85; i++) {
        candies.push({
          x: Math.random() * CANVAS_W,
          y: -20 - Math.random() * 420,
          vx: (Math.random() - 0.5) * 90,
          vy: 150 + Math.random() * 190,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 7,
          color: colors[i % colors.length],
          shape: shapes[i % shapes.length],
          size: 8 + Math.random() * 8,
        });
      }
    };

    const spawnCandyFireworks = (originX: number, originY: number, count = 28) => {
      const fireworkColors = ['#FDE047', '#FB7185', '#38BDF8', '#C084FC', '#34D399', '#FB923C'];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = 110 + Math.random() * 210;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3 + Math.random() * 3.5,
          color: fireworkColors[i % fireworkColors.length],
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
          kind: 'spark',
        });
      }
    };

    const spawnWaferDrops = (originX: number, originY: number, dirX: number) => {
      const dropCount = 3 + Math.floor(Math.random() * 3); // 3-5 wafer chunks
      for (let i = 0; i < dropCount; i++) {
        const angle = (Math.random() - 0.5) * 1.8;
        const speed = 170 + Math.random() * 180;
        chunks.push({
          x: originX,
          y: originY + (Math.random() - 0.5) * 40,
          vx: dirX * Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 12,
          age: 0,
          flyingToHud: false,
          collected: false,
        });
      }
      for (let i = 0; i < 14; i++) {
        particles.push({
          x: originX,
          y: originY,
          vx: (Math.random() - 0.5) * 260,
          vy: (Math.random() - 0.5) * 260,
          size: 3 + Math.random() * 4,
          color: i % 2 === 0 ? '#F59E0B' : '#FEF3C7',
          life: 0,
          maxLife: 0.45 + Math.random() * 0.25,
          kind: 'crumb',
        });
      }
    };

    const spawnChocolateSplash = (x: number, y: number) => {
      for (let i = 0; i < 18; i++) {
        particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 220,
          vy: (y < CANVAS_H / 2 ? 1 : -1) * (60 + Math.random() * 160),
          size: 4 + Math.random() * 5,
          color: i % 3 === 0 ? '#92400E' : '#451A03',
          life: 0,
          maxLife: 0.5 + Math.random() * 0.3,
          kind: 'choc',
        });
      }
    };

    const finishGame = () => {
      if (matchEnded) return;
      matchEnded = true;
      soundEngine.playWhistle(true);

      const won = playerGoals > opponentGoals;
      const draw = playerGoals === opponentGoals;
      let bonusWaferReward = won ? 40 : draw ? 20 : 10;
      let goldChocolateReward = 0;

      if (matchConfig.mode === 'tournament' && matchConfig.tournamentRound) {
        const roundInfo = TOURNAMENT_ROUNDS[matchConfig.tournamentRound];
        if (won) {
          bonusWaferReward = roundInfo.waferReward;
          goldChocolateReward = roundInfo.goldReward;
        } else {
          bonusWaferReward = 15;
        }
      } else if (matchConfig.mode === 'draft' && matchConfig.draftStage) {
        const stageInfo = DRAFT_CHALLENGE_STAGES[matchConfig.draftStage];
        if (won) {
          bonusWaferReward = stageInfo.waferReward;
          goldChocolateReward = stageInfo.goldReward;
        } else {
          bonusWaferReward = 25;
        }
      }

      const result: MatchResult = {
        mode: matchConfig.mode,
        tournamentRound: matchConfig.tournamentRound,
        draftStage: matchConfig.draftStage,
        opponent: matchConfig.opponent,
        playerGoals,
        opponentGoals,
        waferCollectedInMatch: wafersCollected,
        bonusWaferReward,
        goldChocolateReward,
        won,
        draw,
        scorers,
      };
      setFinalResult(result);
    };

    const performPass = (carrier: SimPlayer, dirX: number, dirY: number) => {
      const teammates = players.filter((p) => p.team === carrier.team && p.id !== carrier.id && !p.isGk);
      let bestTarget: SimPlayer | null = null;
      let bestScore = -Infinity;

      for (const mate of teammates) {
        const dx = mate.x - carrier.x;
        const dy = mate.y - carrier.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 25) continue;
        const align = (dx * dirX + dy * dirY) / dist;
        const forwardBonus = carrier.team === 'player' ? (dx > 0 ? 0.35 : -0.1) : dx < 0 ? 0.35 : -0.1;
        const score = align * 2.2 + forwardBonus - dist / 950;
        if (score > bestScore) {
          bestScore = score;
          bestTarget = mate;
        }
      }

      const chocMult = ball.chocolateTimer > 0 ? 1.5 : 1.0;
      const baseSpeed = 520 * chocMult;
      ball.ownerId = null;
      ball.pickupCooldown = 0.22;
      ball.isPowerShot = false;
      ball.lastTouchId = carrier.id;
      ball.lastTouchTeam = carrier.team;
      ball.lastTouchName = carrier.name;

      if (bestTarget) {
        const dx = bestTarget.x + bestTarget.vx * 0.16 - carrier.x;
        const dy = bestTarget.y + bestTarget.vy * 0.16 - carrier.y;
        const d = Math.hypot(dx, dy) || 1;
        ball.vx = (dx / d) * baseSpeed;
        ball.vy = (dy / d) * baseSpeed;
        if (carrier.team === 'player') {
          controlledId = bestTarget.id;
        }
      } else {
        ball.vx = dirX * baseSpeed;
        ball.vy = dirY * baseSpeed;
      }

      soundEngine.playKick();
    };

    const performShoot = (carrier: SimPlayer, isPower: boolean, aimYInput: number) => {
      const targetGoalX = carrier.team === 'player' ? PITCH_RIGHT + 14 : PITCH_LEFT - 14;
      const targetGoalY = CANVAS_H / 2 + aimYInput * 78 + (Math.random() - 0.5) * 26;
      const dx = targetGoalX - carrier.x;
      const dy = targetGoalY - carrier.y;
      const dist = Math.hypot(dx, dy) || 1;

      const genFactor = 1 + (carrier.gen - 105) * 0.006;
      const chocMult = ball.chocolateTimer > 0 ? 1.5 : 1.0;
      const rawSpeed = (isPower ? 780 : 590) * carrier.shotBias * genFactor * chocMult;

      ball.ownerId = null;
      ball.pickupCooldown = 0.28;
      ball.isPowerShot = isPower;
      ball.lastTouchId = carrier.id;
      ball.lastTouchTeam = carrier.team;
      ball.lastTouchName = carrier.name;
      ball.vx = (dx / dist) * rawSpeed;
      ball.vy = (dy / dist) * rawSpeed;

      if (isPower) {
        soundEngine.playPowerShot();
        shakeTimer = 0.14;
        for (let i = 0; i < 10; i++) {
          particles.push({
            x: carrier.x,
            y: carrier.y,
            vx: -(dx / dist) * (80 + Math.random() * 140) + (Math.random() - 0.5) * 90,
            vy: -(dy / dist) * (80 + Math.random() * 140) + (Math.random() - 0.5) * 90,
            size: 3.5 + Math.random() * 3,
            color: '#FBBF24',
            life: 0,
            maxLife: 0.32,
            kind: 'spark',
          });
        }
      } else {
        soundEngine.playKick();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault();
      }
      if (key === 'escape') {
        setPaused((p) => !p);
        return;
      }
      keysRef.current.add(key);

      if (key === ' ') pendingActionRef.current = 'pass';
      if (key === 'e') pendingActionRef.current = 'shoot';
      if (e.key === 'Shift') pendingActionRef.current = 'power';
      if ((key === 'q' || key === 'c') && !e.repeat) {
        pressLatchRef.current = 0.45;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let lastTime = performance.now();
    let rafId = 0;

    const update = (dt: number) => {
      riverAnimPhase += dt * 2.4;
      if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

      // Update candy rain particles even during celebration
      for (let i = candies.length - 1; i >= 0; i--) {
        const c = candies[i];
        c.x += c.vx * dt + Math.sin(riverAnimPhase + i) * 20 * dt;
        c.y += c.vy * dt;
        c.rot += c.vRot * dt;
        if (c.y > CANVAS_H + 40) candies.splice(i, 1);
      }

      // Update particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 'choc') pt.vy += 120 * dt;
        if (pt.life >= pt.maxLife) particles.splice(i, 1);
      }

      // Update wafer chunks (scatter then fly smoothly into HUD counter)
      for (let i = chunks.length - 1; i >= 0; i--) {
        const ch = chunks[i];
        ch.age += dt;
        ch.rot += ch.vRot * dt;
        if (!ch.flyingToHud && ch.age > 0.55) {
          ch.flyingToHud = true;
        }
        if (ch.flyingToHud) {
          const targetX = 950;
          const targetY = 24;
          const dx = targetX - ch.x;
          const dy = targetY - ch.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 26) {
            wafersCollected += 1;
            chunks.splice(i, 1);
            continue;
          }
          const flySpeed = 760;
          ch.x += (dx / dist) * flySpeed * dt;
          ch.y += (dy / dist) * flySpeed * dt;
        } else {
          ch.x += ch.vx * dt;
          ch.y += ch.vy * dt;
          ch.vx *= 0.94;
          ch.vy *= 0.94;
          ch.y = Math.max(PITCH_TOP + 12, Math.min(PITCH_BOTTOM - 12, ch.y));
        }
      }

      if (goalCelebrationTimer > 0) {
        celebrationElapsed += dt;

        // Let ball settle visually inside the goal net during celebration
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.vx *= 0.86;
        ball.vy *= 0.86;
        ball.x = Math.max(PITCH_LEFT - GOAL_DEPTH + 18, Math.min(PITCH_RIGHT + GOAL_DEPTH - 18, ball.x));
        ball.y = Math.max(GOAL_TOP + ball.radius, Math.min(GOAL_BOTTOM - ball.radius, ball.y));

        // Allow switching the celebration dance interactively with Pass / Shoot / Power Shot
        const action = pendingActionRef.current;
        if (action) {
          pendingActionRef.current = null;
          celebrationDanceIndex = (celebrationDanceIndex + 1) % DANCE_NAMES.length;
          soundEngine.playUI();
          const burstTarget =
            players.find((p) => p.id === celebratingScorerId) ||
            players.find((p) => p.team === celebratingTeam && !p.isGk);
          if (burstTarget) {
            spawnCandyFireworks(burstTarget.x, burstTarget.y - 12, 24);
          }
        }

        // Periodic festive candy firework bursts near the scored goal
        fireworkCooldown -= dt;
        if (fireworkCooldown <= 0 && goalCelebrationTimer > 0.7) {
          fireworkCooldown = 0.48;
          const goalFxX =
            celebratingTeam === 'player'
              ? PITCH_RIGHT - 70 - Math.random() * 110
              : PITCH_LEFT + 70 + Math.random() * 110;
          const goalFxY = GOAL_TOP + 20 + Math.random() * (GOAL_BOTTOM - GOAL_TOP - 40);
          spawnCandyFireworks(goalFxX, goalFxY, 22);
        }

        // Choreograph celebrating players to dance & huddle joyfully around the scorer
        if (celebratingTeam) {
          const scorer =
            players.find((p) => p.id === celebratingScorerId && p.team === celebratingTeam) ||
            players.find((p) => p.team === celebratingTeam && !p.isGk);
          const teamMates = players.filter((p) => p.team === celebratingTeam && !p.isGk);

          if (scorer) {
            if (celebrationDanceIndex === 2) {
              // Karamel Kayışı: scorer slides gracefully toward center-pitch while leaving caramel sparks
              const slideDir = celebratingTeam === 'player' ? -1 : 1;
              const slideSpeed = Math.max(25, 195 - celebrationElapsed * 95);
              scorer.x = Math.max(
                PITCH_LEFT + 60,
                Math.min(PITCH_RIGHT - 60, scorer.x + slideDir * slideSpeed * dt)
              );
              scorer.facingX = -slideDir;
              scorer.facingY = 0;
              if (Math.random() < 0.55) {
                particles.push({
                  x: scorer.x - slideDir * 10,
                  y: scorer.y + 8,
                  vx: -slideDir * (30 + Math.random() * 40),
                  vy: -15 - Math.random() * 35,
                  size: 3 + Math.random() * 2.5,
                  color: Math.random() < 0.5 ? '#FBBF24' : '#F59E0B',
                  life: 0,
                  maxLife: 0.4,
                  kind: 'spark',
                });
              }
            } else {
              // Gentle celebratory strut
              scorer.x = Math.max(
                PITCH_LEFT + 40,
                Math.min(PITCH_RIGHT - 40, scorer.x + Math.sin(celebrationElapsed * 4) * 26 * dt)
              );
            }

            // Teammates jog into a joyful celebration arc around the scorer
            let mateSlot = 0;
            for (const mate of teamMates) {
              if (mate.id === scorer.id) continue;
              const totalRingMates = Math.max(1, teamMates.length - 1);
              const baseAngle =
                (mateSlot / totalRingMates) * Math.PI * 2 +
                (celebrationDanceIndex === 3 ? celebrationElapsed * 1.15 : 0);
              const radius = celebrationDanceIndex === 3 ? 68 : 62 + (mateSlot % 2) * 16;
              const targetX = Math.max(
                PITCH_LEFT + 28,
                Math.min(PITCH_RIGHT - 28, scorer.x + Math.cos(baseAngle) * radius)
              );
              const targetY = Math.max(
                PITCH_TOP + 28,
                Math.min(PITCH_BOTTOM - 28, scorer.y + Math.sin(baseAngle) * radius)
              );
              const dx = targetX - mate.x;
              const dy = targetY - mate.y;
              const d = Math.hypot(dx, dy);
              if (d > 4) {
                const jogSpeed = Math.min(230, d * 3.8);
                mate.x += (dx / d) * jogSpeed * dt;
                mate.y += (dy / d) * jogSpeed * dt;
              }
              mateSlot++;
            }
          }
        }

        goalCelebrationTimer -= dt;
        if (goalCelebrationTimer <= 0) {
          const kickoffTeam = celebratingTeam === 'player' ? 'opponent' : 'player';
          goalBanner = '';
          celebratingTeam = null;
          celebratingScorerId = null;
          celebrationElapsed = 0;
          if (goldenGoal && playerGoals !== opponentGoals) {
            finishGame();
            return;
          }
          resetPositionsForKickoff(kickoffTeam);
        }
        return;
      }

      // Clock countdown
      if (!goldenGoal) {
        timeLeft -= dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          if ((matchConfig.mode === 'tournament' || matchConfig.mode === 'draft') && playerGoals === opponentGoals) {
            goldenGoal = true;
            goalBanner = 'ALTIN GOL UZATMASI!';
          } else {
            finishGame();
            return;
          }
        }
      }

      // Chocolate coating state timer
      if (ball.chocolateTimer > 0) {
        ball.chocolateTimer = Math.max(0, ball.chocolateTimer - dt);
        if (Math.random() < 0.48) {
          particles.push({
            x: ball.x + (Math.random() - 0.5) * 10,
            y: ball.y + 6,
            vx: -ball.vx * 0.1 + (Math.random() - 0.5) * 20,
            vy: 25 + Math.random() * 45,
            size: 2.5 + Math.random() * 3.5,
            color: '#451A03',
            life: 0,
            maxLife: 0.45,
            kind: 'choc',
          });
        }
      }
      if (ball.riverCooldown > 0) ball.riverCooldown = Math.max(0, ball.riverCooldown - dt);
      if (ball.pickupCooldown > 0) ball.pickupCooldown = Math.max(0, ball.pickupCooldown - dt);

      // Compute player input vector (WASD / Arrows + Touch Joystick)
      let inX = joystickVecRef.current.x;
      let inY = joystickVecRef.current.y;
      if (keysRef.current.has('w') || keysRef.current.has('arrowup')) inY -= 1;
      if (keysRef.current.has('s') || keysRef.current.has('arrowdown')) inY += 1;
      if (keysRef.current.has('a') || keysRef.current.has('arrowleft')) inX -= 1;
      if (keysRef.current.has('d') || keysRef.current.has('arrowright')) inX += 1;
      const inMag = Math.hypot(inX, inY);
      if (inMag > 1) {
        inX /= inMag;
        inY /= inMag;
      }

      // Ensure controlled player is always valid & switch on possession
      if (ball.ownerId && ball.ownerId.startsWith('p_')) {
        controlledId = ball.ownerId;
      }
      let controlledPlayer = players.find((p) => p.id === controlledId) || players[9];

      // Handle pending user action (Pass / Shoot / Power Shot)
      const action = pendingActionRef.current;
      pendingActionRef.current = null;

      if (action) {
        if (ball.ownerId === controlledPlayer.id) {
          const dirX = Math.abs(inX) > 0.1 || Math.abs(inY) > 0.1 ? inX : controlledPlayer.facingX || 1;
          const dirY = Math.abs(inX) > 0.1 || Math.abs(inY) > 0.1 ? inY : controlledPlayer.facingY || 0;
          const dMag = Math.hypot(dirX, dirY) || 1;
          if (action === 'pass') {
            performPass(controlledPlayer, dirX / dMag, dirY / dMag);
          } else {
            performShoot(controlledPlayer, action === 'power', inY);
          }
        } else {
          // Defending: switch to closest player to ball or tackle lunge
          let closest = controlledPlayer;
          let minD = Infinity;
          for (const p of players) {
            if (p.team !== 'player' || p.isGk) continue;
            const d = Math.hypot(p.x - ball.x, p.y - ball.y);
            if (d < minD) {
              minD = d;
              closest = p;
            }
          }
          if (closest.id !== controlledPlayer.id) {
            controlledId = closest.id;
            controlledPlayer = closest;
          } else if (controlledPlayer.tackleCooldown <= 0) {
            // Quick dash tackle toward ball
            const dx = ball.x - controlledPlayer.x;
            const dy = ball.y - controlledPlayer.y;
            const d = Math.hypot(dx, dy) || 1;
            controlledPlayer.vx = (dx / d) * 410;
            controlledPlayer.vy = (dy / d) * 410;
            controlledPlayer.tackleCooldown = 0.7;
          }
        }
      }

      // Identify closest AI presser for each team
      let closestPlayerMateId = '';
      let minMateDist = Infinity;
      let closestOppId = '';
      let minOppDist = Infinity;

      for (const p of players) {
        if (p.isGk || p.id === controlledId) continue;
        const d = Math.hypot(p.x - ball.x, p.y - ball.y);
        if (p.team === 'player' && d < minMateDist) {
          minMateDist = d;
          closestPlayerMateId = p.id;
        }
        if (p.team === 'opponent' && d < minOppDist) {
          minOppDist = d;
          closestOppId = p.id;
        }
      }

      // PRES (Team Press / Second Defender Press) mechanic
      if (pressLatchRef.current > 0) {
        pressLatchRef.current = Math.max(0, pressLatchRef.current - dt);
      }
      if (pressCooldown > 0) {
        pressCooldown = Math.max(0, pressCooldown - dt);
      }
      if (pressBannerTimer > 0) {
        pressBannerTimer = Math.max(0, pressBannerTimer - dt);
      }

      const pressInputHeld =
        keysRef.current.has('q') ||
        keysRef.current.has('c') ||
        touchPressHeldRef.current ||
        pressLatchRef.current > 0;
      const opponentHasBall = Boolean(ball.ownerId && ball.ownerId.startsWith('o_'));

      if (pressInputHeld && opponentHasBall && pressCooldown <= 0 && pressStamina > 0 && closestPlayerMateId) {
        if (!pressActive) {
          pressBannerTimer = 1.1;
          soundEngine.playUI();
        }
        pressActive = true;
        pressingMateId = closestPlayerMateId;
        pressStamina = Math.max(0, pressStamina - 32 * dt);
        if (pressStamina <= 0) {
          pressCooldown = 2.4;
          pressActive = false;
          pressingMateId = '';
        }
      } else {
        pressActive = false;
        pressingMateId = '';
        pressStamina = Math.min(100, pressStamina + (pressCooldown > 0 ? 16 : 24) * dt);
      }

      const ballShiftX = (ball.x - CANVAS_W / 2) * 0.42;

      // Update all 22 players
      for (const p of players) {
        if (p.tackleCooldown > 0) p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
        if (p.stunTimer > 0) {
          p.stunTimer = Math.max(0, p.stunTimer - dt);
          continue;
        }

        const genSpeedMult = 1 + (p.gen - 105) * 0.0055;
        const chocSpeedMult = ball.ownerId === p.id && ball.chocolateTimer > 0 ? 1.5 : 1.0;
        const maxSpeed = 205 * p.paceBias * genSpeedMult * chocSpeedMult;

        if (p.id === controlledId) {
          if (p.tackleCooldown > 0.45) {
            // Maintaining dash tackle impulse
          } else {
            p.vx = inX * maxSpeed * 1.1;
            p.vy = inY * maxSpeed * 1.1;
          }
          if (Math.hypot(inX, inY) > 0.1) {
            const m = Math.hypot(inX, inY);
            p.facingX = inX / m;
            p.facingY = inY / m;
          }
        } else if (p.isGk) {
          // Balanced Goalkeeper AI (athletic but beatable with angled/power shots)
          const goalLineX = p.team === 'player' ? PITCH_LEFT + 14 : PITCH_RIGHT - 14;
          const desiredY = Math.max(GOAL_TOP + 24, Math.min(GOAL_BOTTOM - 24, ball.y));
          const dx = goalLineX - p.x;
          const dy = desiredY - p.y;
          const gkSpeed = 108 * (1 + (p.gen - 105) * 0.0035);
          p.vx = Math.max(-gkSpeed, Math.min(gkSpeed, dx * 4.5));
          p.vy = Math.max(-gkSpeed, Math.min(gkSpeed, dy * 2.8));
          p.facingX = p.team === 'player' ? 1 : -1;
          p.facingY = 0;

          if (ball.ownerId === p.id) {
            // GK quickly clears/passes forward to an open teammate
            performPass(p, p.team === 'player' ? 1 : -1, (Math.random() - 0.5) * 0.5);
          }
        } else if (ball.ownerId === p.id && p.team === 'opponent') {
          // Opponent ball carrier AI
          const goalX = PITCH_LEFT + 12;
          const dx = goalX - p.x;
          const dy = CANVAS_H / 2 - p.y;
          const d = Math.hypot(dx, dy) || 1;
          p.vx = (dx / d) * maxSpeed * 0.92;
          p.vy = (dy / d) * maxSpeed * 0.72 + Math.sin(riverAnimPhase * 2 + p.jerseyNumber) * 35;
          p.facingX = dx / d;
          p.facingY = dy / d;

          // Shoot if in range or pass if pressured
          if (p.x < PITCH_LEFT + 280 && Math.random() < 0.045) {
            performShoot(p, Math.random() < 0.3, (Math.random() - 0.5) * 1.3);
          } else {
            const nearestDef = players.find(
              (dPlayer) => dPlayer.team === 'player' && Math.hypot(dPlayer.x - p.x, dPlayer.y - p.y) < 58
            );
            if (nearestDef && Math.random() < 0.06) {
              performPass(p, -1, (Math.random() - 0.5) * 0.9);
            }
          }
        } else if (pressActive && p.id === pressingMateId) {
          // Aggressive Second-Defender Press toward opponent ball carrier
          const carrier = players.find((c) => c.id === ball.ownerId);
          const tx = carrier ? carrier.x : ball.x;
          const ty = carrier ? carrier.y : ball.y;
          const dx = tx - p.x;
          const dy = ty - p.y;
          const d = Math.hypot(dx, dy) || 1;
          const pressSpeed = maxSpeed * 1.28;
          p.vx = (dx / d) * pressSpeed;
          p.vy = (dy / d) * pressSpeed;
          p.facingX = dx / d;
          p.facingY = dy / d;
        } else {
          // Off-ball AI positioning & pressing
          let targetX = p.homeX + ballShiftX;
          let targetY = p.homeY;

          const playerTeamHasBall = ball.ownerId?.startsWith('p_') ?? false;
          if (p.team === 'player') {
            if (playerTeamHasBall) {
              targetX += 110;
            } else if (p.id === closestPlayerMateId && !ball.ownerId) {
              targetX = ball.x;
              targetY = ball.y;
            }
          } else {
            // Opponent team off-ball
            if (p.id === closestOppId && (!ball.ownerId || ball.ownerId.startsWith('p_'))) {
              targetX = ball.x;
              targetY = ball.y;
            } else if (ball.ownerId?.startsWith('o_')) {
              targetX -= 100;
            }
          }

          targetX = Math.max(PITCH_LEFT + 26, Math.min(PITCH_RIGHT - 26, targetX));
          targetY = Math.max(PITCH_TOP + 24, Math.min(PITCH_BOTTOM - 24, targetY));

          const dx = targetX - p.x;
          const dy = targetY - p.y;
          const d = Math.hypot(dx, dy);
          if (d > 10) {
            const aiSpeed = maxSpeed * 0.86;
            p.vx = (dx / d) * aiSpeed;
            p.vy = (dy / d) * aiSpeed;
            p.facingX = dx / d;
            p.facingY = dy / d;
          } else {
            p.vx *= 0.8;
            p.vy *= 0.8;
          }
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.x = Math.max(PITCH_LEFT + 16, Math.min(PITCH_RIGHT - 16, p.x));
        p.y = Math.max(PITCH_TOP + 16, Math.min(PITCH_BOTTOM - 16, p.y));
      }

      // Soft player-to-player separation
      for (let i = 0; i < players.length; i++) {
        for (let j = i + 1; j < players.length; j++) {
          const a = players[i];
          const b = players[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = 26;
          if (dist > 0.01 && dist < minDist) {
            const push = (minDist - dist) * 0.5;
            const nx = dx / dist;
            const ny = dy / dist;
            a.x -= nx * push;
            a.y -= ny * push;
            b.x += nx * push;
            b.y += ny * push;
          }
        }
      }

      // Ball physics & possession
      if (ball.ownerId) {
        const owner = players.find((p) => p.id === ball.ownerId);
        if (owner) {
          ball.x = owner.x + owner.facingX * 19;
          ball.y = owner.y + owner.facingY * 19;
          ball.vx = owner.vx;
          ball.vy = owner.vy;
          ball.spin += Math.hypot(owner.vx, owner.vy) * dt * 0.08;

          // Check tackle / steal from opposing team
          if (ball.pickupCooldown <= 0) {
            for (const opp of players) {
              if (opp.team === owner.team || opp.stunTimer > 0) continue;
              const d = Math.hypot(opp.x - ball.x, opp.y - ball.y);
              const isPressingMate = pressActive && opp.id === pressingMateId;
              const stealRange = isPressingMate ? 28 : 22;
              if (d < stealRange) {
                ball.ownerId = opp.id;
                ball.lastTouchId = opp.id;
                ball.lastTouchTeam = opp.team;
                ball.lastTouchName = opp.name;
                ball.pickupCooldown = 0.35;
                owner.stunTimer = isPressingMate ? 0.6 : 0.45;
                soundEngine.playKick();
                if (opp.team === 'player') {
                  controlledId = opp.id;
                }
                break;
              }
            }
          }
        } else {
          ball.ownerId = null;
        }
      } else {
        // Free ball motion
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        const drag = Math.pow(0.988, dt * 60);
        ball.vx *= drag;
        ball.vy *= drag;
        ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.06;
        if (Math.hypot(ball.vx, ball.vy) < 220) {
          ball.isPowerShot = false;
        }

        // Check pickup by players (or balanced GK save/deflection)
        if (ball.pickupCooldown <= 0) {
          for (const p of players) {
            if (p.stunTimer > 0) continue;
            const d = Math.hypot(p.x - ball.x, p.y - ball.y);
            const catchRadius = p.isGk ? 20 : 23;
            if (d < catchRadius) {
              const ballSpeed = Math.hypot(ball.vx, ball.vy);
              if (p.isGk && (ball.isPowerShot || ballSpeed > 510)) {
                // Fast or Power shots can blast past the keeper; only dead-center hits are parried
                if (d < 13 && Math.random() < 0.52) {
                  ball.vx = -ball.vx * 0.48;
                  ball.vy += (Math.random() - 0.5) * 190;
                  ball.pickupCooldown = 0.28;
                  ball.isPowerShot = false;
                  soundEngine.playKick();
                } else {
                  // Shot slips past the keeper into the goal!
                  continue;
                }
              } else if (p.isGk && ballSpeed > 340 && Math.random() < 0.42) {
                // Modest parry on medium shots
                ball.vx = -ball.vx * 0.45;
                ball.vy += (Math.random() - 0.5) * 160;
                ball.pickupCooldown = 0.25;
                soundEngine.playKick();
              } else {
                ball.ownerId = p.id;
                ball.lastTouchId = p.id;
                ball.lastTouchTeam = p.team;
                ball.lastTouchName = p.name;
                ball.isPowerShot = false;
                ball.pickupCooldown = 0.2;
                if (p.team === 'player' && !p.isGk) {
                  controlledId = p.id;
                }
              }
              break;
            }
          }
        }
      }

      // CHOCOLATE RIVER SIDELINE MECHANIC (Top & Bottom Out of Bounds)
      if (ball.y - ball.radius < PITCH_TOP || ball.y + ball.radius > PITCH_BOTTOM) {
        const hitTop = ball.y - ball.radius < PITCH_TOP;
        ball.ownerId = null;
        ball.pickupCooldown = 0.35;

        if (ball.riverCooldown <= 0) {
          ball.riverCooldown = 0.65;
          ball.chocolateTimer = 8.0; // 8-second "Çikolatalı Dondurma" 1.5x boost!
          soundEngine.playChocolateSplash();
          spawnChocolateSplash(ball.x, hitTop ? PITCH_TOP - 8 : PITCH_BOTTOM + 8);
        }

        // Roll through river current and bounce smoothly back onto the pitch
        ball.y = hitTop ? PITCH_TOP + ball.radius + 3 : PITCH_BOTTOM - ball.radius - 3;
        ball.vy = (hitTop ? 1 : -1) * Math.max(165, Math.abs(ball.vy) * 0.72);
        ball.vx = ball.vx * 0.85 + 75; // River gently carries ball rightwards/alongside
      }

      // INSTANT GOAL DETECTION (1 Goal = 1 Point) & DESTRUCTIBLE WAFER FRAME/NET
      for (const blk of waferBlocks) {
        blk.hitFlash = Math.max(0, blk.hitFlash - dt);
      }

      const inGoalMouth = ball.y > GOAL_TOP + 6 && ball.y < GOAL_BOTTOM - 6;
      const ballSpeedNow = Math.hypot(ball.vx, ball.vy);
      const isHeavyShot = ball.isPowerShot || ballSpeedNow > 460;

      // Helper to shatter struck wafer block(s) and drop 3-5 collectible Gofret Parçası chunks
      const shatterGoalWafer = (goalTeam: 'player' | 'opponent', impactY: number) => {
        const candidates = waferBlocks.filter(
          (b) => b.team === goalTeam && b.hp > 0
        );
        if (candidates.length > 0) {
          // Pick closest active block to ball Y
          candidates.sort(
            (a, b) =>
              Math.abs(a.y + a.h / 2 - impactY) - Math.abs(b.y + b.h / 2 - impactY)
          );
          const targetBlk = candidates[0];
          targetBlk.hp = Math.max(0, targetBlk.hp - 1);
          targetBlk.hitFlash = 0.28;
        }
        soundEngine.playWaferCrack();
        const dropX = goalTeam === 'opponent' ? PITCH_RIGHT - 8 : PITCH_LEFT + 8;
        const dropDir = goalTeam === 'opponent' ? -1 : 1;
        spawnWaferDrops(dropX, impactY, dropDir);
        shakeTimer = 0.18;
      };

      // 1. Check Post / Frame wafer blocks (never block inside mouth; shatter if hit by fast/power shot)
      for (const blk of waferBlocks) {
        if (blk.role !== 'post' || blk.hp <= 0) continue;
        const closestX = Math.max(blk.x, Math.min(ball.x, blk.x + blk.w));
        const closestY = Math.max(blk.y, Math.min(ball.y, blk.y + blk.h));
        const dx = ball.x - closestX;
        const dy = ball.y - closestY;
        if (dx * dx + dy * dy <= ball.radius * ball.radius) {
          if (isHeavyShot && blk.team === 'opponent') {
            blk.hp = Math.max(0, blk.hp - 1);
            blk.hitFlash = 0.28;
            soundEngine.playWaferCrack();
            spawnWaferDrops(PITCH_RIGHT - 6, blk.y + blk.h / 2, -1);
            shakeTimer = 0.16;
          }
          // Ricochet off the goalpost
          ball.vy = ball.y < blk.y + blk.h / 2 ? -Math.abs(ball.vy) * 0.7 - 80 : Math.abs(ball.vy) * 0.7 + 80;
          ball.vx = blk.team === 'opponent' ? -Math.abs(ball.vx) * 0.65 : Math.abs(ball.vx) * 0.65;
          ball.ownerId = null;
        }
      }

      // 2. Instant Goal Detection as soon as ball crosses the goal line inside the goal mouth
      if (ball.x <= PITCH_LEFT - 2) {
        if (inGoalMouth) {
          // Opponent scored!
          ball.ownerId = null;
          ball.vx = Math.max(-180, Math.min(-40, ball.vx * 0.35));
          ball.vy *= 0.35;
          if (isHeavyShot) {
            shatterGoalWafer('player', ball.y);
          }
          opponentGoals += 1;
          goalBanner = `RAKİP GOLÜ! (${matchConfig.opponent.name})`;
          celebratingTeam = 'opponent';
          celebratingScorerId =
            ball.lastTouchTeam === 'opponent' && ball.lastTouchId
              ? ball.lastTouchId
              : players.find((p) => p.team === 'opponent' && !p.isGk)?.id ?? null;
          celebrationElapsed = 0;
          celebrationDanceIndex = Math.floor(Math.random() * DANCE_NAMES.length);
          fireworkCooldown = 0.22;
          goalCelebrationTimer = 2.8;
          spawnCandyRain();
          spawnCandyFireworks(PITCH_LEFT + 70, ball.y, 30);
          soundEngine.playGoalCelebration();
        } else {
          // Bounce off left endline outside goal
          ball.x = PITCH_LEFT + ball.radius;
          ball.vx = Math.abs(ball.vx) * 0.75;
          ball.ownerId = null;
        }
      } else if (ball.x >= PITCH_RIGHT + 2) {
        if (inGoalMouth) {
          // Player scored immediately!
          ball.ownerId = null;
          ball.vx = Math.min(180, Math.max(40, ball.vx * 0.35));
          ball.vy *= 0.35;
          if (isHeavyShot) {
            shatterGoalWafer('opponent', ball.y);
          }
          playerGoals += 1;
          const scorerName =
            ball.lastTouchTeam === 'player' && ball.lastTouchName
              ? ball.lastTouchName
              : 'Tatlı Yıldız';
          scorers.push(scorerName);
          goalBanner = `GOOOOL! ${scorerName}`;
          celebratingTeam = 'player';
          celebratingScorerId =
            ball.lastTouchTeam === 'player' && ball.lastTouchId
              ? ball.lastTouchId
              : controlledId;
          celebrationElapsed = 0;
          celebrationDanceIndex = Math.floor(Math.random() * DANCE_NAMES.length);
          fireworkCooldown = 0.2;
          goalCelebrationTimer = 2.8;
          spawnCandyRain();
          spawnCandyFireworks(PITCH_RIGHT - 70, ball.y, 34);
          soundEngine.playGoalCelebration();
        } else {
          // Bounce off right endline outside goal
          ball.x = PITCH_RIGHT - ball.radius;
          ball.vx = -Math.abs(ball.vx) * 0.75;
          ball.ownerId = null;
        }
      }

      // Sync lightweight React HUD at ~10Hz
      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.1) {
        hudSyncAccum = 0;
        setHudState({
          playerGoals,
          opponentGoals,
          timeLeft: Math.ceil(timeLeft),
          goldenGoal,
          wafersCollected,
          chocolateSeconds: Number(ball.chocolateTimer.toFixed(1)),
          goalBanner,
          controlledName: controlledPlayer?.shortName ?? '',
          pressStamina: Math.round(pressStamina),
          pressCooldown: Number(pressCooldown.toFixed(1)),
          pressActive,
        });
      }
    };

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      if (shakeTimer > 0) {
        const mag = 5;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // 1. CHOCOLATE RIVERS (Top & Bottom)
      const drawRiver = (yStart: number, height: number) => {
        const grad = ctx.createLinearGradient(0, yStart, 0, yStart + height);
        grad.addColorStop(0, '#3B1809');
        grad.addColorStop(0.5, '#592611');
        grad.addColorStop(1, '#331407');
        ctx.fillStyle = grad;
        ctx.fillRect(0, yStart, CANVAS_W, height);

        // Animated glossy chocolate waves
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
        ctx.lineWidth = 3;
        for (let row = 0; row < 2; row++) {
          ctx.beginPath();
          const baseY = yStart + 20 + row * 22;
          for (let x = 0; x <= CANVAS_W; x += 28) {
            const wy = baseY + Math.sin(x * 0.018 + riverAnimPhase + row * 2.1) * 5;
            if (x === 0) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
          }
          ctx.stroke();
        }

        // Cream riverbank border
        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(0, yStart === 0 ? height - 4 : yStart, CANVAS_W, 4);
      };

      drawRiver(0, RIVER_H);
      drawRiver(PITCH_BOTTOM, RIVER_H);

      // Left & Right Endzone Crust Backdrop
      ctx.fillStyle = '#6B3414';
      ctx.fillRect(0, PITCH_TOP, PITCH_LEFT, PITCH_H);
      ctx.fillRect(PITCH_RIGHT, PITCH_TOP, CANVAS_W - PITCH_RIGHT, PITCH_H);

      // 2. CRISPY GOLDEN-BROWN WAFFLE PITCH
      ctx.fillStyle = '#D69244';
      ctx.fillRect(PITCH_LEFT, PITCH_TOP, PITCH_W, PITCH_H);

      const cellW = 38;
      const cellH = 38;
      for (let x = PITCH_LEFT; x < PITCH_RIGHT; x += cellW) {
        for (let y = PITCH_TOP; y < PITCH_BOTTOM; y += cellH) {
          const w = Math.min(cellW - 4, PITCH_RIGHT - x - 2);
          const h = Math.min(cellH - 4, PITCH_BOTTOM - y - 2);
          if (w <= 0 || h <= 0) continue;
          ctx.fillStyle = '#C47B2B';
          ctx.fillRect(x + 2, y + 2, w, h);
          ctx.fillStyle = '#E3A357';
          ctx.fillRect(x + 4, y + 4, Math.max(0, w - 4), Math.max(0, h - 4));
        }
      }

      // 3. CREAM ICING PITCH MARKINGS
      ctx.strokeStyle = 'rgba(255, 251, 235, 0.82)';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(PITCH_LEFT + 2, PITCH_TOP + 2, PITCH_W - 4, PITCH_H - 4);

      // Halfway line & center circle
      ctx.beginPath();
      ctx.moveTo(CANVAS_W / 2, PITCH_TOP);
      ctx.lineTo(CANVAS_W / 2, PITCH_BOTTOM);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(CANVAS_W / 2, CANVAS_H / 2, 74, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.arc(CANVAS_W / 2, CANVAS_H / 2, 5, 0, Math.PI * 2);
      ctx.fill();

      // Penalty boxes
      ctx.strokeRect(PITCH_LEFT + 2, CANVAS_H / 2 - 140, 140, 280);
      ctx.strokeRect(PITCH_RIGHT - 142, CANVAS_H / 2 - 140, 140, 280);

      // 4. WAFER GOALS & DESTRUCTIBLE BLOCKS
      // Goal floor
      ctx.fillStyle = 'rgba(69, 26, 3, 0.55)';
      ctx.fillRect(PITCH_LEFT - GOAL_DEPTH, GOAL_TOP, GOAL_DEPTH, GOAL_BOTTOM - GOAL_TOP);
      ctx.fillRect(PITCH_RIGHT, GOAL_TOP, GOAL_DEPTH, GOAL_BOTTOM - GOAL_TOP);

      for (const blk of waferBlocks) {
        if (blk.hp <= 0) {
          ctx.strokeStyle = 'rgba(254, 243, 199, 0.25)';
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(blk.x, blk.y, blk.w, blk.h);
          ctx.setLineDash([]);
          continue;
        }
        // Layered wafer look
        ctx.fillStyle = blk.hitFlash > 0 ? '#FFFFFF' : '#E8A451';
        ctx.fillRect(blk.x, blk.y, blk.w, blk.h);
        // Cream filling layer
        ctx.fillStyle = '#FFF7EB';
        if (blk.role === 'post') {
          ctx.fillRect(blk.x + 2, blk.y + 4, blk.w - 4, 4);
        } else {
          ctx.fillRect(blk.x + 5, blk.y + 2, 6, blk.h - 4);
        }
        // Wafer border
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 2;
        ctx.strokeRect(blk.x, blk.y, blk.w, blk.h);

        // Visible cracks based on lost HP
        if (blk.hp < blk.maxHp) {
          ctx.strokeStyle = '#451A03';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(blk.x + 2, blk.y + blk.h * 0.3);
          ctx.lineTo(blk.x + blk.w * 0.6, blk.y + blk.h * 0.55);
          ctx.lineTo(blk.x + blk.w - 2, blk.y + blk.h * 0.42);
          if (blk.hp === 1) {
            ctx.moveTo(blk.x + blk.w * 0.25, blk.y + 3);
            ctx.lineTo(blk.x + blk.w * 0.75, blk.y + blk.h - 3);
          }
          ctx.stroke();
        }
      }

      // Goalposts (crispy wafer rods)
      ctx.strokeStyle = '#FFFBEB';
      ctx.lineWidth = 5;
      // Left goal frame
      ctx.beginPath();
      ctx.moveTo(PITCH_LEFT, GOAL_TOP);
      ctx.lineTo(PITCH_LEFT - GOAL_DEPTH, GOAL_TOP);
      ctx.lineTo(PITCH_LEFT - GOAL_DEPTH, GOAL_BOTTOM);
      ctx.lineTo(PITCH_LEFT, GOAL_BOTTOM);
      ctx.stroke();
      // Right goal frame
      ctx.beginPath();
      ctx.moveTo(PITCH_RIGHT, GOAL_TOP);
      ctx.lineTo(PITCH_RIGHT + GOAL_DEPTH, GOAL_TOP);
      ctx.lineTo(PITCH_RIGHT + GOAL_DEPTH, GOAL_BOTTOM);
      ctx.lineTo(PITCH_RIGHT, GOAL_BOTTOM);
      ctx.stroke();

      // 5. COLLECTIBLE WAFER CHUNKS
      for (const ch of chunks) {
        ctx.save();
        ctx.translate(ch.x, ch.y);
        ctx.rotate(ch.rot);
        ctx.fillStyle = '#F59E0B';
        ctx.strokeStyle = '#FFFBEB';
        ctx.lineWidth = 1.8;
        ctx.fillRect(-10, -7, 20, 14);
        ctx.strokeRect(-10, -7, 20, 14);
        ctx.fillStyle = '#FFF7EB';
        ctx.fillRect(-9, -2, 18, 4);
        ctx.restore();
      }

      // 6. PARTICLES (chocolate drips, wafer crumbs, glowing candy sparks)
      for (const pt of particles) {
        const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        if (pt.kind === 'spark') {
          ctx.shadowColor = pt.color;
          ctx.shadowBlur = 10;
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.life * 8);
          ctx.beginPath();
          for (let s = 0; s < 4; s++) {
            const a = (s * Math.PI) / 2;
            ctx.lineTo(Math.cos(a) * pt.size * 1.4, Math.sin(a) * pt.size * 1.4);
            ctx.lineTo(
              Math.cos(a + Math.PI / 4) * pt.size * 0.45,
              Math.sin(a + Math.PI / 4) * pt.size * 0.45
            );
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // 7. PLAYERS (with sweet goal-celebration dance animations!)
      const sortedPlayers = [...players].sort((a, b) => a.y - b.y);
      sortedPlayers.forEach((p, playerDrawIdx) => {
        const isControlled = p.id === controlledId;
        const isPressingMate = pressActive && p.id === pressingMateId;
        const isCelebrating = goalCelebrationTimer > 0 && p.team === celebratingTeam;
        const isScorer = isCelebrating && p.id === celebratingScorerId;

        // Compute dance offsets, squash/stretch, tilt, and accessories
        let danceDx = 0;
        let danceHopY = 0;
        let danceRot = 0;
        let scaleX = 1;
        let scaleY = 1;
        const phase = p.jerseyNumber * 0.65;

        if (isCelebrating) {
          const t = celebrationElapsed;
          if (celebrationDanceIndex === 0) {
            // Sütlaç Zıplaması: bouncy pudding hop with squash-and-stretch
            const wave = Math.abs(Math.sin(t * 9.5 + phase));
            danceHopY = -wave * (isScorer ? 24 : 18);
            scaleY = 0.88 + wave * 0.24;
            scaleX = 1.12 - wave * 0.16;
            danceRot = Math.sin(t * 9.5 + phase) * 0.24;
          } else if (celebrationDanceIndex === 1) {
            // Lokum Dansı: groovy samba shimmy & hip wiggle
            danceDx = Math.sin(t * 11 + phase) * 8;
            danceHopY = -Math.abs(Math.cos(t * 11 + phase)) * 10;
            danceRot = Math.sin(t * 11 + phase) * 0.34;
          } else if (celebrationDanceIndex === 2) {
            // Karamel Kayışı: scorer holds a slick knee-slide pose while mates leap
            if (isScorer) {
              danceHopY = 3 + Math.sin(t * 14) * 1.5;
              danceRot = (p.team === 'player' ? 1 : -1) * 0.32;
              scaleX = 1.12;
              scaleY = 0.9;
            } else {
              const leap = Math.abs(Math.sin(t * 8.5 + phase));
              danceHopY = -leap * 16;
              danceRot = Math.sin(t * 8.5 + phase) * 0.22;
            }
          } else {
            // Şeker Halayı: synchronized rhythmic circle bounce & shoulder sway
            const halayWave = Math.abs(Math.sin(t * 8.2 + playerDrawIdx * 0.35));
            danceHopY = -halayWave * 14;
            danceDx = Math.sin(t * 4.1 + playerDrawIdx * 0.35) * 5;
            danceRot = Math.sin(t * 8.2 + playerDrawIdx * 0.35) * 0.2;
          }
        }

        const drawX = p.x + danceDx;
        const drawY = p.y + danceHopY;

        // Shadow (shrinks slightly as player jumps higher!)
        const jumpScale = Math.max(0.55, 1 + danceHopY / 45);
        ctx.fillStyle = 'rgba(26, 11, 7, 0.35)';
        ctx.beginPath();
        ctx.ellipse(drawX, p.y + 13, 13 * jumpScale, 6 * jumpScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Scorer golden rotating starlight spotlight + rainbow sugar ring
        if (isScorer) {
          ctx.save();
          ctx.translate(drawX, p.y + 11);
          const haloPulse = 1 + 0.14 * Math.sin(celebrationElapsed * 10);
          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 3.5;
          ctx.shadowColor = '#FBBF24';
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.ellipse(0, 0, 24 * haloPulse, 11 * haloPulse, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = '#F472B6';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.ellipse(0, 0, 31 * haloPulse, 14 * haloPulse, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (isCelebrating && celebrationDanceIndex === 3) {
          // Şeker Halayı pulsing candy glow ring under teammates
          const hueColor = playerDrawIdx % 2 === 0 ? '#38BDF8' : '#FB7185';
          ctx.save();
          ctx.strokeStyle = hueColor;
          ctx.lineWidth = 2.5;
          ctx.globalAlpha = 0.75;
          ctx.beginPath();
          ctx.ellipse(drawX, p.y + 11, 19, 9, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (isControlled && goalCelebrationTimer <= 0) {
          // Controlled ring
          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y + 11, 18, 9, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Glowing red/orange pulsing ring under pressing teammate
        if (isPressingMate && goalCelebrationTimer <= 0) {
          const pulse = 0.5 + 0.5 * Math.sin(riverAnimPhase * 9);
          const ringRx = 19 + pulse * 5;
          const ringRy = 10 + pulse * 2.5;
          ctx.save();
          ctx.strokeStyle = pulse > 0.5 ? '#EF4444' : '#F97316';
          ctx.lineWidth = 3.5;
          ctx.shadowColor = '#EF4444';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y + 11, ringRx, ringRy, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Jersey body + celebratory dancing hands / props
        const fill =
          p.team === 'player'
            ? p.isGk
              ? '#10B981'
              : '#F59E0B'
            : p.isGk
              ? '#64748B'
              : matchConfig.opponent.primaryColor;
        const rim = p.team === 'player' ? '#FFFBEB' : matchConfig.opponent.secondaryColor;

        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.rotate(danceRot);
        ctx.scale(scaleX, scaleY);

        // Cute celebratory arms / candy props during goal dance
        if (isCelebrating) {
          const waveY = -8 + Math.sin(celebrationElapsed * 14 + phase) * 5;
          ctx.strokeStyle = rim;
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-11, -1);
          ctx.lineTo(-18, waveY);
          ctx.moveTo(11, -1);
          ctx.lineTo(18, -waveY - 6);
          ctx.stroke();

          if (celebrationDanceIndex === 1) {
            // Lokum Dansı colorful candy pompoms
            ctx.fillStyle = '#EC4899';
            ctx.beginPath();
            ctx.arc(-19, waveY, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#38BDF8';
            ctx.beginPath();
            ctx.arc(19, -waveY - 6, 4.2, 0, Math.PI * 2);
            ctx.fill();
          } else if (celebrationDanceIndex === 3) {
            // Şeker Halayı white/pink fluttering handkerchief ("Mendil")
            ctx.fillStyle = '#FFF1F2';
            ctx.strokeStyle = '#FB7185';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(18, -waveY - 6);
            ctx.lineTo(26, -waveY - 12);
            ctx.lineTo(24, -waveY - 2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }

        ctx.fillStyle = fill;
        ctx.strokeStyle = rim;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Jersey number
        ctx.fillStyle = p.team === 'player' ? '#1A0B06' : '#FFFFFF';
        ctx.font = '800 11px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(p.jerseyNumber), 0, 0.5);

        // Mini golden celebration crown on the scorer
        if (isScorer) {
          ctx.fillStyle = '#FDE047';
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(-7, -14);
          ctx.lineTo(-8, -22);
          ctx.lineTo(-3, -18);
          ctx.lineTo(0, -24);
          ctx.lineTo(3, -18);
          ctx.lineTo(8, -22);
          ctx.lineTo(7, -14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        ctx.restore();

        // Name tag / celebration cheer callouts
        if (isCelebrating && (isScorer || p.jerseyNumber % 3 === 0)) {
          const cheerText = isScorer
            ? 'GOOOOL!'
            : CELEBRATION_CHEERS[(p.jerseyNumber + celebrationDanceIndex) % CELEBRATION_CHEERS.length];
          const floatOffset = Math.sin(celebrationElapsed * 8 + phase) * 3;
          const tagY = drawY - (isScorer ? 38 : 28) + floatOffset;
          ctx.fillStyle = isScorer ? 'rgba(217, 119, 6, 0.95)' : 'rgba(190, 24, 93, 0.9)';
          ctx.fillRect(drawX - 34, tagY - 8, 68, 16);
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(drawX - 34, tagY - 8, 68, 16);
          ctx.fillStyle = '#FFFBEB';
          ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cheerText, drawX, tagY);
        } else if (isPressingMate && goalCelebrationTimer <= 0) {
          ctx.fillStyle = 'rgba(185, 28, 28, 0.92)';
          ctx.fillRect(p.x - 36, p.y - 31, 72, 16);
          ctx.fillStyle = '#FEF08A';
          ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('PRES AKTİF!', p.x, p.y - 23);
        } else if ((isControlled || ball.ownerId === p.id) && goalCelebrationTimer <= 0) {
          ctx.fillStyle = 'rgba(22, 11, 7, 0.85)';
          ctx.fillRect(p.x - 40, p.y - 30, 80, 15);
          ctx.fillStyle = isControlled ? '#FDE047' : '#FFF8F0';
          ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.shortName, p.x, p.y - 22.5);
        }
      });

      // 8. ICE CREAM BALL (Vanilla or "Çikolatalı Dondurma" 1.5x state)
      // Shadow
      ctx.fillStyle = 'rgba(26, 11, 7, 0.35)';
      ctx.beginPath();
      ctx.ellipse(ball.x, ball.y + 11, ball.radius * 0.9, ball.radius * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      // Power shot comet aura
      if (ball.isPowerShot) {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius + 7, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(ball.x, ball.y);
      ctx.rotate(ball.spin);

      const isChoc = ball.chocolateTimer > 0;
      // Scoop base
      ctx.fillStyle = isChoc ? '#4E210A' : '#FFFDF2';
      ctx.strokeStyle = isChoc ? '#F59E0B' : '#B45309';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (isChoc) {
        // Glossy chocolate glaze highlight + swirl
        ctx.fillStyle = '#7C3716';
        ctx.beginPath();
        ctx.arc(-3, -3, ball.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.beginPath();
        ctx.arc(-5, -5, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Vanilla scoop sprinkles / specks
        ctx.fillStyle = '#D97706';
        ctx.fillRect(-5, -4, 3, 2);
        ctx.fillStyle = '#F43F5E';
        ctx.fillRect(3, -5, 2.5, 2.5);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(-2, 4, 3, 2);
      }
      ctx.restore();

      // 9. CANDY RAIN GOAL CELEBRATION
      for (const c of candies) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        if (c.shape === 'bar') {
          ctx.fillRect(-c.size * 0.7, -c.size * 0.4, c.size * 1.4, c.size * 0.8);
          ctx.strokeStyle = '#FFF8F0';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(-c.size * 0.7, -c.size * 0.4, c.size * 1.4, c.size * 0.8);
        } else if (c.shape === 'wrapper') {
          ctx.beginPath();
          ctx.arc(0, 0, c.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-c.size * 0.5, 0);
          ctx.lineTo(-c.size * 0.9, -4);
          ctx.lineTo(-c.size * 0.9, 4);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(c.size * 0.5, 0);
          ctx.lineTo(c.size * 0.9, -4);
          ctx.lineTo(c.size * 0.9, 4);
          ctx.closePath();
          ctx.fill();
        } else if (c.shape === 'star') {
          ctx.beginPath();
          for (let s = 0; s < 5; s++) {
            const outerA = (s * 2 * Math.PI) / 5 - Math.PI / 2;
            const innerA = outerA + Math.PI / 5;
            const rOuter = c.size * 0.65;
            const rInner = c.size * 0.28;
            if (s === 0) {
              ctx.moveTo(Math.cos(outerA) * rOuter, Math.sin(outerA) * rOuter);
            } else {
              ctx.lineTo(Math.cos(outerA) * rOuter, Math.sin(outerA) * rOuter);
            }
            ctx.lineTo(Math.cos(innerA) * rInner, Math.sin(innerA) * rInner);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, c.size * 0.52, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.beginPath();
          ctx.arc(-2, -2, c.size * 0.18, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 10. CELEBRATION / GOLDEN GOAL / PRES CALLOUT BANNER
      if (goalBanner) {
        const hasDance = Boolean(celebratingTeam);
        const boxW = 580;
        const boxH = hasDance ? 114 : 96;
        const boxX = CANVAS_W / 2 - boxW / 2;
        const boxY = hasDance ? PITCH_TOP + 22 : CANVAS_H / 2 - boxH / 2;

        ctx.fillStyle = 'rgba(22, 11, 7, 0.86)';
        ctx.fillRect(boxX, boxY, boxW, boxH);
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 4;
        ctx.strokeRect(boxX, boxY, boxW, boxH);

        ctx.fillStyle = '#FDE047';
        ctx.font = '800 42px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(goalBanner, CANVAS_W / 2, hasDance ? boxY + 42 : CANVAS_H / 2);

        if (hasDance) {
          ctx.fillStyle = '#FBCFE8';
          ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(
            `Kutlama Dansı: ${DANCE_NAMES[celebrationDanceIndex]}  •  Değiştir: Boşluk / Şut`,
            CANVAS_W / 2,
            boxY + 86
          );
        }
      } else if (pressBannerTimer > 0 && pressActive) {
        ctx.fillStyle = 'rgba(153, 27, 27, 0.88)';
        ctx.fillRect(CANVAS_W / 2 - 110, PITCH_TOP + 12, 220, 34);
        ctx.strokeStyle = '#FB923C';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(CANVAS_W / 2 - 110, PITCH_TOP + 12, 220, 34);

        ctx.fillStyle = '#FEF08A';
        ctx.font = '800 20px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('PRES AKTİF!', CANVAS_W / 2, PITCH_TOP + 29);
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.035, Math.max(0.001, rawDt));

      if (!pausedRef.current && !matchEnded) {
        update(dt);
      }
      draw();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [buildTeams, buildWaferBlocks, matchConfig]);

  // Virtual Joystick Pointer Handlers
  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    joyOriginRef.current = { x: cx, y: cy, pointerId: e.pointerId };
    updateJoystickFromClient(e.clientX, e.clientY);
  };

  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    const maxR = 42;
    const dx = clientX - joyOriginRef.current.x;
    const dy = clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0 ? Math.sin(angle) * clamped : 0;
    joystickVecRef.current = { x: kx / maxR, y: ky / maxR };
    setJoyKnob({ x: kx, y: ky, active: true });
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyOriginRef.current.pointerId !== e.pointerId) return;
    updateJoystickFromClient(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyOriginRef.current.pointerId !== e.pointerId) return;
    joyOriginRef.current.pointerId = null;
    joystickVecRef.current = { x: 0, y: 0 };
    setJoyKnob({ x: 0, y: 0, active: false });
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#130804] text-[#FFF8F0] select-none overflow-hidden">
      {/* Top Broadcast Match HUD */}
      <div className="flex items-center justify-between gap-2 border-b border-amber-500/25 bg-[#1D0D07]/95 px-3 py-2 sm:px-5">
        {/* Left: Scoreboard */}
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-[#2A150D] px-2.5 py-1">
            <span className="text-[11px] sm:text-xs font-bold text-amber-200 whitespace-nowrap">
              {matchConfig.mode === 'draft' ? 'DRAFT XI' : 'TATLI FC'} ({matchConfig.customTeamGen ?? teamGen})
            </span>
            <span className="font-display text-2xl sm:text-3xl font-extrabold text-amber-300 tabular-nums leading-none">
              {hudState.playerGoals}
            </span>
            <span className="text-amber-200/50 font-bold">-</span>
            <span className="font-display text-2xl sm:text-3xl font-extrabold text-white tabular-nums leading-none">
              {hudState.opponentGoals}
            </span>
            <span className="text-[11px] sm:text-xs font-bold text-white/85 truncate max-w-[110px] sm:max-w-none">
              {matchConfig.opponent.name}
            </span>
          </div>

          <div className="rounded-xl border border-amber-500/25 bg-[#26130B] px-3 py-1.5 font-mono-num text-xs sm:text-sm font-bold text-amber-200 tabular-nums">
            {hudState.goldenGoal ? 'ALTIN GOL' : formatTime(hudState.timeLeft)}
          </div>
        </div>

        {/* Center: Chocolate Boost & Pres Stamina Status */}
        <div className="hidden md:flex items-center gap-3">
          {hudState.pressActive ? (
            <div className="rounded-xl border border-orange-400/70 bg-rose-950/85 px-3 py-1 text-xs font-extrabold text-amber-200 tabular-nums">
              PRES AKTİF! · Enerji %{hudState.pressStamina}
            </div>
          ) : hudState.chocolateSeconds > 0 ? (
            <div className="rounded-xl border border-amber-400/50 bg-amber-950/70 px-3 py-1 text-xs font-extrabold text-amber-200 tabular-nums">
              Çikolatalı Dondurma (1.5x Hız/Güç) · {hudState.chocolateSeconds}s
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-amber-100/80">
              <span>PRES (Q/C):</span>
              <div className="h-2 w-20 overflow-hidden rounded-full bg-black/50 border border-amber-500/25">
                <div
                  className={`h-full transition-all duration-100 ${
                    hudState.pressCooldown > 0 ? 'bg-rose-500' : 'bg-orange-400'
                  }`}
                  style={{ width: `${hudState.pressStamina}%` }}
                />
              </div>
              {hudState.pressCooldown > 0 && (
                <span className="font-mono-num text-[11px] text-rose-300 tabular-nums">
                  {hudState.pressCooldown}s
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right: Collected Wafers & Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-[#2A150D] px-2.5 py-1.5">
            <WaferIcon className="h-4 w-4 shrink-0" />
            <span className="font-mono-num text-xs sm:text-sm font-bold text-amber-300 tabular-nums">
              +{hudState.wafersCollected}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowTouchControls((v) => !v)}
            className={`flex h-9 items-center gap-1 rounded-xl border px-2.5 text-xs font-bold transition-colors cursor-pointer ${
              showTouchControls
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-amber-500/25 bg-[#2A150D] text-amber-100/80'
            }`}
            title="Dokunmatik Kontrolleri Aç/Kapat"
          >
            <Smartphone className="h-4 w-4" />
            <span className="hidden sm:inline">Dokunmatik</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/25 bg-[#2A150D] text-amber-100 hover:bg-[#3A1E13] cursor-pointer"
            title={isMuted ? 'Sesi Aç' : 'Sesi Kapat'}
          >
            {isMuted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
          </button>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="flex h-9 items-center gap-1 rounded-xl border border-amber-500/25 bg-[#2A150D] px-2.5 text-xs font-bold text-amber-100 hover:bg-[#3A1E13] cursor-pointer"
          >
            <Pause className="h-4 w-4" />
            <span className="hidden sm:inline">Duraklat</span>
          </button>
        </div>
      </div>

      {/* Mobile Chocolate Boost Bar */}
      {hudState.chocolateSeconds > 0 && (
        <div className="md:hidden bg-amber-900/70 border-b border-amber-400/30 px-3 py-1 text-center text-[11px] font-bold text-amber-200 tabular-nums">
          Çikolatalı Dondurma (1.5x Hız &amp; Şut Gücü) · {hudState.chocolateSeconds}s
        </div>
      )}

      {/* Main Responsive Canvas Stage */}
      <div className="relative flex-1 flex items-center justify-center p-2 sm:p-4 overflow-hidden">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="max-h-full max-w-full aspect-[12/7] rounded-2xl border-2 border-amber-500/40 shadow-[0_20px_50px_rgba(0,0,0,0.75)] bg-[#3B1809]"
        />

        {/* On-Screen Touch Virtual Joystick + Arcade Buttons */}
        {showTouchControls && !paused && !finalResult && (
          <>
            {/* Left Virtual Joystick */}
            <div
              onPointerDown={handleJoyDown}
              onPointerMove={handleJoyMove}
              onPointerUp={handleJoyUp}
              onPointerCancel={handleJoyUp}
              className="absolute bottom-5 left-5 z-20 flex h-32 w-32 items-center justify-center rounded-full border-2 border-amber-300/45 bg-black/40 backdrop-blur-sm touch-none"
            >
              <div
                style={{
                  transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                }}
                className={`h-14 w-14 rounded-full border-2 border-amber-200 shadow-lg transition-transform duration-75 ${
                  joyKnob.active ? 'bg-amber-400/90' : 'bg-amber-500/70'
                }`}
              />
            </div>

            {/* Right Action Buttons: PRES, PAS, ŞUT, SERT ŞUT */}
            <div className="absolute bottom-5 right-5 z-20 flex items-end gap-2.5 sm:gap-3 touch-none">
              {/* PRES Button with Stamina / Cooldown Bar */}
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    touchPressHeldRef.current = true;
                    pressLatchRef.current = 0.45;
                  }}
                  onPointerUp={() => {
                    touchPressHeldRef.current = false;
                  }}
                  onPointerCancel={() => {
                    touchPressHeldRef.current = false;
                  }}
                  onPointerLeave={() => {
                    touchPressHeldRef.current = false;
                  }}
                  className={`flex h-15 w-15 sm:h-16 sm:w-16 flex-col items-center justify-center rounded-full border-2 font-display text-base sm:text-lg font-extrabold text-white shadow-lg transition-transform active:scale-90 cursor-pointer ${
                    hudState.pressActive
                      ? 'border-yellow-200 bg-rose-600 shadow-[0_0_20px_rgba(239,68,68,0.7)]'
                      : hudState.pressCooldown > 0
                        ? 'border-white/30 bg-slate-700/80 text-white/60'
                        : 'border-orange-200 bg-orange-600/90'
                  }`}
                >
                  <span>PRES</span>
                  <span className="text-[9px] font-sans font-bold leading-none opacity-90">
                    {hudState.pressCooldown > 0 ? `${hudState.pressCooldown}s` : `%${hudState.pressStamina}`}
                  </span>
                </button>
                <div className="h-1.5 w-14 overflow-hidden rounded-full bg-black/70 border border-white/25">
                  <div
                    className={`h-full transition-all duration-100 ${
                      hudState.pressCooldown > 0 ? 'bg-rose-500' : 'bg-orange-400'
                    }`}
                    style={{ width: `${hudState.pressStamina}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  pendingActionRef.current = 'pass';
                }}
                className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-emerald-200 bg-emerald-600/90 font-display text-lg font-extrabold text-white shadow-lg active:scale-90 cursor-pointer"
              >
                PAS
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  pendingActionRef.current = 'shoot';
                }}
                className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-sky-200 bg-sky-600/90 font-display text-lg font-extrabold text-white shadow-lg active:scale-90 cursor-pointer"
              >
                ŞUT
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  pendingActionRef.current = 'power';
                }}
                className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-amber-200 bg-gradient-to-b from-orange-500 to-rose-600 font-display text-lg font-extrabold text-white shadow-xl active:scale-90 text-center leading-tight cursor-pointer"
              >
                SERT
                <br />
                ŞUT
              </button>
            </div>
          </>
        )}
      </div>

      {/* Bottom Desktop Hint Strip */}
      <div className="hidden sm:flex items-center justify-center gap-5 border-t border-amber-500/15 bg-[#190B06] py-1.5 text-[11px] text-amber-100/75">
        <span>Hareket: WASD / Oklar</span>
        <span>·</span>
        <span>PAS: Boşluk</span>
        <span>·</span>
        <span>ŞUT: E</span>
        <span>·</span>
        <span className="text-amber-300 font-semibold">SERT ŞUT: Shift</span>
        <span>·</span>
        <span className="text-orange-300 font-semibold">PRES (İkili Baskı): Q / C</span>
        <span>·</span>
        <span>Aktif Oyuncu: {hudState.controlledName}</span>
      </div>

      {/* Pause Modal */}
      {paused && !finalResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-amber-400/40 bg-[#24120B] p-6 text-center space-y-4 shadow-2xl">
            <h2 className="font-display text-3xl font-extrabold text-white">OYUN DURAKLATILDI</h2>
            <p className="text-xs text-amber-100/75">
              Maça devam edebilir veya Ana Merkeze dönebilirsin.
            </p>
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 font-display text-xl font-extrabold text-[#1A0B06] hover:bg-amber-400 cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" />
                Devam Et
              </button>
              <button
                type="button"
                onClick={onAbortMatch}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/15 py-2.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Maçtan Çık
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Time Result Modal */}
      {finalResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-400/50 bg-gradient-to-b from-[#33190E] to-[#1D0D07] p-6 text-center space-y-5 shadow-2xl">
            <div>
              <p className="text-xs font-bold tracking-wide text-amber-300">
                {finalResult.mode === 'tournament' && finalResult.tournamentRound
                  ? TOURNAMENT_ROUNDS[finalResult.tournamentRound].title.toUpperCase()
                  : finalResult.mode === 'draft' && finalResult.draftStage
                    ? DRAFT_CHALLENGE_STAGES[finalResult.draftStage].title.toUpperCase()
                    : 'HIZLI MAÇ SONUCU'}
              </p>
              <h2 className="mt-1 font-display text-4xl font-extrabold text-white">
                {finalResult.won ? 'GALİBİYET!' : finalResult.draw ? 'BERABERLİK' : 'MAĞLUBİYET'}
              </h2>
            </div>

            <div className="flex items-center justify-center gap-6 rounded-2xl border border-white/10 bg-black/35 py-4 px-5">
              <div className="text-center">
                <span className="block text-xs font-bold text-amber-200">
                  {finalResult.mode === 'draft' ? 'DRAFT XI' : 'TATLI FC'}
                </span>
                <span className="font-display text-5xl font-extrabold text-amber-300 tabular-nums">
                  {finalResult.playerGoals}
                </span>
              </div>
              <span className="font-display text-3xl font-bold text-white/40">-</span>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1.5">
                  <DessertEmblem motif={finalResult.opponent.crestMotif} className="w-4 h-4" />
                  <span className="text-xs font-bold text-white/90">{finalResult.opponent.name}</span>
                </div>
                <span className="font-display text-5xl font-extrabold text-white tabular-nums">
                  {finalResult.opponentGoals}
                </span>
              </div>
            </div>

            {/* Rewards Breakdown */}
            <div className="space-y-2 rounded-xl border border-amber-500/20 bg-[#180B06] p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-amber-100/75">Kaleden Kırılan Gofret Parçası</span>
                <span className="font-mono-num font-bold text-amber-300 tabular-nums">
                  +{finalResult.waferCollectedInMatch}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-amber-100/75">Maç Sonucu Bonusu</span>
                <span className="font-mono-num font-bold text-emerald-300 tabular-nums">
                  +{finalResult.bonusWaferReward} Gofret Parçası
                </span>
              </div>
              {finalResult.goldChocolateReward > 0 && (
                <div className="flex items-center justify-between border-t border-amber-500/20 pt-2">
                  <span className="font-bold text-yellow-200">
                    {finalResult.mode === 'draft' ? 'Draft Ödülü' : 'Büyük Final Şampiyonluk Ödülü'}
                  </span>
                  <span className="font-mono-num font-extrabold text-yellow-300 tabular-nums">
                    +{finalResult.goldChocolateReward} Altın Çikolata
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onFinishMatch(finalResult)}
              className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-3.5 font-display text-2xl font-extrabold text-[#1A0B06] shadow-lg hover:brightness-105 cursor-pointer"
            >
              Ödülleri Al ve Devam Et
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
