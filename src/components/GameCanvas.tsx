import { useEffect, useRef } from 'react';
import { SoundEngine } from '../game/audio';
import { getLevelSectionInfo, LEVEL_LENGTH_TILES } from '../game/level';
import {
  drawBackground,
  drawCheckpointCrystal,
  drawLevelItem,
  drawPlayer,
  drawTrailAndParticles,
} from '../game/renderer';
import { saveBestProgress, saveTotalAttempts } from '../game/storage';
import {
  Checkpoint,
  CUBE_GRAVITY,
  CUBE_JUMP_VEL,
  CubeSkinId,
  GameHUDState,
  GameScreen,
  GravityDir,
  LevelId,
  LevelItem,
  PAD_JUMP_VEL,
  Particle,
  PLAYER_SIZE,
  PlayerMode,
  SHIP_CEILING_TILES,
  SHIP_GRAVITY,
  SHIP_MAX_VY,
  SHIP_THRUST,
  ShipSkinId,
  SPEED,
  TILE,
  TrailPoint,
  VictoryStats,
} from '../game/types';

interface GameCanvasProps {
  screen: GameScreen;
  levelId: LevelId;
  level: LevelItem[];
  isCustomLevel: boolean;
  practiceMode: boolean;
  cubeSkin: CubeSkinId;
  shipSkin: ShipSkinId;
  sound: SoundEngine;
  initialBest: number;
  initialAttempts: number;
  restartSignal: number;
  placeCheckpointSignal: number;
  removeCheckpointSignal: number;
  onHUDUpdate: (hud: GameHUDState) => void;
  onVictory: (stats: VictoryStats) => void;
}

