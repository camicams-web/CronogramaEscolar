import {
  AchievementId,
  AppState,
  DailyQuestProgress,
  GamificationState,
  QuestId,
  SubjectColor,
  XpEvent,
} from '../types/study';
import {addDaysIso, getTodayIso} from './dates';

export interface LevelInfo {
  level: number;
  title: string;
  currentLevelMinXp: number;
  nextLevelMinXp: number;
  xpInLevel: number;
  xpNeededForLevel: number;
  progressPct: number;
  xpToNext: number;
}

const LEVEL_THRESHOLDS = [
  {level: 1, minXp: 0, title: 'Aprendiz'},
  {level: 2, minXp: 100, title: 'Estudante'},
  {level: 3, minXp: 250, title: 'Dedicado'},
  {level: 4, minXp: 500, title: 'Estrategista'},
  {level: 5, minXp: 850, title: 'Mestre do Foco'},
  {level: 6, minXp: 1300, title: 'Erudito'},
  {level: 7, minXp: 1900, title: 'Virtuoso'},
  {level: 8, minXp: 2700, title: 'Lenda Acadêmica'},
];

export function getLevelInfo(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let current = LEVEL_THRESHOLDS[0];
  let nextMin = LEVEL_THRESHOLDS[1].minXp;

  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (safeXp >= LEVEL_THRESHOLDS[i].minXp) {
      current = LEVEL_THRESHOLDS[i];
      if (i + 1 < LEVEL_THRESHOLDS.length) {
        nextMin = LEVEL_THRESHOLDS[i + 1].minXp;
      } else {
        // Infinite scaling past Level 8 (+800 XP per level)
        const extraLevels = Math.floor((safeXp - current.minXp) / 800);
        const levelNum = current.level + extraLevels;
        const levelMin = current.minXp + extraLevels * 800;
        const levelNext = levelMin + 800;
        const xpInLevel = safeXp - levelMin;
        return {
          level: levelNum,
          title: current.title,
          currentLevelMinXp: levelMin,
          nextLevelMinXp: levelNext,
          xpInLevel,
          xpNeededForLevel: 800,
          progressPct: Math.min(100, Math.round((xpInLevel / 800) * 100)),
          xpToNext: levelNext - safeXp,
        };
      }
    }
  }

  const xpInLevel = safeXp - current.minXp;
  const xpNeededForLevel = Math.max(1, nextMin - current.minXp);
  return {
    level: current.level,
    title: current.title,
    currentLevelMinXp: current.minXp,
    nextLevelMinXp: nextMin,
    xpInLevel,
    xpNeededForLevel,
    progressPct: Math.min(100, Math.round((xpInLevel / xpNeededForLevel) * 100)),
    xpToNext: Math.max(0, nextMin - safeXp),
  };
}

export interface QuestDefinition {
  id: QuestId;
  title: string;
  description: string;
  icon: string;
  target: number;
  xpReward: number;
}

export const DAILY_QUEST_DEFINITIONS: QuestDefinition[] = [
  {
    id: 'daily_tasks',
    title: 'Ritmo Diário',
    description: 'Conclua 2 blocos de estudo hoje',
    icon: 'task_alt',
    target: 2,
    xpReward: 40,
  },
  {
    id: 'daily_minutes',
    title: 'Meta de Tempo',
    description: 'Acumule 60 min de estudo hoje',
    icon: 'schedule',
    target: 60,
    xpReward: 50,
  },
  {
    id: 'daily_focus',
    title: 'Foco Profundo',
    description: 'Complete 1 sessão no Modo Foco',
    icon: 'timer',
    target: 1,
    xpReward: 45,
  },
  {
    id: 'daily_topic',
    title: 'Domínio de Conteúdo',
    description: 'Conclua 1 conteúdo em Matérias',
    icon: 'menu_book',
    target: 1,
    xpReward: 35,
  },
];

