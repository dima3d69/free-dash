import React, { useState } from 'react';
import { ArrowLeft, Pause, Play } from 'lucide-react';

interface CreditsScreenProps {
  onBackToMenu: () => void;
  creationTimeLabel: string;
}

export function CreditsScreen({ onBackToMenu, creationTimeLabel }: CreditsScreenProps) {
  const [paused, setPaused] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#06122E]/90 backdrop-blur-sm text-slate-50">
      {/* Subtle top controls */}
      <div className="flex items-center justify-between px-6 py-4 shrink-0">
        <span className="font-[var(--font-display)] text-lg tracking-wide text-amber-300">
          Free Dash
        </span>
        <button
          onClick={() => setPaused((p) => !p)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer whitespace-nowrap"
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          {paused ? 'Продолжить титры' : 'Пауза'}
        </button>
      </div>

      {/* Rolling credits viewport */}
      <div className="relative flex-1 overflow-hidden px-6">
        {/* Top and bottom fade masks */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#06122E] to-transparent z-10" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#06122E] to-transparent z-10" />

        <div
          className={`max-w-lg mx-auto text-center py-8 space-y-10 animate-credits-roll ${
            paused ? 'paused' : ''
          }`}
        >
          <div>
            <h2 className="font-[var(--font-display)] text-4xl sm:text-5xl text-white tracking-wide">
              Free Dash
            </h2>
            <p className="mt-3 text-sm text-sky-200/90">
              Спасибо за прохождение уровня
            </p>
          </div>

          <div className="space-y-6">
            <div>
              <p className="text-xs text-amber-300 font-semibold tracking-wider">
                Идея и заказ игры
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl text-white">
                Дима
              </p>
            </div>

            <div>
              <p className="text-xs text-sky-300 font-semibold tracking-wider">
                Код, физика, уровень, музыка и редактор
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl text-white">
                Гемини
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-white/15 space-y-2">
            <p className="text-xs text-slate-300/80">
              Сколько времени понадобилось на создание
            </p>
            <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-amber-300">
              {creationTimeLabel}
            </p>
          </div>

          <div className="space-y-3 text-sm text-slate-200/90">
            <p className="font-semibold text-white">Уровни и режимы</p>
            <p className="text-sky-200">
              1. Free Dash — шипы, блоки, кораблик, гравитация и финальные шипы
            </p>
            <p className="text-pink-200">
              2. За небесами — розовое небо, красный пол, трамплины, 2 и 1 шипы и красивый кораблик
            </p>
            <p className="text-emerald-300">
              Режим тренировки с зелёными кристаллами-чекпоинтами и редактор уровней
            </p>
          </div>

          <div className="space-y-2 text-sm text-slate-200/90">
            <p>Звук и саундтрек</p>
            <p className="text-slate-300/80">
              8-битная чиптюн-музыка и эффекты на Web Audio API
            </p>
          </div>

          <div className="space-y-2 text-sm text-slate-200/90">
            <p>Поддерживаемые платформы</p>
            <p className="text-slate-300/80">
              Android · Ubuntu · Windows
            </p>
          </div>

          <div className="pt-6">
            <p className="font-[var(--font-display)] text-xl text-amber-300">
              Создано Димой и Гемини
            </p>
            <p className="mt-1 text-xs text-slate-400">2026</p>
          </div>
        </div>
      </div>

      {/* Bottom fixed return button */}
      <div className="px-6 py-5 flex items-center justify-center shrink-0">
        <button
          onClick={onBackToMenu}
          className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-base transition-colors shadow-lg cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-5 h-5" />
          В главное меню
        </button>
      </div>
    </div>
  );
}
