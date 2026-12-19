import { LevelId, LevelItem } from './types';

export const LEVEL_LENGTH_TILES = 250;
export const LEVEL2_LENGTH_TILES = 256;

function addBlock(items: LevelItem[], x: number, y: number, w = 1, h = 1) {
  items.push({ kind: 'block', x, y, w, h });
}

function addSpike(items: LevelItem[], x: number, y: number, finale = false) {
  items.push({ kind: 'spike', x, y, w: 1, h: 1, finale });
}

function addSpikeDown(items: LevelItem[], x: number, y: number) {
  items.push({ kind: 'spikeDown', x, y, w: 1, h: 1 });
}

// =========================================================================
// LEVEL 1: FREE DASH (Classic Sapphire -> Ship + Gravity -> Final Spikes)
// =========================================================================
export function createFreeDashLevel(): LevelItem[] {
  const items: LevelItem[] = [];

  // Gentle intro warm-up
  addSpike(items, 14, 0);

  // Double spike
  addSpike(items, 21, 0);
  addSpike(items, 22, 0);

  // Low platform + spike jump
  addBlock(items, 28, 0, 3, 1);
  addSpike(items, 33, 0);

  // Step-up over spike onto raised platform (comfortable spacing)
  addBlock(items, 37, 0, 2, 1);
  addSpike(items, 40, 0);
  addBlock(items, 41, 0, 4, 2);

  // Yellow Jump Pad launch over spikes onto elevated bridge
  items.push({ kind: 'pad', x: 49, y: 0, w: 1, h: 1 });
  addSpike(items, 50, 0);
  addSpike(items, 51, 0);
  addBlock(items, 52, 0, 4, 2);

  // Double spike after landing (comfortable runway before staircase)
  addSpike(items, 60, 0);
  addSpike(items, 61, 0);

  // Spaced ascending blocks (1-tile gaps, full safe landing windows at ~26%)
  addBlock(items, 67, 0, 2, 1);
  addBlock(items, 70, 0, 3, 2);
  addBlock(items, 74, 0, 3, 3);

  // Clean landing spike leading to Ship Portal
  addSpike(items, 82, 0);

  // Ship Portal
  items.push({ kind: 'portalShip', x: 86, y: 0, w: 1, h: 9 });

  // Wide welcoming bottom pillar
  addBlock(items, 96, 0, 2, 2);
  addSpike(items, 96, 2);
  addSpike(items, 97, 2);

  // Wide top pillar
  addBlock(items, 106, 7, 2, 2);
  addSpikeDown(items, 106, 6);
  addSpikeDown(items, 107, 6);

  // Center floating diamond obstacle
  addBlock(items, 115, 4, 3, 1);
  addSpike(items, 116, 5);
  addSpikeDown(items, 116, 3);

  // Inverted gravity portal
  items.push({ kind: 'portalGravityInvert', x: 125, y: 0, w: 1, h: 9 });

  addSpikeDown(items, 131, 8);
  addSpikeDown(items, 132, 8);

  addBlock(items, 136, 0, 3, 3);
  addSpike(items, 137, 3);

  addBlock(items, 145, 6, 3, 3);
  addSpikeDown(items, 146, 5);

  addBlock(items, 154, 0, 2, 2);
  addBlock(items, 154, 8, 2, 1);
  addSpike(items, 154, 2);
  addSpike(items, 155, 2);

  // Gravity restore portal
  items.push({ kind: 'portalGravityNormal', x: 163, y: 0, w: 1, h: 9 });

  addBlock(items, 171, 0, 3, 2);
  addSpike(items, 171, 2);
  addSpike(items, 172, 2);
  addSpike(items, 173, 2);

  addBlock(items, 178, 5, 3, 1);
  addBlock(items, 178, 8, 3, 1);

  addSpike(items, 182, 0);

  // Cube Portal (Final Act)
  items.push({ kind: 'portalCube', x: 186, y: 0, w: 1, h: 9 });

  addSpike(items, 194, 0, true);

  addSpike(items, 200, 0, true);
  addSpike(items, 201, 0, true);

  addBlock(items, 206, 0, 3, 1);
  addSpike(items, 209, 0, true);
  addSpike(items, 210, 0, true);

  items.push({ kind: 'pad', x: 215, y: 0, w: 1, h: 1 });
  addSpike(items, 216, 0, true);
  addSpike(items, 217, 0, true);
  addBlock(items, 218, 0, 6, 2);

  addSpike(items, 227, 0, true);

  addSpike(items, 231, 0, true);
  addSpike(items, 232, 0, true);

  // Grand Finale: ПОСЛЕДНИЕ ШИПЫ (fair dramatic golden double spike!)
  addSpike(items, 239, 0, true);
  addSpike(items, 240, 0, true);

  items.push({ kind: 'finish', x: LEVEL_LENGTH_TILES, y: 0, w: 1.5, h: 9 });

  return items;
}

