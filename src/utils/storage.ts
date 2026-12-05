import {buildInitialAppState} from '../data/initialData';
import {AppState, StudyStatus, Subject} from '../types/study';
import {formatDuration, getCurrentWeekRangeLabel, getTodayIso} from './dates';
import {syncDailyQuestsForToday} from './gamification';

const STORAGE_KEY = 'meu_cronograma_state_v2';
const LEGACY_STORAGE_KEY = 'meu_cronograma_state_v1';

export {
  formatCountdownLabel,
  formatDuration,
  formatExamBadgeDate,
  getDaysUntil,
  getMonthLabel,
} from './dates';
export {playAlarmChime} from './sound';

export function statusLabelPt(status: StudyStatus): string {
  if (status === 'done') return 'Concluído';
  if (status === 'pending') return 'Preciso concluir';
  return 'Ver mais tarde';
}

export function loadAppState(): AppState {
  const fallback = buildInitialAppState();
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const todayIso = getTodayIso();

    const tasks = Array.isArray(parsed.tasks) ? parsed.tasks : fallback.tasks;
    const weeklyMinutes = Array.isArray(parsed.weeklyMinutes)
      ? parsed.weeklyMinutes
      : fallback.weeklyMinutes;
    const todayMinutes = weeklyMinutes.find((d) => d.isToday)?.minutes ?? 0;
    const todayDone = tasks.filter((t) => t.status === 'done').length;

    const mergedGamification = syncDailyQuestsForToday(
      {
        ...fallback.gamification,
        ...(parsed.gamification ?? {}),
        unlockedAchievements:
          parsed.gamification?.unlockedAchievements ??
          fallback.gamification.unlockedAchievements,
        activeDays: Array.isArray(parsed.gamification?.activeDays)
          ? parsed.gamification.activeDays
          : fallback.gamification.activeDays,
        dailyQuests: Array.isArray(parsed.gamification?.dailyQuests)
          ? parsed.gamification.dailyQuests
          : fallback.gamification.dailyQuests,
        xpHistory: Array.isArray(parsed.gamification?.xpHistory)
          ? parsed.gamification.xpHistory
          : fallback.gamification.xpHistory,
      },
      todayMinutes,
      todayDone,
      todayIso
    );

    return {
      tasks,
      alarm: {
        ...fallback.alarm,
        ...(parsed.alarm ?? {}),
      },
      subjects: Array.isArray(parsed.subjects) ? parsed.subjects : fallback.subjects,
      exams: Array.isArray(parsed.exams) ? parsed.exams : fallback.exams,
      weeklyMinutes,
      preferences: {
        ...fallback.preferences,
        ...(parsed.preferences ?? {}),
      },
      gamification: mergedGamification,
    };
  } catch {
    return fallback;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function parseCsvSubjects(csvText: string): Subject[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const firstLine = lines[0];
  const delimiter = firstLine.includes(';') ? ';' : ',';
  const subjectMap = new Map<string, Subject>();
  const colors = ['blue', 'violet', 'emerald', 'amber', 'rose', 'cyan'] as const;

  lines.forEach((line, index) => {
    const cols = line
      .split(delimiter)
      .map((c) => c.trim().replace(/^"|"$/g, ''));

    if (cols.length === 0 || !cols[0]) return;

    const headerCheck = cols[0].toLowerCase();
    if (
      index === 0 &&
      (headerCheck === 'materia' || headerCheck === 'matéria' || headerCheck === 'subject')
    ) {
      return;
    }

    const subjectName = cols[0];
    const topicName = cols[1] || 'Revisão geral';
    const rawStatus = (cols[2] || '').toLowerCase();

    let status: StudyStatus = 'pending';
    if (rawStatus.includes('conclu') || rawStatus === 'done' || rawStatus === 'ok') {
      status = 'done';
    } else if (
      rawStatus.includes('tarde') ||
      rawStatus === 'later' ||
      rawStatus.includes('depois')
    ) {
      status = 'later';
    }

    const key = subjectName.toLowerCase();
    const existing = subjectMap.get(key);
    const topic = {
      id: `imp-top-${Date.now()}-${index}`,
      name: topicName,
      status,
    };

    if (existing) {
      existing.topics.push(topic);
    } else {
      subjectMap.set(key, {
        id: `imp-subj-${Date.now()}-${index}`,
        name: subjectName,
        color: colors[subjectMap.size % colors.length],
        topics: [topic],
      });
    }
  });

  return Array.from(subjectMap.values());
}

export function exportWeeklyReportCsv(state: AppState): void {
  const rows: string[][] = [
    ['Relatório Semanal - Meu Cronograma'],
    ['Estudante', state.preferences.userName],
    ['E-mail', state.preferences.emailAddress],
    ['Semana', getCurrentWeekRangeLabel()],
    ['XP Total', String(state.gamification.xp)],
    ['Ofensiva Atual (dias)', String(state.gamification.currentStreak)],
    [],
    ['Dia', 'Minutos Estudados', 'Horas Formatadas'],
    ...state.weeklyMinutes.map((d) => [d.day, String(d.minutes), formatDuration(d.minutes)]),
    [],
    ['Cronograma de Hoje', 'Horário', 'Status', 'Duração (min)'],
    ...state.tasks.map((t) => [t.title, t.time, statusLabelPt(t.status), String(t.durationMinutes)]),
    [],
    ['Matéria', 'Conteúdo', 'Status'],
    ...state.subjects.flatMap((s) =>
      s.topics.map((topic) => [s.name, topic.name, statusLabelPt(topic.status)])
    ),
    [],
    ['Prova', 'Data', 'Horário', 'Observação'],
    ...state.exams.map((e) => [e.title, e.date, e.time, e.note]),
  ];

  const csvContent =
    '\uFEFF' +
    rows
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';')
      )
      .join('\r\n');

  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'meu-cronograma-semanal.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportFullBackupJson(state: AppState): void {
  const payload = {
    version: 2,
    exportedAt: new Date().toISOString(),
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `meu-cronograma-backup-${getTodayIso()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseFullBackupJson(rawText: string): AppState | null {
  try {
    const parsed = JSON.parse(rawText) as {data?: Partial<AppState>} & Partial<AppState>;
    const candidate = parsed.data ?? parsed;
    if (!candidate || !Array.isArray(candidate.tasks) || !Array.isArray(candidate.subjects)) {
      return null;
    }
    const fallback = buildInitialAppState();
    return {
      tasks: candidate.tasks,
      alarm: {...fallback.alarm, ...(candidate.alarm ?? {})},
      subjects: candidate.subjects,
      exams: Array.isArray(candidate.exams) ? candidate.exams : fallback.exams,
      weeklyMinutes: Array.isArray(candidate.weeklyMinutes)
        ? candidate.weeklyMinutes
        : fallback.weeklyMinutes,
      preferences: {...fallback.preferences, ...(candidate.preferences ?? {})},
      gamification: {...fallback.gamification, ...(candidate.gamification ?? {})},
    };
  } catch {
    return null;
  }
}