export function GameCanvas({
  screen,
  levelId,
  level,
  isCustomLevel,
  practiceMode,
  cubeSkin,
  shipSkin,
  sound,
  initialBest,
  initialAttempts,
  restartSignal,
  placeCheckpointSignal,
  removeCheckpointSignal,
  onHUDUpdate,
  onVictory,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenRef = useRef<GameScreen>(screen);
  const levelIdRef = useRef<LevelId>(levelId);
  const levelRef = useRef<LevelItem[]>(level);
  const isCustomRef = useRef<boolean>(isCustomLevel);
  const practiceRef = useRef<boolean>(practiceMode);
  const cubeSkinRef = useRef<CubeSkinId>(cubeSkin);
  const shipSkinRef = useRef<ShipSkinId>(shipSkin);
  const onHUDUpdateRef = useRef(onHUDUpdate);
  const onVictoryRef = useRef(onVictory);
  const bestRef = useRef(initialBest);

  screenRef.current = screen;
  levelIdRef.current = levelId;
  levelRef.current = level;
  isCustomRef.current = isCustomLevel;
  practiceRef.current = practiceMode;
  cubeSkinRef.current = cubeSkin;
  shipSkinRef.current = shipSkin;
  bestRef.current = initialBest;
  onHUDUpdateRef.current = onHUDUpdate;
  onVictoryRef.current = onVictory;

  // Keep chiptune soundtrack matched to current level
  useEffect(() => {
    sound.setTrack(isCustomLevel ? 'level1' : levelId);
  }, [levelId, isCustomLevel, sound]);

  // Compute level finish x coordinate in tiles
  const getFinishTileX = (items: LevelItem[]) => {
    const fin = items.find((i) => i.kind === 'finish');
    if (fin) return fin.x;
    const maxX = items.reduce((m, i) => Math.max(m, i.x + (i.w ?? 1)), 20);
    return Math.max(LEVEL_LENGTH_TILES, maxX + 8);
  };

  // Internal mutable simulation state kept outside React renders for 60/120 FPS smoothness
  const simRef = useRef({
    x: 0, // world x in px (player center x)
    y: -PLAYER_SIZE / 2, // world y in px relative to floor (0 is floor, negative is UP)
    vy: 0,
    angle: 0,
    mode: 'CUBE' as PlayerMode,
    gravity: 1 as GravityDir,
    onGround: true,
    dead: false,
    deathTimer: 0,
    won: false,
    wonTimer: 0,
    holding: false,
    jumpQueued: false,
    attempts: initialAttempts > 0 ? 1 : 1,
    totalAttempts: initialAttempts,
    runStartElapsed: 0,
    totalElapsed: 0,
    triggeredPortals: new Set<number>(),
    triggeredPads: new Set<number>(),
    checkpoints: [] as Checkpoint[],
    particles: [] as Particle[],
    trail: [] as TrailPoint[],
    trailAccum: 0,
    shipFactor: 0,
    shakeTimer: 0,
    shakeMag: 0,
    bannerText: '',
    bannerTimer: 0,
    menuCameraX: 0,
    lastHudPush: 0,
    time: 0,
  });

  const placeCheckpoint = () => {
    const s = simRef.current;
    if (screenRef.current !== 'PLAYING' || !practiceRef.current || s.dead || s.won) return;
    s.checkpoints.push({
      x: s.x,
      y: s.y,
      vy: s.vy,
      angle: s.angle,
      mode: s.mode,
      gravity: s.gravity,
      onGround: s.onGround,
      shipFactor: s.shipFactor,
      triggeredPortals: Array.from(s.triggeredPortals),
      triggeredPads: Array.from(s.triggeredPads),
    });
    sound.playCheckpoint();
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12;
      s.particles.push({
        x: s.x,
        y: s.y,
        vx: Math.cos(ang) * 160,
        vy: Math.sin(ang) * 160,
        size: 8,
        life: 0.45,
        maxLife: 0.45,
        color: i % 2 === 0 ? '#4ADE80' : '#DCFCE7',
        rotation: 0,
        vRot: 8,
        shape: 'triangle',
      });
    }
    s.bannerText = 'Чекпоинт установлен';
    s.bannerTimer = 0.9;
  };

  const removeLastCheckpoint = () => {
    const s = simRef.current;
    if (screenRef.current !== 'PLAYING' || !practiceRef.current || s.checkpoints.length === 0) return;
    s.checkpoints.pop();
    sound.playCheckpointRemove();
    s.bannerText = 'Чекпоинт удалён';
    s.bannerTimer = 0.8;
  };

  const respawnAtCheckpoint = (cp: Checkpoint) => {
    const s = simRef.current;
    s.x = cp.x;
    s.y = cp.y;
    s.vy = cp.vy * 0.4; // slightly softened vertical momentum so respawn feels safe
    s.angle = cp.angle;
    s.mode = cp.mode;
    s.gravity = cp.gravity;
    s.onGround = cp.onGround;
    s.shipFactor = cp.shipFactor;
    s.triggeredPortals = new Set(cp.triggeredPortals);
    s.triggeredPads = new Set(cp.triggeredPads);
    s.dead = false;
    s.deathTimer = 0;
    s.trail = [];
    s.particles = [];
    s.shakeTimer = 0;
    s.jumpQueued = false;
    s.attempts += 1;
    s.totalAttempts += 1;
    sound.setPhase(
      isCustomRef.current
        ? s.mode === 'SHIP'
          ? s.gravity === -1
            ? 2
            : 1
          : 0
        : getLevelSectionInfo(levelIdRef.current, s.x / TILE).phaseIndex
    );
  };

  const resetRun = (countAttempt: boolean, clearCheckpoints = false) => {
    const s = simRef.current;
    s.x = 0;
    s.y = -PLAYER_SIZE / 2;
    s.vy = 0;
    s.angle = 0;
    s.mode = 'CUBE';
    s.gravity = 1;
    s.onGround = true;
    s.dead = false;
    s.deathTimer = 0;
    s.won = false;
    s.wonTimer = 0;
    s.runStartElapsed = 0;
    s.triggeredPortals.clear();
    s.triggeredPads.clear();
    if (clearCheckpoints) {
      s.checkpoints = [];
    }
    s.trail = [];
    s.particles = [];
    s.shipFactor = 0;
    s.shakeTimer = 0;
    s.bannerText = '';
    s.bannerTimer = 0;
    s.jumpQueued = false;
    sound.setPhase(levelIdRef.current === 'level2' ? 5 : 0);
    if (countAttempt) {
      s.attempts += 1;
      s.totalAttempts += 1;
      if (!isCustomRef.current && !practiceRef.current) {
        saveTotalAttempts(s.totalAttempts);
      }
    }
  };

  // Explicit restart triggered from UI (Play Again / Restart button / R key)
  useEffect(() => {
    if (restartSignal === 0) return;
    const s = simRef.current;
    s.attempts = 1;
    s.totalElapsed = 0;
    resetRun(false, true);
    if (screenRef.current === 'PLAYING') {
      sound.startMusic();
    }
  }, [restartSignal]);

  // Triggered by on-screen Practice Mode buttons
  useEffect(() => {
    if (placeCheckpointSignal === 0) return;
    placeCheckpoint();
  }, [placeCheckpointSignal]);

  useEffect(() => {
    if (removeCheckpointSignal === 0) return;
    removeLastCheckpoint();
  }, [removeCheckpointSignal]);

  // Sync music with screen state
  useEffect(() => {
    if (screen === 'PLAYING') {
      const s = simRef.current;
      if (s.won) {
        s.attempts = 1;
        s.totalElapsed = 0;
        resetRun(false);
      }
      sound.startMusic();
    } else if (screen === 'PAUSED' || screen === 'EDITOR') {
      sound.stopMusic();
    } else if (screen === 'MENU' || screen === 'CREDITS') {
      sound.stopMusic();
    }
  }, [screen, sound]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const spawnBurst = (wx: number, wy: number, colors: string[], count: number, speed: number, shape: Particle['shape']) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
        const spd = speed * (0.4 + Math.random() * 0.9);
        s.particles.push({
          x: wx,
          y: wy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          size: 7 + Math.random() * 9,
          life: 0.45 + Math.random() * 0.45,
          maxLife: 0.9,
          color: colors[i % colors.length],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 14,
          shape,
        });
      }
    };

    const showBanner = (text: string) => {
      const s = simRef.current;
      s.bannerText = text;
      s.bannerTimer = 1.65;
    };

    const triggerDeath = () => {
      const s = simRef.current;
      if (s.dead || s.won) return;
      s.dead = true;
      s.deathTimer = practiceRef.current && s.checkpoints.length > 0 ? 0.36 : 0.58;
      s.shakeTimer = 0.24;
      s.shakeMag = 11;
      sound.stopMusic();
      sound.playDeath();
      spawnBurst(s.x, s.y, ['#FFE45E', '#F59E0B', '#38BDF8', '#FFFFFF'], 22, 340, 'square');

      const finishPx = getFinishTileX(levelRef.current) * TILE;
      const pct = Math.min(99, Math.max(0, Math.floor((s.x / finishPx) * 100)));
      if (!isCustomRef.current && !practiceRef.current && pct > bestRef.current) {
        bestRef.current = pct;
        saveBestProgress(levelIdRef.current, pct);
      }
    };

    const triggerVictory = () => {
      const s = simRef.current;
      if (s.won) return;
      s.won = true;
      s.wonTimer = 0.95;
      sound.stopMusic();
      sound.playVictory();
      spawnBurst(s.x, s.y, ['#FACC15', '#38BDF8', '#4ADE80', '#FFFFFF', '#FB7185'], 44, 420, 'circle');
      if (!isCustomRef.current && !practiceRef.current) {
        bestRef.current = 100;
        saveBestProgress(levelIdRef.current, 100);
      }
    };

    // Physics step (fixed micro-step to guarantee identical jump arcs across all devices)
    const stepPhysics = (dt: number) => {
      const s = simRef.current;
      const items = levelRef.current;
      const finishTileX = getFinishTileX(items);
      const finishPx = finishTileX * TILE;

      // Update particles regardless of death/victory
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 900 * dt;
        p.rotation += p.vRot * dt;
        p.life -= dt;
        if (p.life <= 0) {
          s.particles.splice(i, 1);
        }
      }

      if (s.shakeTimer > 0) {
        s.shakeTimer = Math.max(0, s.shakeTimer - dt);
      }

      if (s.bannerTimer > 0) {
        s.bannerTimer = Math.max(0, s.bannerTimer - dt);
      }

      // Decay trail
      for (let i = s.trail.length - 1; i >= 0; i--) {
        s.trail[i].alpha -= dt * 3.1;
        if (s.trail[i].alpha <= 0) {
          s.trail.splice(i, 1);
        }
      }

      if (s.dead) {
        s.deathTimer -= dt;
        if (s.deathTimer <= 0 && screenRef.current === 'PLAYING') {
          if (practiceRef.current && s.checkpoints.length > 0) {
            respawnAtCheckpoint(s.checkpoints[s.checkpoints.length - 1]);
          } else {
            resetRun(true, false);
          }
          sound.startMusic();
        }
        return;
      }

      if (s.won) {
        s.x += SPEED * 0.4 * dt;
        s.wonTimer -= dt;
        if (s.wonTimer <= 0 && screenRef.current === 'PLAYING') {
          onVictoryRef.current({
            attempts: s.attempts,
            runTimeSeconds: s.runStartElapsed,
            totalTimeSeconds: s.totalElapsed,
            isPractice: practiceRef.current,
            checkpointsUsed: s.checkpoints.length,
          });
        }
        return;
      }

      s.runStartElapsed += dt;
      s.totalElapsed += dt;

      const prevX = s.x;
      const prevY = s.y;
      s.x += SPEED * dt;

      // Smoothly update ship ceiling transition
      const targetShipFactor = s.mode === 'SHIP' ? 1 : 0;
      s.shipFactor += (targetShipFactor - s.shipFactor) * Math.min(1, dt * 8);

      const ceilingY = -SHIP_CEILING_TILES * TILE;
      const half = PLAYER_SIZE / 2;

      if (s.mode === 'CUBE') {
        if ((s.holding || s.jumpQueued) && s.onGround) {
          s.vy = CUBE_JUMP_VEL * s.gravity;
          s.onGround = false;
          s.jumpQueued = false;
          sound.playJump();
        }
        s.vy += CUBE_GRAVITY * s.gravity * dt;
        if (Math.abs(s.vy) > 1300) {
          s.vy = Math.sign(s.vy) * 1300;
        }
        s.y += s.vy * dt;

        // Rotate smoothly while airborne; snap to nearest 90 deg on ground
        if (!s.onGround) {
          s.angle += 6.9 * s.gravity * dt;
        } else {
          const snap = Math.round(s.angle / (Math.PI / 2)) * (Math.PI / 2);
          s.angle += (snap - s.angle) * Math.min(1, dt * 22);
        }
      } else {
        // SHIP MODE — Authentic GD thrust/gravity symmetry
        const ay = s.holding ? -SHIP_THRUST * s.gravity : SHIP_GRAVITY * s.gravity;
        s.vy += ay * dt;
        if (s.vy > SHIP_MAX_VY) s.vy = SHIP_MAX_VY;
        if (s.vy < -SHIP_MAX_VY) s.vy = -SHIP_MAX_VY;
        s.y += s.vy * dt;
        const targetAngle = Math.max(-0.55, Math.min(0.55, s.vy / 880));
        s.angle += (targetAngle - s.angle) * Math.min(1, dt * 14);
      }

      // Reset grounded flag and check collisions
      let grounded = false;

      // Floor collision (y = 0)
      if (s.y + half >= 0) {
        s.y = -half;
        if (s.gravity === 1) {
          s.vy = 0;
          grounded = true;
        } else if (s.mode === 'SHIP') {
          s.vy = 0;
        }
      }

      // Ceiling collision during ship mode (or inverted cube)
      if (s.mode === 'SHIP' || s.gravity === -1) {
        if (s.y - half <= ceilingY) {
          s.y = ceilingY + half;
          if (s.gravity === -1) {
            s.vy = 0;
            grounded = true;
          } else {
            s.vy = 0;
          }
        }
      }

      // Player hitbox for blocks vs slightly forgiving inner box for spikes
      const pLeft = s.x - half;
      const pRight = s.x + half;
      const pTop = s.y - half;
      const pBottom = s.y + half;

      const prevBottom = prevY + half;
      const prevTop = prevY - half;
      void prevX;

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const w = (it.w ?? 1) * TILE;
        const h = (it.h ?? 1) * TILE;
        const ix = it.x * TILE;
        const iRight = ix + w;

        // Broad-phase horizontal skip
        if (iRight < pLeft - 24 || ix > pRight + 24) continue;

        const iBottom = -it.y * TILE;
        const iTop = iBottom - h;

        if (it.kind === 'block') {
          if (pRight > ix + 3 && pLeft < iRight - 3 && pBottom > iTop + 1 && pTop < iBottom - 1) {
            if (s.mode === 'CUBE') {
              // Forgiving landing on top edge (normal gravity)
              if (s.gravity === 1 && prevBottom <= iTop + 14 && s.vy >= -40) {
                s.y = iTop - half;
                s.vy = 0;
                grounded = true;
              } else if (s.gravity === -1 && prevTop >= iBottom - 14 && s.vy <= 40) {
                s.y = iBottom + half;
                s.vy = 0;
                grounded = true;
              } else {
                triggerDeath();
                return;
              }
            } else {
              // Ship slides off top/bottom gently if brushing horizontally, crashes on front face
              if (prevBottom <= iTop + 12 && s.vy >= -20) {
                s.y = iTop - half;
                s.vy = 0;
              } else if (prevTop >= iBottom - 12 && s.vy <= 20) {
                s.y = iBottom + half;
                s.vy = 0;
              } else {
                triggerDeath();
                return;
              }
            }
          }
          continue;
        }

        if (it.kind === 'spike' || it.kind === 'spikeDown') {
          // Generous Geometry Dash style inset hitbox (feels fair & thrilling!)
          const insetX = 19;
          const tipMargin = 24;
          const sLeft = ix + insetX;
          const sRight = iRight - insetX;
          const sTop = it.kind === 'spikeDown' ? iTop + 2 : iTop + tipMargin;
          const sBottom = it.kind === 'spikeDown' ? iBottom - tipMargin : iBottom - 2;

          if (pRight > sLeft && pLeft < sRight && pBottom > sTop && pTop < sBottom) {
            triggerDeath();
            return;
          }
          continue;
        }

        if (it.kind === 'pad') {
          if (
            !s.triggeredPads.has(i) &&
            pRight > ix + 4 &&
            pLeft < iRight - 4 &&
            pBottom > iTop + 22 &&
            pTop < iBottom
          ) {
            s.triggeredPads.add(i);
            s.vy = PAD_JUMP_VEL * s.gravity;
            s.onGround = false;
            sound.playPad();
            spawnBurst(s.x, iBottom - 6, ['#FACC15', '#FEF08A', '#FFFFFF'], 10, 180, 'circle');
          }
          continue;
        }

        if (
          it.kind === 'portalShip' ||
          it.kind === 'portalCube' ||
          it.kind === 'portalGravityInvert' ||
          it.kind === 'portalGravityNormal'
        ) {
          if (!s.triggeredPortals.has(i) && s.x >= ix + TILE * 0.25) {
            s.triggeredPortals.add(i);
            if (it.kind === 'portalShip') {
              s.mode = 'SHIP';
              s.vy *= 0.25;
              s.angle = 0;
              sound.playShipPortal();
              showBanner('Кораблик — удерживай для взлёта');
              spawnBurst(s.x, s.y, ['#2DD4BF', '#FFFFFF'], 16, 260, 'circle');
            } else if (it.kind === 'portalCube') {
              s.mode = 'CUBE';
              s.gravity = 1;
              s.vy = Math.max(s.vy, -120);
              sound.playPortal(false);
              showBanner('Финал — последние шипы');
              spawnBurst(s.x, s.y, ['#4ADE80', '#FACC15', '#FFFFFF'], 16, 260, 'square');
            } else if (it.kind === 'portalGravityInvert') {
              s.gravity = -1;
              s.vy = -120;
              sound.playPortal(true);
              showBanner('Обратная гравитация');
              spawnBurst(s.x, s.y, ['#FACC15', '#FB7185', '#FFFFFF'], 18, 280, 'triangle');
            } else if (it.kind === 'portalGravityNormal') {
              s.gravity = 1;
              s.vy = 120;
              sound.playPortal(false);
              showBanner('Обычная гравитация');
              spawnBurst(s.x, s.y, ['#38BDF8', '#FFFFFF'], 18, 280, 'triangle');
            }
          }
          continue;
        }

        if (it.kind === 'finish') {
          if (s.x >= ix + 10) {
            triggerVictory();
            return;
          }
        }
      }

      // Fallback finish check in case custom level omitted finish gate
      if (s.x >= finishPx) {
        triggerVictory();
        return;
      }

      s.onGround = grounded;

      // Update chiptune music intensity phase
      const tileX = s.x / TILE;
      if (!isCustomRef.current) {
        sound.setPhase(getLevelSectionInfo(levelIdRef.current, tileX).phaseIndex);
      } else {
        sound.setPhase(s.mode === 'SHIP' ? (s.gravity === -1 ? 2 : 1) : 0);
      }

      // Trail emission
      s.trailAccum += dt;
      if (s.trailAccum >= 0.022) {
        s.trailAccum = 0;
        const tColor =
          s.mode === 'SHIP'
            ? s.gravity === -1
              ? '#FACC15'
              : '#2DD4BF'
            : '#38BDF8';
        s.trail.push({
          x: s.x - (s.mode === 'SHIP' ? 22 : 12),
          y: s.y,
          alpha: 0.9,
          color: tColor,
          mode: s.mode,
        });
      }
    };

    // Input handlers (Keyboard for Ubuntu/Windows + Pointer/Touch for Android & Mouse)
    const setHold = (active: boolean) => {
      const s = simRef.current;
      if (active) {
        sound.unlock();
        if (!s.holding && screenRef.current === 'PLAYING') {
          s.jumpQueued = true;
        }
      }
      s.holding = active;
    };

    const isActionKey = (code: string) =>
      code === 'Space' || code === 'ArrowUp' || code === 'KeyW';

    const onKeyDown = (e: KeyboardEvent) => {
      if (screenRef.current !== 'PLAYING') return;
      if (isActionKey(e.code)) {
        e.preventDefault();
        setHold(true);
      } else if (e.code === 'KeyZ' && practiceRef.current) {
        e.preventDefault();
        placeCheckpoint();
      } else if (e.code === 'KeyX' && practiceRef.current) {
        e.preventDefault();
        removeLastCheckpoint();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (isActionKey(e.code)) {
        setHold(false);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (screenRef.current !== 'PLAYING') return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      setHold(true);
    };

    const onPointerUp = () => setHold(false);
    const onBlur = () => setHold(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    const FIXED_DT = 1 / 120;

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      const rawDt = Math.min(0.035, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const s = simRef.current;
      s.time += rawDt;

      // Resize canvas sharply to DPR
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(1, rect.width);
      const cssH = Math.max(1, rect.height);
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Compute responsive world scale so 10-tile corridor fits cleanly on portrait phones & widescreen desktops
      const minScaleW = cssW / 1250;
      const maxScaleH = cssH / (TILE * 11.4);
      const scale = Math.max(0.54, Math.min(1.18, Math.min(maxScaleH * 1.05, Math.max(minScaleW, 0.72))));

      const groundY = Math.round(cssH * 0.8);
      const ceilingY = Math.round(groundY - SHIP_CEILING_TILES * TILE * scale);
      const playerScreenOffsetX = Math.round(cssW * (cssW < 640 ? 0.22 : 0.27));

      const currentScreen = screenRef.current;

      if (currentScreen === 'PLAYING') {
        accumulator += rawDt;
        while (accumulator >= FIXED_DT) {
          stepPhysics(FIXED_DT);
          accumulator -= FIXED_DT;
        }
      } else if (currentScreen === 'MENU' || currentScreen === 'CREDITS' || currentScreen === 'VICTORY') {
        s.menuCameraX += 165 * rawDt;
      }

      // Render world
      ctx.save();
      if (s.shakeTimer > 0 && currentScreen === 'PLAYING') {
        const mag = s.shakeMag * (s.shakeTimer / 0.24);
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      const isPlayingLike = currentScreen === 'PLAYING' || currentScreen === 'PAUSED';
      const camX = isPlayingLike ? s.x : s.menuCameraX;
      const tileX = camX / TILE;

      let phaseIdx = 0;
      if (!isCustomRef.current && isPlayingLike) {
        phaseIdx = getLevelSectionInfo(levelIdRef.current, tileX).phaseIndex;
      } else if (isPlayingLike) {
        phaseIdx = s.mode === 'SHIP' ? (s.gravity === -1 ? 2 : 1) : 0;
      } else if (levelIdRef.current === 'level2') {
        phaseIdx = 5 + Math.floor((s.menuCameraX / 1600) % 3);
      } else {
        phaseIdx = Math.floor((s.menuCameraX / 1600) % 5);
      }

      drawBackground(
        ctx,
        cssW,
        cssH,
        camX,
        groundY,
        ceilingY,
        isPlayingLike ? s.shipFactor : 0,
        phaseIdx,
        s.time
      );

      // Draw visible level obstacles when playing or paused (and subtle preview on menu!)
      const items = isPlayingLike ? levelRef.current : levelRef.current;
      const visibleLeftTile = (camX - playerScreenOffsetX / scale) / TILE - 3;
      const visibleRightTile = (camX + (cssW - playerScreenOffsetX) / scale) / TILE + 3;

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const w = it.w ?? 1;
        if (it.x + w < visibleLeftTile || it.x > visibleRightTile) continue;
        const sx = playerScreenOffsetX + (it.x * TILE - camX) * scale;
        drawLevelItem(ctx, it, sx, groundY, scale, s.time);
      }

      // Draw placed green crystal checkpoints in Practice Mode
      if (isPlayingLike && practiceRef.current && s.checkpoints.length > 0) {
        for (let i = 0; i < s.checkpoints.length; i++) {
          const cp = s.checkpoints[i];
          const cx = playerScreenOffsetX + (cp.x - camX) * scale;
          if (cx < -40 || cx > cssW + 40) continue;
          const cy = groundY + cp.y * scale;
          drawCheckpointCrystal(ctx, cx, cy, scale, s.time, i === s.checkpoints.length - 1);
        }
      }

      // Draw trail, particles, and player
      if (isPlayingLike) {
        drawTrailAndParticles(ctx, s.trail, s.particles, camX, groundY, scale, playerScreenOffsetX);
        if (!s.dead) {
          drawPlayer(
            ctx,
            playerScreenOffsetX,
            groundY + s.y * scale,
            PLAYER_SIZE * scale,
            s.angle,
            s.mode,
            s.gravity,
            s.time,
            s.holding,
            cubeSkinRef.current,
            shipSkinRef.current
          );
        }
      } else if (currentScreen === 'MENU') {
        // Gentle demo cube gliding on the live background
        const bounce = Math.abs(Math.sin(s.time * 3.8)) * 42 * scale;
        drawPlayer(
          ctx,
          playerScreenOffsetX,
          groundY - (PLAYER_SIZE * scale) / 2 - bounce,
          PLAYER_SIZE * scale,
          bounce > 4 ? s.time * 4.5 : 0,
          'CUBE',
          1,
          s.time,
          false,
          cubeSkinRef.current,
          shipSkinRef.current
        );
      }

      // Subtle floating transition banner on portal entry
      if (isPlayingLike && s.bannerTimer > 0 && s.bannerText) {
        const alpha = Math.min(1, s.bannerTimer * 1.4, (1.65 - s.bannerTimer) * 5 + 0.2);
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.font = `700 ${Math.round(Math.max(15, 22 * scale))}px "Russo One", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#071535';
        ctx.fillText(s.bannerText, cssW / 2 + 2, cssH * 0.26 + 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(s.bannerText, cssW / 2, cssH * 0.26);
        ctx.restore();
      }

      ctx.restore();

      // Throttled HUD updates to React (max ~15Hz so zero frame drops)
      if (isPlayingLike && now - s.lastHudPush > 66) {
        s.lastHudPush = now;
        const finishPx = getFinishTileX(levelRef.current) * TILE;
        const pct = Math.min(100, Math.max(0, Math.round((s.x / finishPx) * 100)));
        const sec = isCustomRef.current
          ? s.mode === 'SHIP'
            ? s.gravity === -1
              ? 'Кораблик · Обратная гравитация'
              : 'Кораблик'
            : 'Пользовательский уровень'
          : getLevelSectionInfo(levelIdRef.current, tileX).label;

        onHUDUpdateRef.current({
          progress: pct,
          bestProgress: bestRef.current,
          attempts: s.attempts,
          mode: s.mode,
          gravity: s.gravity,
          sectionLabel: sec,
          elapsedSeconds: s.runStartElapsed,
          muted: sound.isMuted(),
          checkpointCount: s.checkpoints.length,
          practiceMode: practiceRef.current,
        });
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [sound]);

  return (
    <canvas
      ref={canvasRef}
      className="block w-full h-full touch-none cursor-pointer"
      aria-label="Игровое поле Free Dash"
    />
  );
}
