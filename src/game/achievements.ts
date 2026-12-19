import { AchievementDef, AchievementId, LevelId, VictoryStats } from './types';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'practice_first',
    title: 'Первый шаг',
    description: 'Пройти любой уровень в режиме тренировки с чекпоинтами',
    category: 'practice',
  },
  {
    id: 'practice_both',
    title: 'Мастер тренировки',
    description: 'Пройти оба уровня в режиме тренировки',
    category: 'practice',
  },
  {
    id: 'practice_checkpoint5',
    title: 'Осторожный прыгун',
    description: 'Поставить 5 или более зелёных чекпоинтов за один забег',
    category: 'practice',
  },
  {
    id: 'progress_50',
    title: 'Полпути',
    description: 'Достигнуть 50% на любом уровне в обычном режиме',
    category: 'progress',
  },
  {
    id: 'sky_50',
    title: 'Звезда неба',
    description: 'Достигнуть 50% в уровне 2 «За небесами»',
    category: 'progress',
  },
  {
    id: 'progress_90',
    title: 'Почти у цели',
    description: 'Достигнуть 90% на любом уровне в обычном режиме',
    category: 'progress',
  },
  {
    id: 'clear_level1',
    title: 'Покоритель Free Dash',
    description: 'Пройти уровень 1 «Free Dash» в обычном режиме',
    category: 'clear',
  },
  {
    id: 'clear_level2',
    title: 'Властелин небес',
    description: 'Пройти уровень 2 «За небесами» в обычном режиме',
    category: 'clear',
  },
  {
    id: 'flawless_level1',
    title: 'Без единой царапины',
    description: 'Пройти уровень 1 «Free Dash» без смертей (с 1-й попытки)',
    category: 'flawless',
  },
  {
    id: 'flawless_level2',
    title: 'Ангел небес',
    description: 'Пройти уровень 2 «За небесами» без смертей (с 1-й попытки)',
    category: 'flawless',
  },
  {
    id: 'attempts_10',
    title: 'Упорство',
    description: 'Достигнуть 10 попыток за игру',
    category: 'persistence',
  },
  {
    id: 'attempts_50',
    title: 'Железная воля',
    description: 'Достигнуть 50 попыток за игру',
    category: 'persistence',
  },
  {
    id: 'builder',
    title: 'Строитель',
    description: 'Сохранить свой уровень в редакторе',
    category: 'creative',
  },
  {
    id: 'stylist',
    title: 'Стильный игрок',
    description: 'Сменить иконку кубика или кораблика',
    category: 'creative',
  },
];

export function evaluateAchievements(
  levelId: LevelId,
  stats: VictoryStats,
  currentUnlocked: Set<AchievementId>,
  practiceCleared: Record<LevelId, boolean>
): {
  nextUnlocked: AchievementId[];
  newlyUnlocked: AchievementDef[];
  nextPracticeCleared: Record<LevelId, boolean>;
} {
  const nextSet = new Set(currentUnlocked);
  const nextPractice = { ...practiceCleared };

  if (stats.isPractice) {
    nextPractice[levelId] = true;
    nextSet.add('practice_first');
    if (nextPractice.level1 && nextPractice.level2) {
      nextSet.add('practice_both');
    }
    if (stats.checkpointsUsed >= 5) {
      nextSet.add('practice_checkpoint5');
    }
  } else {
    nextSet.add('progress_50');
    nextSet.add('progress_90');
    if (levelId === 'level1') {
      nextSet.add('clear_level1');
      if (stats.attempts === 1) {
        nextSet.add('flawless_level1');
      }
    } else if (levelId === 'level2') {
      nextSet.add('sky_50');
      nextSet.add('clear_level2');
      if (stats.attempts === 1) {
        nextSet.add('flawless_level2');
      }
    }
  }

  if (stats.attempts >= 10) nextSet.add('attempts_10');
  if (stats.attempts >= 50) nextSet.add('attempts_50');

  const newlyUnlocked = ACHIEVEMENTS.filter(
    (def) => nextSet.has(def.id) && !currentUnlocked.has(def.id)
  );

  return {
    nextUnlocked: Array.from(nextSet),
    newlyUnlocked,
    nextPracticeCleared: nextPractice,
  };
}