// =========================================================================
// LEVEL 2: ЗА НЕБЕСАМИ (Pink Sky + Red Floor)
// Start: Jump pads, double spikes & blocks
// Middle: Sky changes! Rhythmic 2-spike and 1-spike sequences
// End: Beautiful, slightly challenging ship finale with gravity twist!
// =========================================================================
export function createBeyondSkiesLevel(): LevelItem[] {
  const items: LevelItem[] = [];

  // --- ACT 1: НАЧАЛО — Трамплины, двойные шипы и блоки (x=0..82) ---
  // Opening jump pad launch over double spikes onto floating terrace
  items.push({ kind: 'pad', x: 11, y: 0, w: 1, h: 1 });
  addSpike(items, 12, 0);
  addSpike(items, 13, 0);
  addBlock(items, 14, 0, 4, 2);

  // Drop safely -> double spike
  addSpike(items, 22, 0);
  addSpike(items, 23, 0);

  // Spaced stepping blocks + pad combo
  addBlock(items, 29, 0, 3, 1);
  addBlock(items, 33, 0, 3, 2);
  items.push({ kind: 'pad', x: 35, y: 2, w: 1, h: 1 }); // high sky launch!
  addSpike(items, 37, 0);
  addSpike(items, 38, 0);
  addBlock(items, 40, 0, 5, 2);

  // Ground runway -> double spike
  addSpike(items, 49, 0);
  addSpike(items, 50, 0);

  // Twin low platforms separated cleanly with spikes between them
  addBlock(items, 55, 0, 3, 1);
  addSpike(items, 58, 0);
  addBlock(items, 61, 0, 3, 1);

  // Big Jump Pad launch over double spikes onto red-lit bridge
  items.push({ kind: 'pad', x: 67, y: 0, w: 1, h: 1 });
  addSpike(items, 68, 0);
  addSpike(items, 69, 0);
  addBlock(items, 70, 0, 4, 2);

  // Last double spike of Act 1
  addSpike(items, 78, 0);
  addSpike(items, 79, 0);

  // --- ACT 2: СЕРЕДИНА — Фон меняется! 2 и 1 шипы (x=84..152) ---
  addSpike(items, 89, 0); // 1
  addSpike(items, 95, 0); // 2
  addSpike(items, 96, 0);
  addSpike(items, 102, 0); // 1
  addSpike(items, 108, 0); // 2
  addSpike(items, 109, 0);

  // Crisp block jump breather
  addBlock(items, 114, 0, 3, 1);
  addSpike(items, 120, 0); // 1 after drop (comfortable margin)

  addSpike(items, 125, 0); // 2
  addSpike(items, 126, 0);
  addSpike(items, 132, 0); // 1
  addSpike(items, 138, 0); // 2
  addSpike(items, 139, 0);
  addSpike(items, 145, 0); // 1 leading into heavenly ship finale

  // --- ACT 3: КОНЕЦ — Красивый немного сложный кораблик (x=152..256) ---
  items.push({ kind: 'portalShip', x: 152, y: 0, w: 1, h: 9 });

  // Elegant opening wave
  addBlock(items, 161, 0, 2, 3);
  addSpike(items, 161, 3);
  addSpike(items, 162, 3);

  addBlock(items, 170, 6, 2, 3);
  addSpikeDown(items, 170, 5);
  addSpikeDown(items, 171, 5);

  // Floating sky pillars (choose high or low lane)
  addBlock(items, 179, 3, 2, 2);
  addSpike(items, 179, 5);
  addSpikeDown(items, 180, 2);

  // Narrowing scenic archway (4 tiles clear opening: y=2..6)
  addBlock(items, 189, 0, 2, 2);
  addBlock(items, 189, 7, 2, 2);
  addSpike(items, 189, 2);
  addSpikeDown(items, 190, 6);

  // Mid-finale Gravity Twist!
  items.push({ kind: 'portalGravityInvert', x: 199, y: 0, w: 1, h: 9 });

  addSpikeDown(items, 206, 8);
  addSpikeDown(items, 207, 8);
  addBlock(items, 210, 0, 2, 3);
  addSpike(items, 210, 3);

  addBlock(items, 218, 6, 2, 3);
  addSpikeDown(items, 218, 5);

  // Gravity restore for the last heavenly slalom
  items.push({ kind: 'portalGravityNormal', x: 226, y: 0, w: 1, h: 9 });

  // Scenic double-pillar finale (3.5-4 tile clear corridor)
  addBlock(items, 234, 0, 2, 2);
  addBlock(items, 234, 7, 2, 2);

  addBlock(items, 241, 3, 2, 2);
  addSpike(items, 241, 5);
  addSpikeDown(items, 242, 2);

  addBlock(items, 249, 0, 2, 2);
  addSpike(items, 249, 2);

  // Heavenly Golden Finish Gate
  items.push({ kind: 'finish', x: LEVEL2_LENGTH_TILES, y: 0, w: 1.5, h: 9 });

  return items;
}

export function getLevelSectionInfo(levelId: LevelId, tileX: number): {
  label: string;
  phaseIndex: number;
} {
  if (levelId === 'level2') {
    if (tileX < 84) {
      return { label: 'За небесами · Трамплины и блоки', phaseIndex: 5 };
    }
    if (tileX < 152) {
      return { label: 'За небесами · Шипы 2 и 1', phaseIndex: 6 };
    }
    if (tileX < 199) {
      return { label: 'За небесами · Кораблик', phaseIndex: 7 };
    }
    if (tileX < 226) {
      return { label: 'За небесами · Обратная гравитация', phaseIndex: 8 };
    }
    return { label: 'За небесами · Финальный полёт', phaseIndex: 7 };
  }

  // Level 1: Free Dash
  if (tileX < 86) {
    return { label: 'Начало · Шипы и блоки', phaseIndex: 0 };
  }
  if (tileX < 125) {
    return { label: 'Середина · Кораблик', phaseIndex: 1 };
  }
  if (tileX < 163) {
    return { label: 'Середина · Обратная гравитация', phaseIndex: 2 };
  }
  if (tileX < 186) {
    return { label: 'Середина · Финальный полёт', phaseIndex: 3 };
  }
  return { label: 'Конец · Последние шипы', phaseIndex: 4 };
}

export function getSectionInfo(tileX: number) {
  return getLevelSectionInfo('level1', tileX);
}
