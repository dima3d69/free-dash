import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eraser,
  Flag,
  Play,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { createStarterCustomLevel, saveCustomLevel } from '../game/storage';
import { EditorTool, LevelItem, SHIP_CEILING_TILES } from '../game/types';

interface LevelEditorProps {
  initialItems: LevelItem[];
  onSave: (items: LevelItem[]) => void;
  onPlaytest: (items: LevelItem[]) => void;
  onBack: () => void;
}

const GRID_COLS = 140;
const GRID_ROWS = SHIP_CEILING_TILES; // 0..8 from floor
const CELL = 46;

interface ToolMeta {
  id: EditorTool;
  label: string;
  color: string;
}

const TOOLS: ToolMeta[] = [
  { id: 'block', label: 'Блок', color: '#334155' },
  { id: 'spike', label: 'Шип ▲', color: '#94A3B8' },
  { id: 'spikeDown', label: 'Шип ▼', color: '#64748B' },
  { id: 'pad', label: 'Батут', color: '#FACC15' },
  { id: 'portalShip', label: 'Корабль', color: '#2DD4BF' },
  { id: 'portalCube', label: 'Куб', color: '#4ADE80' },
  { id: 'portalGravityInvert', label: 'Грав. ▲', color: '#F59E0B' },
  { id: 'portalGravityNormal', label: 'Грав. ▼', color: '#38BDF8' },
  { id: 'finish', label: 'Финиш', color: '#FDE047' },
  { id: 'erase', label: 'Ластик', color: '#FB7185' },
];

