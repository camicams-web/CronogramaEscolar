import {AppState} from '../types/study';
import {addDaysIso, getTodayIso, getWeekdayShortPt} from '../utils/dates';
import {createFreshDailyQuests} from '../utils/gamification';

export function buildInitialAppState(todayIso: string = getTodayIso()): AppState {
  const dayOffsets = [-5, -4, -3, -2, -1, 0];
  const sampleMinutes = [150, 180, 100, 170, 195, 65];
  const weeklyMinutes = dayOffsets.map((offset, idx) => {
    const dateIso = addDaysIso(todayIso, offset);
    return {
      day: getWeekdayShortPt(dateIso),
      dateIso,
      minutes: sampleMinutes[idx],
      isToday: offset === 0,
    };
  });

  const activeDays = dayOffsets.map((offset) => addDaysIso(todayIso, offset));

  return {
    tasks: [
      {
        id: 'task-1',
        title: 'História do Brasil',
        description: 'Era Vargas e resumo no caderno',
        time: '09:00',
        status: 'done',
        durationMinutes: 65,
        subjectId: 'subj-hist',
        priority: 'medium',
      },
      {
        id: 'task-2',
        title: 'Matemática • Funções',
        description: 'Revisão de gráficos e inequações',
        time: '14:30',
        status: 'pending',
        durationMinutes: 60,
        subjectId: 'subj-mat',
        priority: 'high',
      },
      {
        id: 'task-3',
        title: 'Física Mecânica',
        description: 'Leis de Newton • Lista de exercícios 3',
        time: '17:00',
        status: 'later',
        durationMinutes: 50,
        subjectId: 'subj-fis',
        priority: 'low',
      },
    ],
    alarm: {
      enabled: true,
      time: '14:30',
      label: 'Matemática • Funções e Gráficos',
      dayLabel: 'Hoje',
    },
    subjects: [
      {
        id: 'subj-mat',
        name: 'Matemática',
        color: 'blue',
        topics: [
          {id: 'top-mat-1', name: 'Equações do 2º grau', status: 'done', difficulty: 'facil'},
          {id: 'top-mat-2', name: 'Funções e gráficos', status: 'pending', difficulty: 'medio'},
          {id: 'top-mat-3', name: 'Logaritmos', status: 'done', difficulty: 'dificil'},
        ],
      },
      {
        id: 'subj-fis',
        name: 'Física',
        color: 'violet',
        topics: [
          {id: 'top-fis-1', name: 'Cinemática vetorial', status: 'done', difficulty: 'medio'},
          {id: 'top-fis-2', name: 'Leis de Newton', status: 'later', difficulty: 'medio'},
          {id: 'top-fis-3', name: 'Trabalho e energia', status: 'pending', difficulty: 'dificil'},
        ],
      },
      {
        id: 'subj-hist',
        name: 'História do Brasil',
        color: 'emerald',
        topics: [
          {id: 'top-hist-1', name: 'República Velha', status: 'done', difficulty: 'facil'},
          {id: 'top-hist-2', name: 'Era Vargas', status: 'done', difficulty: 'medio'},
        ],
      },
    ],
    exams: [
      {
        id: 'exam-1',
        title: 'Matemática • Funções',
        date: addDaysIso(todayIso, 5),
        time: '08:00',
        note: 'Lembrete por e-mail ativo',
        emailReminder: true,
        highlightUrgent: true,
        subjectId: 'subj-mat',
        type: 'prova',
      },
      {
        id: 'exam-2',
        title: 'Física Mecânica',
        date: addDaysIso(todayIso, 9),
        time: '10:30',
        note: 'Alarme 2 dias antes',
        emailReminder: false,
        subjectId: 'subj-fis',
        type: 'prova',
      },
      {
        id: 'exam-3',
        title: 'Simulado Geral',
        date: addDaysIso(todayIso, 13),
        time: '14:00',
        note: 'Todas as matérias',
        emailReminder: false,
        type: 'simulado',
      },
    ],
    weeklyMinutes,
    preferences: {
      emailSummaryEnabled: true,
      emailAddress: 'estudante@cronograma.app',
      dailyGoalMinutes: 120,
      userName: 'Kaue',
      soundEnabled: true,
      darkMode: false,
      pomodoroMinutes: 25,
      breakMinutes: 5,
    },
    gamification: {
      xp: 185,
      totalFocusSessions: 2,
      totalFocusMinutes: 65,
      totalTasksCompleted: 4,
      totalQuestsClaimed: 1,
      currentStreak: 5,
      bestStreak: 5,
      streakFreezes: 1,
      lastActiveDate: todayIso,
      activeDays,
      unlockedAchievements: {
        first_task: new Date().toISOString(),
        streak_3: new Date().toISOString(),
        exam_planner: new Date().toISOString(),
      },
      dailyQuestDate: todayIso,
      dailyQuests: createFreshDailyQuests(65, 1),
      xpHistory: [
        {
          id: 'xp-seed-1',
          label: 'Bloco concluído: História do Brasil',
          amount: 55,
          timestamp: new Date().toISOString(),
        },
        {
          id: 'xp-seed-2',
          label: 'Conquista: Hábito em Construção (3d)',
          amount: 50,
          timestamp: new Date().toISOString(),
        },
      ],
    },
  };
}

export const INITIAL_APP_STATE: AppState = buildInitialAppState();
