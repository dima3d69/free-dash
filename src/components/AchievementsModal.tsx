import React from 'react';
import {
  Check,
  Flame,
  Gem,
  Lock,
  Palette,
  ShieldCheck,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../game/achievements';
import { AchievementId } from '../game/types';

interface AchievementsModalProps {
  unlockedIds: AchievementId[];
  onClose: () => void;
}

export function AchievementsModal({ unlockedIds, onClose }: AchievementsModalProps) {
  const unlockedSet = new Set(unlockedIds);
  const pct = Math.round((unlockedIds.length / ACHIEVEMENTS.length) * 100);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#06122E]/82 backdrop-blur-md">
      <div className="w-full max-w-lg rounded-3xl bg-gradient-to-b from-[#132C66] to-[#0A1A42] border border-white/20 p-6 shadow-[0_24px_60px_rgba(0,0,0,0.55)] animate-fade-in-up max-h-[90dvh] flex flex-col">
        <div className="flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-[var(--font-display)] text-2xl sm:text-3xl text-white tracking-wide drop-shadow">
              Достижения
            </h2>
            <p className="mt-1 text-xs text-sky-200/90 font-mono tabular-nums">
              Открыто {unlockedIds.length} из {ACHIEVEMENTS.length} · {pct}%
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Закрыть"
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 active:translate-y-[1px] border border-white/15 shadow-[0_3px_0_rgba(5,12,32,0.7)] transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean overall progress bar */}
        <div className="mt-4 h-2.5 rounded-full bg-black/45 border border-white/10 overflow-hidden shrink-0">
          <div
            className="h-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-300 transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Achievements list */}
        <div className="mt-5 space-y-2.5 overflow-y-auto pr-1">
          {ACHIEVEMENTS.map((ach) => {
            const done = unlockedSet.has(ach.id);
            const Icon =
              ach.category === 'practice'
                ? Gem
                : ach.category === 'flawless'
                ? ShieldCheck
                : ach.category === 'progress'
                ? Target
                : ach.category === 'persistence'
                ? Flame
                : ach.category === 'creative'
                ? Palette
                : Trophy;
            const accentClass =
              ach.category === 'practice'
                ? 'text-emerald-300 bg-emerald-400/20 border border-emerald-300/30'
                : ach.category === 'flawless'
                ? 'text-amber-300 bg-amber-400/20 border border-amber-300/30'
                : ach.category === 'progress'
                ? 'text-cyan-300 bg-cyan-400/20 border border-cyan-300/30'
                : ach.category === 'persistence'
                ? 'text-orange-300 bg-orange-400/20 border border-orange-300/30'
                : ach.category === 'creative'
                ? 'text-pink-300 bg-pink-400/20 border border-pink-300/30'
                : 'text-sky-300 bg-sky-400/20 border border-sky-300/30';

            return (
              <div
                key={ach.id}
                className={`flex items-center gap-3.5 p-3.5 rounded-2xl border transition-colors ${
                  done
                    ? 'bg-white/10 border-white/25'
                    : 'bg-black/25 border-white/10 opacity-75'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    done ? accentClass : 'bg-white/5 text-slate-400 border border-white/10'
                  }`}
                >
                  {done ? <Icon className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-white truncate">{ach.title}</p>
                  <p className="text-xs text-slate-300/90 mt-0.5 leading-snug">
                    {ach.description}
                  </p>
                </div>
                <div className="shrink-0 text-xs font-semibold">
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <Check className="w-4 h-4" />
                      Открыто
                    </span>
                  ) : (
                    <span className="text-slate-400">Закрыто</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={onClose}
          className="mt-5 w-full py-3 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 active:translate-y-[2px] text-slate-950 font-bold text-sm shadow-[0_4px_0_#B45309] active:shadow-[0_2px_0_#B45309] transition-all cursor-pointer shrink-0"
        >
          Готово
        </button>
      </div>
    </div>
  );
}