export function LevelEditor({
  initialItems,
  onSave,
  onPlaytest,
  onBack,
}: LevelEditorProps) {
  const [items, setItems] = useState<LevelItem[]>(initialItems);
  const [tool, setTool] = useState<EditorTool>('block');
  const [notice, setNotice] = useState<string>('');
  const [painting, setPainting] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((cur) => (cur === msg ? '' : cur));
    }, 2200);
  };

  // Expand multi-tile blocks into lookup map for fast rendering
  const cellMap = useMemo(() => {
    const map = new Map<string, LevelItem>();
    for (const it of items) {
      const w = Math.max(1, Math.round(it.w ?? 1));
      const h = Math.max(1, Math.round(it.h ?? 1));
      if (
        it.kind === 'portalShip' ||
        it.kind === 'portalCube' ||
        it.kind === 'portalGravityInvert' ||
        it.kind === 'portalGravityNormal' ||
        it.kind === 'finish'
      ) {
        for (let r = 0; r < GRID_ROWS; r++) {
          map.set(`${Math.round(it.x)},${r}`, it);
        }
      } else {
        for (let dx = 0; dx < w; dx++) {
          for (let dy = 0; dy < h; dy++) {
            map.set(`${Math.round(it.x) + dx},${Math.round(it.y) + dy}`, it);
          }
        }
      }
    }
    return map;
  }, [items]);

  const removeAt = (list: LevelItem[], gx: number, gy: number, fullColumn = false) => {
    return list.filter((it) => {
      const x0 = Math.round(it.x);
      const y0 = Math.round(it.y);
      const w = Math.max(1, Math.round(it.w ?? 1));
      const h = Math.max(1, Math.round(it.h ?? 1));
      const isPortal =
        it.kind === 'portalShip' ||
        it.kind === 'portalCube' ||
        it.kind === 'portalGravityInvert' ||
        it.kind === 'portalGravityNormal' ||
        it.kind === 'finish';
      if (isPortal) {
        return x0 !== gx;
      }
      if (fullColumn && x0 === gx) return false;
      const hit = gx >= x0 && gx < x0 + w && gy >= y0 && gy < y0 + h;
      return !hit;
    });
  };

  const applyTool = (gx: number, gy: number) => {
    if (gx < 4) {
      flashNotice('Первые 4 клетки свободны для старта');
      return;
    }

    setItems((prev) => {
      if (tool === 'erase') {
        return removeAt(prev, gx, gy);
      }

      // Split any existing multi-tile block if overwriting one cell inside it
      const next: LevelItem[] = [];
      for (const it of prev) {
        if (tool === 'finish' && it.kind === 'finish') continue;
        const x0 = Math.round(it.x);
        const y0 = Math.round(it.y);
        const w = Math.max(1, Math.round(it.w ?? 1));
        const h = Math.max(1, Math.round(it.h ?? 1));

        const isPortal =
          it.kind === 'portalShip' ||
          it.kind === 'portalCube' ||
          it.kind === 'portalGravityInvert' ||
          it.kind === 'portalGravityNormal' ||
          it.kind === 'finish';

        const incomingIsPortal =
          tool === 'portalShip' ||
          tool === 'portalCube' ||
          tool === 'portalGravityInvert' ||
          tool === 'portalGravityNormal' ||
          tool === 'finish';

        if (isPortal && x0 === gx) continue;
        if (incomingIsPortal && x0 === gx) continue;

        if (it.kind === 'block' && (w > 1 || h > 1)) {
          if (gx >= x0 && gx < x0 + w && gy >= y0 && gy < y0 + h) {
            for (let dx = 0; dx < w; dx++) {
              for (let dy = 0; dy < h; dy++) {
                if (x0 + dx === gx && y0 + dy === gy) continue;
                next.push({ kind: 'block', x: x0 + dx, y: y0 + dy, w: 1, h: 1 });
              }
            }
            continue;
          }
        } else if (!isPortal && x0 === gx && y0 === gy) {
          continue;
        }
        next.push(it);
      }

      const incomingPortal =
        tool === 'portalShip' ||
        tool === 'portalCube' ||
        tool === 'portalGravityInvert' ||
        tool === 'portalGravityNormal' ||
        tool === 'finish';

      next.push({
        kind: tool,
        x: gx,
        y: incomingPortal ? 0 : gy,
        w: tool === 'finish' ? 1.5 : 1,
        h: incomingPortal ? GRID_ROWS : 1,
      });

      return next;
    });
  };

  const handleSave = () => {
    const ok = saveCustomLevel(items);
    onSave(items);
    flashNotice(ok ? 'Уровень сохранён в браузере' : 'Не удалось сохранить');
  };

  const handlePlaytest = () => {
    saveCustomLevel(items);
    onSave(items);
    onPlaytest(items);
  };

  const handleResetStarter = () => {
    const starter = createStarterCustomLevel();
    setItems(starter);
    flashNotice('Загружен шаблон');
  };

  const handleClear = () => {
    setItems([{ kind: 'finish', x: 60, y: 0, w: 1.5, h: GRID_ROWS }]);
    flashNotice('Поле очищено');
  };

  const panGrid = (dir: number) => {
    scrollRef.current?.scrollBy({ left: dir * CELL * 8, behavior: 'smooth' });
  };

  const renderCellGlyph = (item: LevelItem, rowFromFloor: number) => {
    if (item.kind === 'block') {
      return (
        <div className="w-full h-full bg-[#0F182D] border border-white/80 flex items-center justify-center">
          <div className="w-[62%] h-[62%] border border-white/20" />
        </div>
      );
    }
    if (item.kind === 'spike' || item.kind === 'spikeDown') {
      const down = item.kind === 'spikeDown';
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full p-0.5">
          <polygon
            points={down ? '2,2 38,2 20,38' : '2,38 38,38 20,2'}
            fill="#111B33"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    }
    if (item.kind === 'pad') {
      return (
        <svg viewBox="0 0 40 40" className="w-full h-full">
          <path d="M4,40 A16,16 0 0 1 36,40 Z" fill="#FACC15" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      );
    }
    if (item.kind === 'finish') {
      return (
        <div
          className="w-full h-full opacity-90"
          style={{
            backgroundImage:
              'linear-gradient(45deg, #FACC15 25%, #FFFFFF 25%, #FFFFFF 50%, #FACC15 50%, #FACC15 75%, #FFFFFF 75%)',
            backgroundSize: '14px 14px',
          }}
        />
      );
    }
    const portalColor =
      item.kind === 'portalShip'
        ? 'bg-teal-400/35 border-teal-300'
        : item.kind === 'portalCube'
        ? 'bg-emerald-400/35 border-emerald-300'
        : item.kind === 'portalGravityInvert'
        ? 'bg-amber-400/35 border-amber-300'
        : 'bg-sky-400/35 border-sky-300';
    const label =
      item.kind === 'portalShip'
        ? 'К'
        : item.kind === 'portalCube'
        ? '□'
        : item.kind === 'portalGravityInvert'
        ? '▲'
        : '▼';
    return (
      <div className={`w-full h-full border-x-2 ${portalColor} flex items-center justify-center`}>
        {rowFromFloor === Math.floor(GRID_ROWS / 2) && (
          <span className="text-xs font-bold text-white drop-shadow">{label}</span>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col bg-[#081736] text-slate-50"
      onPointerUp={() => setPainting(false)}
      onPointerCancel={() => setPainting(false)}
    >
      {/* Top toolbar */}
      <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-[#0A1E46] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold rounded-lg bg-white/10 hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Меню
          </button>
          <h1 className="font-[var(--font-display)] text-base sm:text-lg tracking-wide truncate">
            Редактор уровня
          </h1>
          <span className="hidden md:inline text-xs text-slate-300/80 whitespace-nowrap shrink-0 font-mono tabular-nums">
            {items.length} объектов
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {notice && (
            <span className="hidden sm:inline text-xs font-semibold text-amber-300 whitespace-nowrap mr-1">
              {notice}
            </span>
          )}
          <button
            onClick={handleResetStarter}
            title="Загрузить шаблон"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-white/10 hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden md:inline">Шаблон</span>
          </button>
          <button
            onClick={handleClear}
            title="Очистить"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-white/10 hover:bg-rose-500/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Сохранить
          </button>
          <button
            onClick={handlePlaytest}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Тест
          </button>
        </div>
      </header>

      {/* Main grid viewport */}
      <div className="relative flex-1 min-h-0 flex items-center bg-[#0B1E49]">
        {/* Pan buttons */}
        <button
          onClick={() => panGrid(-1)}
          aria-label="Прокрутить влево"
          className="absolute left-2 z-10 p-2 rounded-lg bg-[#071535]/85 border border-white/15 hover:bg-[#112B63] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          onClick={() => panGrid(1)}
          aria-label="Прокрутить вправо"
          className="absolute right-2 z-10 p-2 rounded-lg bg-[#071535]/85 border border-white/15 hover:bg-[#112B63] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <div
          ref={scrollRef}
          className="w-full h-full overflow-x-auto overflow-y-auto px-12 py-4 flex items-center"
        >
          <div className="inline-block shrink-0 border border-white/20 bg-[#0A2256] shadow-2xl">
            {Array.from({ length: GRID_ROWS }).map((_, rIdx) => {
              const rowFromFloor = GRID_ROWS - 1 - rIdx;
              return (
                <div key={rowFromFloor} className="flex">
                  {Array.from({ length: GRID_COLS }).map((__, col) => {
                    const existing = cellMap.get(`${col},${rowFromFloor}`);
                    const isStartZone = col < 4;
                    return (
                      <button
                        key={col}
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          setPainting(true);
                          applyTool(col, rowFromFloor);
                        }}
                        onPointerEnter={() => {
                          if (painting && (tool === 'block' || tool === 'erase' || tool === 'spike')) {
                            applyTool(col, rowFromFloor);
                          }
                        }}
                        style={{ width: CELL, height: CELL }}
                        className={`relative border-r border-b border-white/10 shrink-0 transition-colors cursor-crosshair ${
                          isStartZone
                            ? 'bg-emerald-500/10'
                            : 'hover:bg-white/10'
                        }`}
                      >
                        {existing ? renderCellGlyph(existing, rowFromFloor) : null}
                        {rowFromFloor === 0 && col % 10 === 0 && (
                          <span className="pointer-events-none absolute -bottom-5 left-0 text-[10px] font-mono tabular-nums text-sky-300/70">
                            {col}
                          </span>
                        )}
                        {rowFromFloor === 0 && col === 1 && (
                          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[9px] font-bold text-emerald-300">
                            СТАРТ
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
            {/* Ground line indicator */}
            <div className="h-3 bg-[#061333] border-t-2 border-white flex items-center px-3 text-[10px] text-slate-300/80">
              Кликайте или ведите по сетке, чтобы расставлять блоки, шипы и порталы
            </div>
          </div>
        </div>
      </div>

      {/* Bottom tool palette */}
      <footer className="px-4 py-3 border-t border-white/10 bg-[#0A1E46] shrink-0 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max mx-auto justify-start sm:justify-center">
          {TOOLS.map((t) => {
            const active = tool === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTool(t.id)}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-white text-slate-950 border-white shadow-sm'
                    : 'bg-white/5 text-slate-100 border-white/10 hover:bg-white/15'
                }`}
              >
                {t.id === 'erase' ? (
                  <Eraser className="w-4 h-4 text-rose-400" />
                ) : t.id === 'finish' ? (
                  <Flag className="w-4 h-4 text-amber-400" />
                ) : (
                  <span
                    className="inline-block w-3.5 h-3.5 rounded-sm border border-black/30 shrink-0"
                    style={{ backgroundColor: t.color }}
                  />
                )}
                {t.label}
              </button>
            );
          })}
        </div>
        {notice && (
          <p className="sm:hidden text-center text-xs font-semibold text-amber-300 mt-2">
            {notice}
          </p>
        )}
      </footer>
    </div>
  );
}