export interface AchievementDefinition {
  id: AchievementId;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
  category: 'foco' | 'consistencia' | 'dominio' | 'organizacao';
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first_task',
    title: 'Primeiro Passo',
    description: 'Concluiu seu primeiro bloco de estudo.',
    icon: 'bolt',
    xpReward: 25,
    category: 'consistencia',
  },
  {
    id: 'focus_master',
    title: 'Foco Inabalável',
    description: 'Completou 3 sessões no Modo Foco.',
    icon: 'center_focus_strong',
    xpReward: 60,
    category: 'foco',
  },
  {
    id: 'marathon_day',
    title: 'Maratonista',
    description: 'Registrou 120+ minutos de estudo em um único dia.',
    icon: 'local_fire_department',
    xpReward: 75,
    category: 'foco',
  },
  {
    id: 'streak_3',
    title: 'Hábito em Construção',
    description: 'Manteve uma ofensiva de 3 dias seguidos.',
    icon: 'whatshot',
    xpReward: 50,
    category: 'consistencia',
  },
  {
    id: 'streak_7',
    title: 'Semana Imparável',
    description: 'Manteve uma ofensiva de 7 dias seguidos.',
    icon: 'military_tech',
    xpReward: 120,
    category: 'consistencia',
  },
  {
    id: 'subject_100',
    title: 'Gabarito Completo',
    description: 'Concluiu 100% dos conteúdos de uma matéria.',
    icon: 'workspace_premium',
    xpReward: 80,
    category: 'dominio',
  },
  {
    id: 'exam_planner',
    title: 'Estrategista de Provas',
    description: 'Organizou 3 ou mais provas no calendário.',
    icon: 'event_available',
    xpReward: 35,
    category: 'organizacao',
  },
  {
    id: 'quest_hunter',
    title: 'Caçador de Missões',
    description: 'Resgatou 3 missões diárias.',
    icon: 'stars',
    xpReward: 60,
    category: 'organizacao',
  },
  {
    id: 'xp_500',
    title: 'Ascensão Rápida',
    description: 'Alcançou 500 XP acumulados.',
    icon: 'trending_up',
    xpReward: 50,
    category: 'dominio',
  },
  {
    id: 'xp_1500',
    title: 'Lenda dos Estudos',
    description: 'Alcançou 1.500 XP acumulados.',
    icon: 'emoji_events',
    xpReward: 150,
    category: 'dominio',
  },
];

export function createFreshDailyQuests(todayMinutes = 0, todayTasksDone = 0): DailyQuestProgress[] {
  return [
    {id: 'daily_tasks', progress: todayTasksDone, claimed: false},
    {id: 'daily_minutes', progress: todayMinutes, claimed: false},
    {id: 'daily_focus', progress: 0, claimed: false},
    {id: 'daily_topic', progress: 0, claimed: false},
  ];
}

export function syncDailyQuestsForToday(
  gamification: GamificationState,
  todayMinutes: number,
  todayTasksDone: number,
  todayIso: string = getTodayIso()
): GamificationState {
  if (gamification.dailyQuestDate !== todayIso) {
    return {
      ...gamification,
      dailyQuestDate: todayIso,
      dailyQuests: createFreshDailyQuests(todayMinutes, todayTasksDone),
    };
  }

  return {
    ...gamification,
    dailyQuests: gamification.dailyQuests.map((q) => {
      if (q.id === 'daily_tasks') {
        return {...q, progress: Math.max(q.progress, todayTasksDone)};
      }
      if (q.id === 'daily_minutes') {
        return {...q, progress: Math.max(q.progress, todayMinutes)};
      }
      return q;
    }),
  };
}

