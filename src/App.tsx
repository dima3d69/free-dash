import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Download,
  Film,
  Gem,
  Home,
  Minus,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { AchievementsModal } from './components/AchievementsModal';
import { CreditsScreen } from './components/CreditsScreen';
import { GameCanvas } from './components/GameCanvas';
import { LevelEditor } from './components/LevelEditor';
import { SkinsModal } from './components/SkinsModal';
import { ACHIEVEMENTS, evaluateAchievements } from './game/achievements';
import { SoundEngine } from './game/audio';
import { createBeyondSkiesLevel, createFreeDashLevel } from './game/level';
import {
  createStarterCustomLevel,
  loadCustomLevel,
  loadStats,
  saveAchievements,
  saveCubeSkin,
  saveMuted,
  saveShipSkin,
} from './game/storage';
import {
  AchievementDef,
  AchievementId,
  CubeSkinId,
  GameHUDState,
  GameScreen,
  LevelId,
  LevelItem,
  ShipSkinId,
  VictoryStats,
} from './game/types';
import { usePWAInstall } from './hooks/usePWAInstall';

const CREATION_TIME_LABEL = '15 минут';

function formatTime(seconds: number): string {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  if (mins === 0) return `${rem.toFixed(1)} сек`;
  return `${mins}:${rem.toFixed(1).padStart(4, '0')}`;
}

