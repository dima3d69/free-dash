import React from 'react';
import { Check, X } from 'lucide-react';
import { CubeSkinId, ShipSkinId } from '../game/types';

interface SkinsModalProps {
  cubeSkin: CubeSkinId;
  shipSkin: ShipSkinId;
  onSelectCube: (id: CubeSkinId) => void;
  onSelectShip: (id: ShipSkinId) => void;
  onClose: () => void;
}

const CUBE_OPTIONS: { id: CubeSkinId; label: string }[] = [
  { id: 'classic', label: 'Классика' },
  { id: 'cyber', label: 'Неон' },
  { id: 'crimson', label: 'Корона' },
  { id: 'emerald', label: 'Кристалл' },
];

const SHIP_OPTIONS: { id: ShipSkinId; label: string }[] = [
  { id: 'classic', label: 'Классика' },
  { id: 'rocket', label: 'Ракета' },
  { id: 'comet', label: 'Комета' },
  { id: 'shark', label: 'Акула' },
];

function CubePreview({ id }: { id: CubeSkinId }) {
  if (id === 'cyber') {
    return (
      <svg viewBox="0 0 64 64" className="w-12 h-12">
        <rect x="6" y="6" width="52" height="52" rx="8" fill="#0B1638" stroke="#22D3EE" strokeWidth="5" />
        <rect x="14" y="14" width="36" height="36" rx="4" fill="none" stroke="#22D3EE" strokeOpacity="0.35" strokeWidth="2" />
        <path d="M18 22 L28 32 M28 22 L18 32 M36 22 L46 32 M46 22 L36 32" stroke="#67E8F9" strokeWidth="4" strokeLinecap="round" />
        <rect x="18" y="40" width="28" height="6" rx="2" fill="#F472B6" />
      </svg>
    );
  }
  if (id === 'crimson') {
    return (
      <svg viewBox="0 0 64 64" className="w-12 h-12">
        <rect x="6" y="6" width="52" height="52" rx="8" fill="#E11D48" stroke="#450A0A" strokeWidth="5" />
        <path d="M16 24 L16 14 L26 20 L32 12 L38 20 L48 14 L48 24 Z" fill="#FDE047" />
        <polygon points="16,32 29,37 16,42" fill="#FEF08A" stroke="#450A0A" strokeWidth="2" />
        <polygon points="48,32 35,37 48,42" fill="#FEF08A" stroke="#450A0A" strokeWidth="2" />
      </svg>
    );
  }
  if (id === 'emerald') {
    return (
      <svg viewBox="0 0 64 64" className="w-12 h-12">
        <rect x="6" y="6" width="52" height="52" rx="8" fill="#10B981" stroke="#052E16" strokeWidth="5" />
        <polygon points="32,12 52,32 32,52 12,32" fill="#064E3B" />
        <polygon points="32,20 44,32 32,44 20,32" fill="#DCFCE7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12">
      <rect x="6" y="6" width="52" height="52" rx="8" fill="#FBBF24" stroke="#071535" strokeWidth="5" />
      <rect x="16" y="20" width="12" height="12" fill="#071535" />
      <rect x="36" y="20" width="12" height="12" fill="#071535" />
      <rect x="19" y="23" width="6" height="6" fill="#38BDF8" />
      <rect x="39" y="23" width="6" height="6" fill="#38BDF8" />
      <rect x="16" y="39" width="32" height="9" fill="#071535" />
      <rect x="19" y="42" width="26" height="4" fill="#38BDF8" />
    </svg>
  );
}

function ShipPreview({ id }: { id: ShipSkinId }) {
  if (id === 'rocket') {
    return (
      <svg viewBox="0 0 76 52" className="w-14 h-10">
        <polygon points="10,8 28,20 14,24" fill="#DC2626" stroke="#071535" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="10,44 28,32 14,28" fill="#DC2626" stroke="#071535" strokeWidth="3" strokeLinejoin="round" />
        <path d="M66 26 Q42 10 14 18 L14 34 Q42 42 66 26 Z" fill="#F8FAFC" stroke="#071535" strokeWidth="3" />
        <polygon points="66,26 48,18 48,34" fill="#EF4444" stroke="#071535" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="36" cy="26" r="6" fill="#38BDF8" stroke="#071535" strokeWidth="2.5" />
      </svg>
    );
  }
  if (id === 'comet') {
    return (
      <svg viewBox="0 0 76 52" className="w-14 h-10">
        <polygon points="68,26 30,18 8,8 20,26 8,44 42,36" fill="#C026D3" stroke="#071535" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="52,26 30,20 24,26 30,32" fill="#FDE047" />
      </svg>
    );
  }
  if (id === 'shark') {
    return (
      <svg viewBox="0 0 76 52" className="w-14 h-10">
        <polygon points="28,18 18,4 38,18" fill="#0D9488" stroke="#071535" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="68,26 42,14 10,12 18,28 10,42 54,40" fill="#14B8A6" stroke="#071535" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="48" cy="22" r="3.5" fill="#FEF08A" />
        <polygon points="40,34 44,28 48,34 52,28 56,34" fill="#FFFFFF" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 76 52" className="w-14 h-10">
      <path d="M24 22 A10 10 0 0 1 44 22 Z" fill="#38BDF8" stroke="#071535" strokeWidth="3" />
      <polygon points="66,30 44,18 10,14 16,28 8,42 52,42" fill="#FBBF24" stroke="#071535" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

export function SkinsModal({
  cubeSkin,
  shipSkin,
  onSelectCube,
  onSelectShip,
  onClose,
}: SkinsModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#06122E]/80 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-[#0D214D] border border-white/15 p-6 shadow-2xl animate-fade-in-up">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-[var(--font-display)] text-2xl sm:text-3xl text-white">
            Иконки
          </h2>
          <button
            onClick={onClose}
            aria-label="Закрыть"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cube picker */}
        <div className="mt-5">
          <p className="text-xs font-semibold text-sky-200/90 mb-2.5">Кубик</p>
          <div className="grid grid-cols-4 gap-2.5">
            {CUBE_OPTIONS.map((opt) => {
              const active = cubeSkin === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => onSelectCube(opt.id)}
                  className={`relative flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-white/15 border-amber-300 shadow-sm'
                      : 'bg-black/20 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {active && (
                    <span className="absolute top-1.5 right-1.5 text-amber-300">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <CubePreview id={opt.id} />
                  <span className="text-xs font-semibold text-white">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Ship picker */}
        <div className="mt-5">
          <p className="text-xs font-semibold text-pink-200/90 mb-2.5">Кораблик</p>
          <div className="grid grid-cols-4 gap-2.5">
            {SHIP_OPTIONS.map((opt) => {
              const active = shipSkin === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => onSelectShip(opt.id)}
                  className={`relative flex flex-col items-center gap-2 p-3 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-white/15 border-amber-300 shadow-sm'
                      : 'bg-black/20 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {active && (
                    <span className="absolute top-1.5 right-1.5 text-amber-300">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <ShipPreview id={opt.id} />
                  <span className="text-xs font-semibold text-white">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
        >
          Выбрать
        </button>
      </div>
    </div>
  );
}