export function appendXpEvent(
  gamification: GamificationState,
  label: string,
  amount: number
): GamificationState {
  if (amount === 0) return gamification;
  const nextXp = Math.max(0, gamification.xp + amount);
  const event: XpEvent = {
    id: `xp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label,
    amount,
    timestamp: new Date().toISOString(),
  };
  return {
    ...gamification,
    xp: nextXp,
    xpHistory: [event, ...gamification.xpHistory].slice(0, 12),
  };
}

export function registerStudyActivityToday(
  gamification: GamificationState,
  todayIso: string = getTodayIso()
): GamificationState {
  const alreadyActiveToday = gamification.activeDays.includes(todayIso);
  const activeDays = alreadyActiveToday
    ? gamification.activeDays
    : [...gamification.activeDays, todayIso].slice(-30);

  if (gamification.lastActiveDate === todayIso) {
    return {
      ...gamification,
      activeDays,
    };
  }

  const yesterdayIso = addDaysIso(todayIso, -1);
  const twoDaysAgoIso = addDaysIso(todayIso, -2);

  let nextStreak = gamification.currentStreak;
  let nextFreezes = gamification.streakFreezes;

  if (gamification.lastActiveDate === yesterdayIso) {
    nextStreak = gamification.currentStreak + 1;
  } else if (gamification.lastActiveDate === twoDaysAgoIso && gamification.streakFreezes > 0) {
    // Streak Freeze automatically saves the streak for a 1-day gap!
    nextFreezes = gamification.streakFreezes - 1;
    nextStreak = gamification.currentStreak + 1;
  } else {
    nextStreak = 1;
  }

  return {
    ...gamification,
    currentStreak: nextStreak,
    bestStreak: Math.max(gamification.bestStreak, nextStreak),
    streakFreezes: nextFreezes,
    lastActiveDate: todayIso,
    activeDays,
  };
}

export function evaluateAchievements(state: AppState): {
  gamification: GamificationState;
  newlyUnlocked: AchievementDefinition[];
} {
  let gamification = state.gamification;
  const newlyUnlocked: AchievementDefinition[] = [];
  const todayMinutes = state.weeklyMinutes.find((d) => d.isToday)?.minutes ?? 0;
  const hasCompleteSubject = state.subjects.some(
    (s) => s.topics.length > 0 && s.topics.every((t) => t.status === 'done')
  );

  // Check each achievement condition
  const checks: Record<AchievementId, boolean> = {
    first_task: gamification.totalTasksCompleted >= 1,
    focus_master: gamification.totalFocusSessions >= 3,
    marathon_day: todayMinutes >= 120 || state.weeklyMinutes.some((d) => d.minutes >= 120),
    streak_3: gamification.currentStreak >= 3 || gamification.bestStreak >= 3,
    streak_7: gamification.currentStreak >= 7 || gamification.bestStreak >= 7,
    subject_100: hasCompleteSubject,
    exam_planner: state.exams.length >= 3,
    quest_hunter: gamification.totalQuestsClaimed >= 3,
    xp_500: gamification.xp >= 500,
    xp_1500: gamification.xp >= 1500,
  };

  for (const def of ACHIEVEMENTS) {
    if (!gamification.unlockedAchievements[def.id] && checks[def.id]) {
      gamification = {
        ...gamification,
        unlockedAchievements: {
          ...gamification.unlockedAchievements,
          [def.id]: new Date().toISOString(),
        },
      };
      gamification = appendXpEvent(gamification, `Conquista: ${def.title}`, def.xpReward);
      newlyUnlocked.push(def);
    }
  }

  return {gamification, newlyUnlocked};
}

export const SUBJECT_COLOR_OPTIONS: {
  id: SubjectColor;
  label: string;
  dot: string;
  badge: string;
  bar: string;
}[] = [
  {
    id: 'blue',
    label: 'Azul',
    dot: 'bg-blue-600',
    badge: 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-200',
    bar: 'bg-blue-600',
  },
  {
    id: 'violet',
    label: 'Violeta',
    dot: 'bg-violet-600',
    badge: 'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-200',
    bar: 'bg-violet-600',
  },
  {
    id: 'emerald',
    label: 'Esmeralda',
    dot: 'bg-emerald-600',
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200',
    bar: 'bg-emerald-600',
  },
  {
    id: 'amber',
    label: 'Âmbar',
    dot: 'bg-amber-600',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-200',
    bar: 'bg-amber-600',
  },
  {
    id: 'rose',
    label: 'Rosa',
    dot: 'bg-rose-600',
    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-200',
    bar: 'bg-rose-600',
  },
  {
    id: 'cyan',
    label: 'Ciano',
    dot: 'bg-cyan-600',
    badge: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/70 dark:text-cyan-200',
    bar: 'bg-cyan-600',
  },
];

export function getSubjectColorStyle(color?: SubjectColor) {
  return (
    SUBJECT_COLOR_OPTIONS.find((c) => c.id === color) ?? SUBJECT_COLOR_OPTIONS[0]
  );
}