export default function App() {
  const initialStats = useMemo(() => loadStats(), []);
  const level1 = useMemo(() => createFreeDashLevel(), []);
  const level2 = useMemo(() => createBeyondSkiesLevel(), []);

  const [customLevel, setCustomLevel] = useState<LevelItem[]>(() => {
    const saved = loadCustomLevel();
    return saved && saved.items.length > 0 ? saved.items : createStarterCustomLevel();
  });

  const [selectedLevelId, setSelectedLevelId] = useState<LevelId>('level1');
  const [practiceMode, setPracticeMode] = useState(false);
  const [bestByLevel, setBestByLevel] = useState<Record<LevelId, number>>(
    initialStats.bestByLevel
  );
  const [unlockedAchievements, setUnlockedAchievements] = useState<AchievementId[]>(
    initialStats.unlockedAchievements
  );
  const [practiceCleared, setPracticeCleared] = useState<Record<LevelId, boolean>>(
    initialStats.practiceCleared
  );
  const [newlyUnlocked, setNewlyUnlocked] = useState<AchievementDef[]>([]);
  const [cubeSkin, setCubeSkin] = useState<CubeSkinId>(initialStats.cubeSkin);
  const [shipSkin, setShipSkin] = useState<ShipSkinId>(initialStats.shipSkin);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showSkins, setShowSkins] = useState(false);

  const [screen, setScreen] = useState<GameScreen>('MENU');
  const [isCustomRun, setIsCustomRun] = useState(false);
  const [restartSignal, setRestartSignal] = useState(0);
  const [placeCheckpointSignal, setPlaceCheckpointSignal] = useState(0);
  const [removeCheckpointSignal, setRemoveCheckpointSignal] = useState(0);
  const [muted, setMuted] = useState(initialStats.muted);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const [hud, setHud] = useState<GameHUDState>({
    progress: 0,
    bestProgress: initialStats.bestByLevel.level1,
    attempts: 1,
    mode: 'CUBE',
    gravity: 1,
    sectionLabel: 'Начало · Шипы и блоки',
    elapsedSeconds: 0,
    muted: initialStats.muted,
    checkpointCount: 0,
    practiceMode: false,
  });

  const [victoryStats, setVictoryStats] = useState<VictoryStats>({
    attempts: 1,
    runTimeSeconds: 0,
    totalTimeSeconds: 0,
    isPractice: false,
    checkpointsUsed: 0,
  });

  const soundRef = useRef<SoundEngine | null>(null);
  if (!soundRef.current) {
    soundRef.current = new SoundEngine(initialStats.muted);
  }
  const sound = soundRef.current;

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    return () => {
      sound.destroy();
    };
  }, [sound]);

  const toggleMute = useCallback(() => {
    sound.unlock();
    const next = sound.toggleMute();
    setMuted(next);
    saveMuted(next);
  }, [sound]);

  const startSelectedLevel = useCallback(
    (forcePractice?: boolean) => {
      sound.unlock();
      if (typeof forcePractice === 'boolean') {
        setPracticeMode(forcePractice);
      }
      setIsCustomRun(false);
      setRestartSignal((n) => n + 1);
      setScreen('PLAYING');
    },
    [sound]
  );

  const startCustomPlaytest = useCallback(
    (items: LevelItem[]) => {
      sound.unlock();
      setCustomLevel(items);
      setIsCustomRun(true);
      setPracticeMode(false);
      setRestartSignal((n) => n + 1);
      setScreen('PLAYING');
    },
    [sound]
  );

  const restartCurrentRun = useCallback(() => {
    sound.unlock();
    setRestartSignal((n) => n + 1);
    setScreen('PLAYING');
  }, [sound]);

  const switchPracticeInPause = useCallback(() => {
    sound.unlock();
    setPracticeMode((prev) => !prev);
    setRestartSignal((n) => n + 1);
    setScreen('PLAYING');
  }, [sound]);

  const goToMenu = useCallback(() => {
    sound.stopMusic();
    setIsCustomRun(false);
    // Refresh best scores from storage
    setBestByLevel(loadStats().bestByLevel);
    setScreen('MENU');
  }, [sound]);

  const unlockedRef = useRef(unlockedAchievements);
  unlockedRef.current = unlockedAchievements;
  const practiceClearedRef = useRef(practiceCleared);
  practiceClearedRef.current = practiceCleared;

  const unlockMany = useCallback((ids: AchievementId[]) => {
    if (ids.length === 0) return;
    const current = new Set(unlockedRef.current);
    let changed = false;
    for (const id of ids) {
      if (!current.has(id)) {
        current.add(id);
        changed = true;
      }
    }
    if (changed) {
      const next = Array.from(current);
      unlockedRef.current = next;
      setUnlockedAchievements(next);
      saveAchievements(next, practiceClearedRef.current);
    }
  }, []);

  const handleHUDUpdate = useCallback(
    (nextHud: GameHUDState) => {
      setHud(nextHud);
      const toUnlock: AchievementId[] = [];
      if (!isCustomRun && !nextHud.practiceMode) {
        setBestByLevel((prev) => {
          if (nextHud.bestProgress <= prev[selectedLevelId]) return prev;
          return { ...prev, [selectedLevelId]: nextHud.bestProgress };
        });
        if (nextHud.progress >= 50) toUnlock.push('progress_50');
        if (nextHud.progress >= 90) toUnlock.push('progress_90');
        if (selectedLevelId === 'level2' && nextHud.progress >= 50) {
          toUnlock.push('sky_50');
        }
      }
      if (nextHud.practiceMode && nextHud.checkpointCount >= 5) {
        toUnlock.push('practice_checkpoint5');
      }
      if (nextHud.attempts >= 10) toUnlock.push('attempts_10');
      if (nextHud.attempts >= 50) toUnlock.push('attempts_50');
      if (toUnlock.length > 0) unlockMany(toUnlock);
    },
    [isCustomRun, selectedLevelId, unlockMany]
  );

  const handleVictory = useCallback(
    (stats: VictoryStats) => {
      setVictoryStats(stats);
      setHud((prev) => ({
        ...prev,
        progress: 100,
        bestProgress:
          isCustomRun || stats.isPractice ? prev.bestProgress : 100,
      }));
      if (!isCustomRun) {
        if (!stats.isPractice) {
          setBestByLevel((prev) => ({ ...prev, [selectedLevelId]: 100 }));
        }
        const evalRes = evaluateAchievements(
          selectedLevelId,
          stats,
          new Set(unlockedRef.current),
          practiceClearedRef.current
        );
        setNewlyUnlocked(evalRes.newlyUnlocked);
        if (evalRes.newlyUnlocked.length > 0 || stats.isPractice) {
          unlockedRef.current = evalRes.nextUnlocked;
          practiceClearedRef.current = evalRes.nextPracticeCleared;
          setUnlockedAchievements(evalRes.nextUnlocked);
          setPracticeCleared(evalRes.nextPracticeCleared);
          saveAchievements(evalRes.nextUnlocked, evalRes.nextPracticeCleared);
        }
      } else {
        setNewlyUnlocked([]);
      }
      setScreen('VICTORY');
    },
    [isCustomRun, selectedLevelId]
  );

  const handleSelectCube = useCallback(
    (id: CubeSkinId) => {
      setCubeSkin(id);
      saveCubeSkin(id);
      unlockMany(['stylist']);
    },
    [unlockMany]
  );

  const handleSelectShip = useCallback(
    (id: ShipSkinId) => {
      setShipSkin(id);
      saveShipSkin(id);
      unlockMany(['stylist']);
    },
    [unlockMany]
  );

  const handleSaveCustom = useCallback(
    (items: LevelItem[]) => {
      setCustomLevel(items);
      unlockMany(['builder']);
    },
    [unlockMany]
  );

  // Global keyboard shortcuts for Ubuntu & Windows
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') {
        toggleMute();
        return;
      }
      if (screen === 'PLAYING') {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          setScreen('PAUSED');
        } else if (e.code === 'KeyR') {
          e.preventDefault();
          restartCurrentRun();
        }
      } else if (screen === 'PAUSED') {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          setScreen('PLAYING');
        } else if (e.code === 'KeyR') {
          e.preventDefault();
          restartCurrentRun();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, toggleMute, restartCurrentRun]);

  const activeOfficialLevel = selectedLevelId === 'level2' ? level2 : level1;
  const activeLevel =
    (screen === 'PLAYING' || screen === 'PAUSED' || screen === 'VICTORY') && isCustomRun
      ? customLevel
      : activeOfficialLevel;
  const activeLevelName =
    selectedLevelId === 'level2' ? 'За небесами' : 'Free Dash';

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#071535] text-slate-50">
      {/* Live full-viewport game canvas */}
      <GameCanvas
        screen={screen}
        levelId={selectedLevelId}
        level={activeLevel}
        isCustomLevel={isCustomRun}
        practiceMode={practiceMode}
        cubeSkin={cubeSkin}
        shipSkin={shipSkin}
        sound={sound}
        initialBest={bestByLevel[selectedLevelId]}
        initialAttempts={initialStats.totalAttempts}
        restartSignal={restartSignal}
        placeCheckpointSignal={placeCheckpointSignal}
        removeCheckpointSignal={removeCheckpointSignal}
        onHUDUpdate={handleHUDUpdate}
        onVictory={handleVictory}
      />

      {/* MENU OVERLAY */}
      {screen === 'MENU' && (
        <div
          className={`fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 pointer-events-none ${
            selectedLevelId === 'level2'
              ? 'bg-gradient-to-b from-[#4C0519]/55 via-[#831843]/25 to-[#4C0519]/75'
              : 'bg-gradient-to-b from-[#071535]/65 via-[#071535]/35 to-[#071535]/80'
          }`}
        >
          {/* Top quiet bar */}
          <div className="flex items-center justify-between pointer-events-auto">
            <span className="text-xs sm:text-sm font-medium text-white/90">
              Android · Ubuntu · Windows
            </span>
            <div className="flex items-center gap-2">
              {!isInstalled && isInstallable && (
                <button
                  onClick={() => install()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  Установить
                </button>
              )}
              {!isInstalled && !isInstallable && isIOS && (
                <button
                  onClick={() => setShowIOSGuide(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  На экран
                </button>
              )}
              <button
                onClick={toggleMute}
                aria-label={muted ? 'Включить звук' : 'Выключить звук'}
                className="p-2.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-5 h-5 text-slate-200" />
                ) : (
                  <Volume2 className="w-5 h-5 text-amber-300" />
                )}
              </button>
            </div>
          </div>

          {/* Center focal title, level switcher, mode toggle and actions */}
          <div className="flex flex-col items-center text-center max-w-2xl mx-auto pointer-events-auto animate-fade-in-up">
            <h1
              className="font-[var(--font-display)] text-5xl sm:text-7xl tracking-wide text-white animate-subtle-float"
              style={{ textShadow: '0 6px 0 rgba(7,21,53,0.9), 0 12px 30px rgba(0,0,0,0.45)' }}
            >
              Free <span className="text-amber-400">Dash</span>
            </h1>

            {/* Clean Level Selector */}
            <div className="mt-5 flex items-center gap-2 p-1 rounded-xl bg-black/30 backdrop-blur-xs border border-white/15">
              <button
                onClick={() => setSelectedLevelId('level1')}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedLevelId === 'level1'
                    ? 'bg-sky-500 text-slate-950 shadow-sm'
                    : 'text-white/85 hover:text-white hover:bg-white/10'
                }`}
              >
                1. Free Dash · <span className="font-mono tabular-nums">{bestByLevel.level1}%</span>
              </button>
              <button
                onClick={() => setSelectedLevelId('level2')}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedLevelId === 'level2'
                    ? 'bg-pink-400 text-slate-950 shadow-sm'
                    : 'text-white/85 hover:text-white hover:bg-white/10'
                }`}
              >
                2. За небесами · <span className="font-mono tabular-nums">{bestByLevel.level2}%</span>
              </button>
            </div>

            <p className="mt-3 text-xs sm:text-sm text-white/90 max-w-md">
              {selectedLevelId === 'level2'
                ? 'Розовое небо и красный пол · Трамплины, 2 и 1 шипы и красивый кораблик'
                : 'Шипы и блоки · Кораблик и обратная гравитация · Финальные шипы'}
            </p>

            {/* Primary CTA + Mode Toggle */}
            <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
              <button
                onClick={() => startSelectedLevel(false)}
                className="inline-flex items-center justify-center gap-3 px-10 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-[var(--font-display)] text-2xl tracking-wide shadow-[0_6px_0_#B45309] transition-all cursor-pointer whitespace-nowrap"
              >
                <Play className="w-7 h-7 fill-current" />
                Играть
              </button>
              <button
                onClick={() => startSelectedLevel(true)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-bold text-base shadow-[0_6px_0_#15803D] transition-all cursor-pointer whitespace-nowrap"
              >
                <Gem className="w-5 h-5" />
                Тренировка
              </button>
            </div>

            {/* Secondary actions */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                onClick={() => setShowAchievements(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#1D3E85]/90 to-[#112659]/90 hover:from-[#264EA3] hover:to-[#163170] active:translate-y-[2px] border border-amber-300/35 shadow-[0_4px_0_#071535] active:shadow-[0_1px_0_#071535] font-semibold text-sm text-white transition-all cursor-pointer whitespace-nowrap"
              >
                <Award className="w-4 h-4 text-amber-300" />
                Достижения
                <span className="font-mono tabular-nums text-xs text-amber-200/95">
                  {unlockedAchievements.length}/{ACHIEVEMENTS.length}
                </span>
              </button>
              <button
                onClick={() => setShowSkins(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#1D3E85]/90 to-[#112659]/90 hover:from-[#264EA3] hover:to-[#163170] active:translate-y-[2px] border border-pink-300/35 shadow-[0_4px_0_#071535] active:shadow-[0_1px_0_#071535] font-semibold text-sm text-white transition-all cursor-pointer whitespace-nowrap"
              >
                <Palette className="w-4 h-4 text-pink-300" />
                Иконки
              </button>
              <button
                onClick={() => setScreen('EDITOR')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#1D3E85]/90 to-[#112659]/90 hover:from-[#264EA3] hover:to-[#163170] active:translate-y-[2px] border border-sky-300/35 shadow-[0_4px_0_#071535] active:shadow-[0_1px_0_#071535] font-semibold text-sm text-white transition-all cursor-pointer whitespace-nowrap"
              >
                <Wrench className="w-4 h-4 text-sky-300" />
                Редактор
              </button>
              <button
                onClick={() => setScreen('CREDITS')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#1D3E85]/90 to-[#112659]/90 hover:from-[#264EA3] hover:to-[#163170] active:translate-y-[2px] border border-white/25 shadow-[0_4px_0_#071535] active:shadow-[0_1px_0_#071535] font-semibold text-sm text-white transition-all cursor-pointer whitespace-nowrap"
              >
                <Film className="w-4 h-4 text-amber-300" />
                Титры
              </button>
            </div>
          </div>

          {/* Bottom compact metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/85 pointer-events-auto">
            <span className="font-mono tabular-nums">
              Рекорд ({activeLevelName}): {bestByLevel[selectedLevelId]}%
            </span>
            <span className="hidden sm:inline">
              Прыжок: Пробел / ↑ / Тап · Чекпоинт в тренировке: Z / X
            </span>
            <span>Создано Димой и Гемини</span>
          </div>
        </div>
      )}

      {/* ACTIVE GAME HUD */}
      {screen === 'PLAYING' && (
        <div className="fixed inset-x-0 top-0 z-20 flex items-center gap-3 px-4 py-3 pointer-events-none">
          {/* Left: Attempt & Practice indicator */}
          <div className="shrink-0 flex items-center gap-2 text-xs sm:text-sm font-mono tabular-nums font-bold text-white drop-shadow">
            <span>Попытка {hud.attempts}</span>
            {practiceMode && (
              <span className="inline-flex items-center gap-1 text-emerald-300">
                · <Gem className="w-3.5 h-3.5" /> {hud.checkpointCount}
              </span>
            )}
          </div>

          {/* Center: Progress Bar */}
          <div className="flex-1 max-w-md mx-auto flex items-center gap-2.5">
            <div className="relative flex-1 h-2.5 rounded-full bg-black/45 border border-white/25 overflow-hidden">
              <div
                className={`h-full transition-[width] duration-75 ${
                  practiceMode
                    ? 'bg-gradient-to-r from-emerald-400 to-lime-300'
                    : selectedLevelId === 'level2'
                    ? 'bg-gradient-to-r from-pink-400 via-rose-300 to-amber-300'
                    : 'bg-gradient-to-r from-sky-400 via-teal-300 to-amber-300'
                }`}
                style={{ width: `${hud.progress}%` }}
              />
            </div>
            <span className="w-10 text-right font-mono tabular-nums text-xs sm:text-sm font-bold text-white drop-shadow">
              {hud.progress}%
            </span>
          </div>

          {/* Right: Functional controls */}
          <div className="flex items-center gap-1.5 shrink-0 pointer-events-auto">
            <button
              onClick={toggleMute}
              aria-label={muted ? 'Включить звук' : 'Выключить звук'}
              className="p-2 rounded-lg bg-black/35 hover:bg-black/55 border border-white/15 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={restartCurrentRun}
              aria-label="Перезапустить уровень"
              className="p-2 rounded-lg bg-black/35 hover:bg-black/55 border border-white/15 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setScreen('PAUSED')}
              aria-label="Пауза"
              className="p-2 rounded-lg bg-black/35 hover:bg-black/55 border border-white/15 transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Quiet section label at bottom-left during play */}
      {screen === 'PLAYING' && (
        <div className="pointer-events-none fixed bottom-3 left-4 z-20 text-xs font-medium text-white/80 drop-shadow">
          {hud.sectionLabel}
          {practiceMode ? ' · Тренировка' : ''}
        </div>
      )}

      {/* PRACTICE MODE FLOATING CHECKPOINT BUTTONS (Android/Ubuntu/Windows) */}
      {screen === 'PLAYING' && practiceMode && (
        <div
          className="fixed bottom-4 right-4 z-20 flex items-center gap-2 pointer-events-auto"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              setRemoveCheckpointSignal((n) => n + 1);
            }}
            disabled={hud.checkpointCount === 0}
            aria-label="Удалить последний чекпоинт (X)"
            title="Удалить чекпоинт (X)"
            className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-black/55 hover:bg-black/75 disabled:opacity-35 border border-emerald-400/40 text-emerald-200 shadow-lg transition-colors cursor-pointer"
          >
            <Minus className="w-5 h-5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setPlaceCheckpointSignal((n) => n + 1);
            }}
            aria-label="Поставить зелёный кристалл-чекпоинт (Z)"
            title="Поставить чекпоинт (Z)"
            className="inline-flex items-center gap-1.5 px-4 h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-bold text-sm shadow-lg transition-all cursor-pointer whitespace-nowrap"
          >
            <Gem className="w-5 h-5" />
            <Plus className="w-4 h-4 -ml-0.5" />
            <span className="hidden sm:inline">Чекпоинт</span>
          </button>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {screen === 'PAUSED' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-5 bg-[#040D24]/80 backdrop-blur-md">
          <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#132E6E] via-[#0D214D] to-[#08163A] border border-sky-300/30 p-7 text-center shadow-[0_24px_64px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.22)] animate-fade-in-up">
            <h2
              className="font-[var(--font-display)] text-4xl tracking-wide text-white"
              style={{ textShadow: '0 4px 0 rgba(7,21,53,0.9), 0 8px 20px rgba(0,0,0,0.35)' }}
            >
              Пауза
            </h2>
            <p className="mt-2 text-sm text-sky-200/90 font-mono tabular-nums">
              {isCustomRun ? 'Свой уровень' : activeLevelName} · {hud.progress}% · Попытка {hud.attempts}
            </p>

            <div className="mt-6 flex flex-col gap-3">
              <button
                onClick={() => setScreen('PLAYING')}
                className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 active:translate-y-[2px] text-slate-950 font-bold text-base shadow-[0_5px_0_#B45309,0_8px_18px_rgba(245,158,11,0.3)] active:shadow-[0_2px_0_#B45309] transition-all cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                Продолжить
              </button>
              <button
                onClick={switchPracticeInPause}
                className={`w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl font-bold text-sm active:translate-y-[2px] transition-all cursor-pointer ${
                  practiceMode
                    ? 'bg-gradient-to-b from-sky-400 to-sky-600 hover:from-sky-300 hover:to-sky-500 text-slate-950 shadow-[0_5px_0_#0369A1] active:shadow-[0_2px_0_#0369A1]'
                    : 'bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-slate-950 shadow-[0_5px_0_#047857] active:shadow-[0_2px_0_#047857]'
                }`}
              >
                <Gem className="w-4 h-4" />
                {practiceMode ? 'Обычный режим (сначала)' : 'Режим тренировки (Z / X)'}
              </button>
              <button
                onClick={restartCurrentRun}
                className="w-full inline-flex items-center justify-center gap-2.5 py-3 px-5 rounded-2xl bg-gradient-to-b from-[#1F3F86] to-[#13295B] hover:from-[#284E9F] hover:to-[#193572] active:translate-y-[2px] border border-sky-300/30 text-white font-semibold text-sm shadow-[0_4px_0_#071535] active:shadow-[0_2px_0_#071535] transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-sky-300" />
                Начать сначала
              </button>
              {isCustomRun && (
                <button
                  onClick={() => setScreen('EDITOR')}
                  className="w-full inline-flex items-center justify-center gap-2.5 py-3 px-5 rounded-2xl bg-gradient-to-b from-indigo-500/80 to-indigo-700/80 hover:from-indigo-400 hover:to-indigo-600 active:translate-y-[2px] border border-indigo-300/30 text-white font-semibold text-sm shadow-[0_4px_0_#1E1B4B] active:shadow-[0_2px_0_#1E1B4B] transition-all cursor-pointer"
                >
                  <Wrench className="w-4 h-4 text-indigo-100" />
                  Вернуться в редактор
                </button>
              )}
              <button
                onClick={goToMenu}
                className="w-full inline-flex items-center justify-center gap-2.5 py-3 px-5 rounded-2xl bg-white/8 hover:bg-white/15 active:translate-y-[2px] border border-white/15 text-slate-100 font-semibold text-sm shadow-[0_4px_0_rgba(5,12,32,0.85)] active:shadow-[0_2px_0_rgba(5,12,32,0.85)] transition-all cursor-pointer"
              >
                <Home className="w-4 h-4 text-slate-300" />
                В главное меню
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY SCREEN */}
      {screen === 'VICTORY' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-5 bg-[#071535]/78 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-[#0D214D] border border-amber-300/35 p-7 text-center shadow-2xl animate-fade-in-up">
            <div
              className={`mx-auto w-16 h-16 rounded-2xl border flex items-center justify-center ${
                victoryStats.isPractice
                  ? 'bg-emerald-400/20 border-emerald-300/40'
                  : 'bg-amber-400/20 border-amber-300/40'
              }`}
            >
              {victoryStats.isPractice ? (
                <Gem className="w-9 h-9 text-emerald-300" />
              ) : (
                <Trophy className="w-9 h-9 text-amber-300" />
              )}
            </div>

            <h2 className="mt-4 font-[var(--font-display)] text-4xl text-white">
              {victoryStats.isPractice ? 'Тренировка пройдена!' : 'Победа!'}
            </h2>
            <p className="mt-1.5 text-sm text-sky-200">
              {isCustomRun
                ? 'Пользовательский уровень пройден'
                : victoryStats.isPractice
                ? `«${activeLevelName}» · чекпоинтов использовано: ${victoryStats.checkpointsUsed}`
                : `Уровень «${activeLevelName}» пройден на 100%`}
            </p>

            {/* Unboxed tabular stats */}
            <div className="mt-6 py-4 border-y border-white/10 grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-xs text-slate-300/80">Попытки</p>
                <p className="mt-1 font-mono tabular-nums text-xl font-bold text-white">
                  {victoryStats.attempts}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-300/80">Забег</p>
                <p className="mt-1 font-mono tabular-nums text-xl font-bold text-amber-300">
                  {formatTime(victoryStats.runTimeSeconds)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-300/80">Всего</p>
                <p className="mt-1 font-mono tabular-nums text-xl font-bold text-sky-300">
                  {formatTime(victoryStats.totalTimeSeconds)}
                </p>
              </div>
            </div>

            {newlyUnlocked.length > 0 && (
              <div className="mt-4 py-3 px-4 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-left space-y-1.5">
                <p className="text-xs font-bold text-emerald-300">
                  Новые достижения ({newlyUnlocked.length})
                </p>
                {newlyUnlocked.map((ach) => (
                  <p key={ach.id} className="text-xs text-white flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="font-semibold">{ach.title}</span>
                  </p>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5">
              {victoryStats.isPractice ? (
                <button
                  onClick={() => startSelectedLevel(false)}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-base transition-colors cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Попробовать обычный режим
                </button>
              ) : (
                <button
                  onClick={() => setScreen('CREDITS')}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-base transition-colors cursor-pointer"
                >
                  <Film className="w-5 h-5" />
                  Смотреть титры
                </button>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={restartCurrentRun}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  Ещё раз
                </button>
                {isCustomRun ? (
                  <button
                    onClick={() => setScreen('EDITOR')}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Wrench className="w-4 h-4" />
                    В редактор
                  </button>
                ) : (
                  <button
                    onClick={goToMenu}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Home className="w-4 h-4" />
                    В меню
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREDITS SCREEN */}
      {screen === 'CREDITS' && (
        <CreditsScreen
          onBackToMenu={goToMenu}
          creationTimeLabel={CREATION_TIME_LABEL}
        />
      )}

      {/* LEVEL EDITOR SCREEN */}
      {screen === 'EDITOR' && (
        <LevelEditor
          initialItems={customLevel}
          onSave={handleSaveCustom}
          onPlaytest={startCustomPlaytest}
          onBack={goToMenu}
        />
      )}

      {/* ACHIEVEMENTS MODAL */}
      {showAchievements && (
        <AchievementsModal
          unlockedIds={unlockedAchievements}
          onClose={() => setShowAchievements(false)}
        />
      )}

      {/* SKINS MODAL */}
      {showSkins && (
        <SkinsModal
          cubeSkin={cubeSkin}
          shipSkin={shipSkin}
          onSelectCube={handleSelectCube}
          onSelectShip={handleSelectShip}
          onClose={() => setShowSkins(false)}
        />
      )}

      {/* iOS Safari Install Guide Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0D214D] border border-white/15 p-6 text-white shadow-2xl">
            <h3 className="text-lg font-bold">Установить Free Dash</h3>
            <p className="mt-2 text-sm text-sky-100/90 leading-relaxed">
              1. Нажмите кнопку <strong>Поделиться</strong> в панели браузера.
              <br />
              2. Выберите <strong>На экран «Домой»</strong>.
            </p>
            <button
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm hover:bg-amber-300 transition-colors cursor-pointer"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
