export type StudyStatus = 'done' | 'pending' | 'later';

export type AppTab = 'hoje' | 'materias' | 'calendario' | 'relatorio' | 'conquistas';

export type TaskPriority = 'high' | 'medium' | 'low';

export type SubjectColor = 'blue' | 'violet' | 'emerald' | 'amber' | 'rose' | 'cyan';

export type TopicDifficulty = 'facil' | 'medio' | 'dificil';

export type ExamType = 'prova' | 'simulado' | 'trabalho' | 'vestibular';

export interface StudyTask {
  id: string;
  title: string;
  description: string;
  time: string;
  status: StudyStatus;
  durationMinutes: number;
  subjectId?: string;
  priority?: TaskPriority;
  completedAt?: string;
}

export interface StudyAlarm {
  enabled: boolean;
  time: string;
  label: string;
  dayLabel: string;
}

export interface Topic {
  id: string;
  name: string;
  status: StudyStatus;
  difficulty?: TopicDifficulty;
  notes?: string;
}

export interface Subject {
  id: string;
  name: string;
  color?: SubjectColor;
  topics: Topic[];
}

export interface Exam {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  note: string;
  emailReminder: boolean;
  highlightUrgent?: boolean;
  subjectId?: string;
  type?: ExamType;
}

export interface DailyStudyHour {
  day: string;
  dateIso?: string;
  minutes: number;
  isToday?: boolean;
}

export interface ReportPreferences {
  emailSummaryEnabled: boolean;
  emailAddress: string;
  dailyGoalMinutes: number;
  userName: string;
  soundEnabled: boolean;
  darkMode: boolean;
  pomodoroMinutes: number;
  breakMinutes: number;
}

export type QuestId = 'daily_tasks' | 'daily_minutes' | 'daily_focus' | 'daily_topic';

export interface DailyQuestProgress {
  id: QuestId;
  progress: number;
  claimed: boolean;
}

export type AchievementId =
  | 'first_task'
  | 'focus_master'
  | 'marathon_day'
  | 'streak_3'
  | 'streak_7'
  | 'subject_100'
  | 'exam_planner'
  | 'xp_500'
  | 'xp_1500'
  | 'quest_hunter';

export interface XpEvent {
  id: string;
  label: string;
  amount: number;
  timestamp: string;
}

export interface GamificationState {
  xp: number;
  totalFocusSessions: number;
  totalFocusMinutes: number;
  totalTasksCompleted: number;
  totalQuestsClaimed: number;
  currentStreak: number;
  bestStreak: number;
  streakFreezes: number;
  lastActiveDate: string;
  activeDays: string[];
  unlockedAchievements: Record<string, string>;
  dailyQuestDate: string;
  dailyQuests: DailyQuestProgress[];
  xpHistory: XpEvent[];
}

export interface FocusSessionState {
  taskId: string | null;
  taskTitle: string;
  mode: 'focus' | 'break';
  totalSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
}

export interface AppState {
  tasks: StudyTask[];
  alarm: StudyAlarm;
  subjects: Subject[];
  exams: Exam[];
  weeklyMinutes: DailyStudyHour[];
  preferences: ReportPreferences;
  gamification: GamificationState;
}
