import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AppShell} from './components/AppShell';
import {CalendarioView} from './components/CalendarioView';
import {ConquistasView} from './components/ConquistasView';
import {FocusTimerWidget} from './components/FocusTimerWidget';
import {HojeView} from './components/HojeView';
import {MateriasView} from './components/MateriasView';
import {RelatorioView} from './components/RelatorioView';
import {buildInitialAppState} from './data/initialData';
import {
  AppState,
  AppTab,
  Exam,
  FocusSessionState,
  QuestId,
  ReportPreferences,
  StudyAlarm,
  StudyStatus,
  StudyTask,
  Subject,
  SubjectColor,
  TopicDifficulty,
} from './types/study';
import {formatClockTimer, getTodayIso} from './utils/dates';
import {
  appendXpEvent,
  DAILY_QUEST_DEFINITIONS,
  evaluateAchievements,
  getLevelInfo,
  registerStudyActivityToday,
  syncDailyQuestsForToday,
} from './utils/gamification';
import {
  playAlarmChime,
  playFocusCompleteSound,
  playLevelUpSound,
  playSuccessSound,
} from './utils/sound';
import {loadAppState, saveAppState} from './utils/storage';

const STATUS_CYCLE: Record<StudyStatus, StudyStatus> = {
  done: 'pending',
  pending: 'later',
  later: 'done',
};

const DEFAULT_TITLE = 'Meu Cronograma — Estudos, Matérias e Provas';

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<AppTab>('hoje');
  const [openSubjectFormOnEnter, setOpenSubjectFormOnEnter] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [celebrationBanner, setCelebrationBanner] = useState<{
    title: string;
    subtitle: string;
  } | null>(null);

  const [focusSession, setFocusSession] = useState<FocusSessionState | null>(null);
  const [focusExpanded, setFocusExpanded] = useState(true);

  const [alarmRinging, setAlarmRinging] = useState(false);
  const lastFiredAlarmRef = useRef<string | null>(null);
  const rewardedTopicsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', Boolean(state.preferences.darkMode));
  }, [state.preferences.darkMode]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!celebrationBanner) return;
    const timer = window.setTimeout(() => setCelebrationBanner(null), 4500);
    return () => window.clearTimeout(timer);
  }, [celebrationBanner]);

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  // Helper to apply gamification finalization (daily quests sync + achievements + level-up check)
  const finalizeGamificationUpdate = useCallback(
    (draft: AppState, prevXp: number): AppState => {
      const todayIso = getTodayIso();
      const todayMinutes = draft.weeklyMinutes.find((d) => d.isToday)?.minutes ?? 0;
      const todayDone = draft.tasks.filter((t) => t.status === 'done').length;

      let gamification = syncDailyQuestsForToday(
        draft.gamification,
        todayMinutes,
        todayDone,
        todayIso
      );

      const evaluated = evaluateAchievements({...draft, gamification});
      gamification = evaluated.gamification;

      const prevLevel = getLevelInfo(prevXp).level;
      const nextLevel = getLevelInfo(gamification.xp);

      if (nextLevel.level > prevLevel) {
        playLevelUpSound(draft.preferences.soundEnabled);
        setCelebrationBanner({
          title: `Nível ${nextLevel.level} alcançado!`,
          subtitle: `Nova patente: ${nextLevel.title}`,
        });
      } else if (evaluated.newlyUnlocked.length > 0) {
        playLevelUpSound(draft.preferences.soundEnabled);
        const first = evaluated.newlyUnlocked[0];
        setCelebrationBanner({
          title: `Medalha desbloqueada: ${first.title}`,
          subtitle: `+${first.xpReward} XP bônus`,
        });
      }

      return {...draft, gamification};
    },
    []
  );

  // Real-time alarm checker
  useEffect(() => {
    if (!state.alarm.enabled) {
      setAlarmRinging(false);
      return;
    }

    const checkAlarm = () => {
      const now = new Date();
      const hm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      if (hm === state.alarm.time && lastFiredAlarmRef.current !== hm) {
        lastFiredAlarmRef.current = hm;
        setAlarmRinging(true);
        if (state.preferences.soundEnabled) {
          playAlarmChime();
        }
      }
    };

    checkAlarm();
    const interval = window.setInterval(checkAlarm, 5000);
    return () => window.clearInterval(interval);
  }, [state.alarm.enabled, state.alarm.time, state.preferences.soundEnabled]);

  // Focus timer completion handler
  const completeFocusCycle = useCallback(
    (session: FocusSessionState, completedEarly: boolean) => {
      if (session.mode === 'break') {
        playFocusCompleteSound(state.preferences.soundEnabled);
        notify('Pausa finalizada! Pronto para o próximo ciclo.');
        const focusSeconds = state.preferences.pomodoroMinutes * 60;
        setFocusSession({
          ...session,
          mode: 'focus',
          totalSeconds: focusSeconds,
          remainingSeconds: focusSeconds,
          isRunning: false,
        });
        return;
      }

      const elapsedSeconds = Math.max(60, session.totalSeconds - session.remainingSeconds);
      const loggedMinutes = completedEarly
        ? Math.max(5, Math.round(elapsedSeconds / 60))
        : Math.max(5, Math.round(session.totalSeconds / 60));

      setState((prev) => {
        const prevXp = prev.gamification.xp;
        const todayIso = getTodayIso();

        const targetTask = session.taskId
          ? prev.tasks.find((t) => t.id === session.taskId)
          : undefined;
        const shouldMarkTaskDone = targetTask && targetTask.status !== 'done';

        let gamification = registerStudyActivityToday(prev.gamification, todayIso);
        gamification = {
          ...gamification,
          totalFocusSessions: gamification.totalFocusSessions + 1,
          totalFocusMinutes: gamification.totalFocusMinutes + loggedMinutes,
          totalTasksCompleted: shouldMarkTaskDone
            ? gamification.totalTasksCompleted + 1
            : gamification.totalTasksCompleted,
          dailyQuests: gamification.dailyQuests.map((q) =>
            q.id === 'daily_focus' ? {...q, progress: q.progress + 1} : q
          ),
        };

        const focusBonusXp = 25 + Math.floor(loggedMinutes / 5) * 3;
        gamification = appendXpEvent(
          gamification,
          `Modo Foco (${loggedMinutes}m): ${session.taskTitle}`,
          focusBonusXp
        );

        const nextTasks = shouldMarkTaskDone
          ? prev.tasks.map((t) =>
              t.id === session.taskId
                ? {
                    ...t,
                    status: 'done' as StudyStatus,
                    completedAt: t.completedAt ?? new Date().toISOString(),
                  }
                : t
            )
          : prev.tasks;

        const nextWeekly = prev.weeklyMinutes.map((day) =>
          day.isToday ? {...day, minutes: day.minutes + loggedMinutes} : day
        );

        return finalizeGamificationUpdate(
          {
            ...prev,
            tasks: nextTasks,
            weeklyMinutes: nextWeekly,
            gamification,
          },
          prevXp
        );
      });

      playFocusCompleteSound(state.preferences.soundEnabled);
      notify(`Ciclo de foco concluído (+${loggedMinutes} min e XP bônus)!`);

      const breakSeconds = state.preferences.breakMinutes * 60;
      setFocusSession({
        ...session,
        mode: 'break',
        totalSeconds: breakSeconds,
        remainingSeconds: breakSeconds,
        isRunning: false,
      });
    },
    [
      finalizeGamificationUpdate,
      notify,
      state.preferences.breakMinutes,
      state.preferences.pomodoroMinutes,
      state.preferences.soundEnabled,
    ]
  );

  // Focus countdown interval & document title sync
  useEffect(() => {
    if (!focusSession) {
      document.title = DEFAULT_TITLE;
      return;
    }

    document.title = `${formatClockTimer(focusSession.remainingSeconds)} • ${
      focusSession.mode === 'break' ? 'Pausa' : focusSession.taskTitle
    }`;

    if (!focusSession.isRunning) return;

    const timer = window.setInterval(() => {
      setFocusSession((current) => {
        if (!current || !current.isRunning) return current;
        if (current.remainingSeconds <= 1) {
          window.setTimeout(() => completeFocusCycle(current, false), 0);
          return {...current, remainingSeconds: 0, isRunning: false};
        }
        return {...current, remainingSeconds: current.remainingSeconds - 1};
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [focusSession, completeFocusCycle]);

  const nextExam = useMemo(() => {
    const todayIso = getTodayIso();
    const upcoming = [...state.exams]
      .filter((e) => e.date >= todayIso)
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
    return upcoming[0] ?? state.exams[0] ?? null;
  }, [state.exams]);

  const todayMinutes = useMemo(() => {
    return state.weeklyMinutes.find((d) => d.isToday)?.minutes ?? 0;
  }, [state.weeklyMinutes]);

  const handleUpdateTaskStatus = (taskId: string, nextStatus: StudyStatus) => {
    let awardedXpMsg: string | null = null;

    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === taskId);
      if (!target || target.status === nextStatus) return prev;

      const prevXp = prev.gamification.xp;
      const wasDone = target.status === 'done';
      const becomesDone = nextStatus === 'done';
      let minuteDelta = 0;
      if (!wasDone && becomesDone) minuteDelta = target.durationMinutes;
      if (wasDone && !becomesDone) minuteDelta = -target.durationMinutes;

      let gamification = prev.gamification;
      const firstCompletion = becomesDone && !target.completedAt;

      if (becomesDone) {
        gamification = registerStudyActivityToday(gamification, getTodayIso());
      }

      if (firstCompletion) {
        const xpGain = 30 + Math.floor(target.durationMinutes / 2);
        gamification = {
          ...gamification,
          totalTasksCompleted: gamification.totalTasksCompleted + 1,
        };
        gamification = appendXpEvent(
          gamification,
          `Bloco concluído: ${target.title}`,
          xpGain
        );
        awardedXpMsg = `+${xpGain} XP • "${target.title}" concluído!`;
      }

      const nextTasks = prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: nextStatus,
              completedAt: firstCompletion ? new Date().toISOString() : t.completedAt,
            }
          : t
      );

      const nextWeekly = prev.weeklyMinutes.map((day) =>
        day.isToday
          ? {...day, minutes: Math.max(0, day.minutes + minuteDelta)}
          : day
      );

      return finalizeGamificationUpdate(
        {
          ...prev,
          tasks: nextTasks,
          weeklyMinutes: nextWeekly,
          gamification,
        },
        prevXp
      );
    });

    if (nextStatus === 'done') {
      playSuccessSound(state.preferences.soundEnabled);
      if (awardedXpMsg) {
        notify(awardedXpMsg);
      }
    }
  };

  const handleAddTask = (task: Omit<StudyTask, 'id'>) => {
    setState((prev) => ({
      ...prev,
      tasks: [
        ...prev.tasks,
        {
          ...task,
          id: `task-${Date.now()}`,
        },
      ],
    }));
  };

  const handleEditTask = (taskId: string, updates: Partial<Omit<StudyTask, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? {...t, ...updates} : t)),
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    notify('Bloco removido do cronograma de hoje.');
  };

  const handleToggleAlarm = () => {
    setState((prev) => ({
      ...prev,
      alarm: {
        ...prev.alarm,
        enabled: !prev.alarm.enabled,
      },
    }));
  };

  const handleUpdateAlarm = (alarm: StudyAlarm) => {
    lastFiredAlarmRef.current = null;
    setState((prev) => ({
      ...prev,
      alarm,
    }));
  };

  const handleAddSubject = (name: string, firstTopic: string, color: SubjectColor) => {
    const newSubject: Subject = {
      id: `subj-${Date.now()}`,
      name,
      color,
      topics: [
        {
          id: `top-${Date.now()}`,
          name: firstTopic,
          status: 'pending',
          difficulty: 'medio',
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      subjects: [newSubject, ...prev.subjects],
    }));
  };

  const handleUpdateSubject = (subjectId: string, name: string, color: SubjectColor) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId ? {...s, name, color} : s
      ),
    }));
  };

  const handleAddTopic = (
    subjectId: string,
    topicName: string,
    difficulty: TopicDifficulty = 'medio'
  ) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              topics: [
                ...s.topics,
                {
                  id: `top-${Date.now()}`,
                  name: topicName,
                  status: 'pending',
                  difficulty,
                },
              ],
            }
          : s
      ),
    }));
  };

  const handleCycleTopicStatus = (subjectId: string, topicId: string) => {
    let topicDoneBonus = false;
    let topicTitle = '';

    setState((prev) => {
      const prevXp = prev.gamification.xp;
      let gamification = prev.gamification;

      const nextSubjects = prev.subjects.map((s) => {
        if (s.id !== subjectId) return s;
        return {
          ...s,
          topics: s.topics.map((t) => {
            if (t.id !== topicId) return t;
            const nextStatus = STATUS_CYCLE[t.status];
            if (nextStatus === 'done' && !rewardedTopicsRef.current.has(topicId)) {
              rewardedTopicsRef.current.add(topicId);
              topicDoneBonus = true;
              topicTitle = t.name;
            }
            return {...t, status: nextStatus};
          }),
        };
      });

      if (topicDoneBonus) {
        gamification = registerStudyActivityToday(gamification, getTodayIso());
        gamification = {
          ...gamification,
          dailyQuests: gamification.dailyQuests.map((q) =>
            q.id === 'daily_topic' ? {...q, progress: q.progress + 1} : q
          ),
        };
        gamification = appendXpEvent(
          gamification,
          `Conteúdo dominado: ${topicTitle}`,
          20
        );
      }

      return finalizeGamificationUpdate(
        {
          ...prev,
          subjects: nextSubjects,
          gamification,
        },
        prevXp
      );
    });

    if (topicDoneBonus) {
      playSuccessSound(state.preferences.soundEnabled);
      notify(`+20 XP • Conteúdo "${topicTitle}" concluído!`);
    }
  };

  const handleDeleteTopic = (subjectId: string, topicId: string) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === subjectId
          ? {...s, topics: s.topics.filter((t) => t.id !== topicId)}
          : s
      ),
    }));
    notify('Conteúdo removido.');
  };

  const handleDeleteSubject = (subjectId: string) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== subjectId),
    }));
  };

  const handleImportSubjects = (imported: Subject[]) => {
    setState((prev) => ({
      ...prev,
      subjects: [...imported, ...prev.subjects],
    }));
  };

  const handleScheduleTopicToday = (
    subjectId: string,
    subjectName: string,
    topicName: string
  ) => {
    const newTask: StudyTask = {
      id: `task-${Date.now()}`,
      title: subjectName,
      description: topicName,
      time: '18:30',
      status: 'pending',
      durationMinutes: 45,
      subjectId,
      priority: 'medium',
    };
    setState((prev) => ({
      ...prev,
      tasks: [...prev.tasks, newTask],
    }));
    notify(`"${topicName}" adicionado ao cronograma de hoje.`);
  };

  const handleAddExam = (exam: Omit<Exam, 'id'>) => {
    setState((prev) => {
      const prevXp = prev.gamification.xp;
      const gamification = appendXpEvent(
        prev.gamification,
        `Prova planejada: ${exam.title}`,
        10
      );
      return finalizeGamificationUpdate(
        {
          ...prev,
          exams: [
            ...prev.exams,
            {
              ...exam,
              id: `exam-${Date.now()}`,
            },
          ],
          gamification,
        },
        prevXp
      );
    });
  };

  const handleEditExam = (examId: string, updates: Partial<Omit<Exam, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      exams: prev.exams.map((e) => (e.id === examId ? {...e, ...updates} : e)),
    }));
  };

  const handleToggleExamReminder = (examId: string) => {
    setState((prev) => ({
      ...prev,
      exams: prev.exams.map((e) =>
        e.id === examId
          ? {
              ...e,
              emailReminder: !e.emailReminder,
              note: !e.emailReminder ? 'Lembrete por e-mail ativo' : 'Sem lembrete por e-mail',
            }
          : e
      ),
    }));
  };

  const handleDeleteExam = (examId: string) => {
    setState((prev) => ({
      ...prev,
      exams: prev.exams.filter((e) => e.id !== examId),
    }));
  };

  const handleUpdatePreferences = (preferences: ReportPreferences) => {
    setState((prev) => ({
      ...prev,
      preferences,
    }));
  };

  const handleAdjustTodayMinutes = (deltaMinutes: number) => {
    setState((prev) => {
      const prevXp = prev.gamification.xp;
      const nextWeekly = prev.weeklyMinutes.map((day) =>
        day.isToday ? {...day, minutes: Math.max(0, day.minutes + deltaMinutes)} : day
      );
      let gamification = prev.gamification;
      if (deltaMinutes > 0) {
        gamification = registerStudyActivityToday(gamification, getTodayIso());
      }
      return finalizeGamificationUpdate(
        {
          ...prev,
          weeklyMinutes: nextWeekly,
          gamification,
        },
        prevXp
      );
    });
  };

  const handleStartFocus = (task: StudyTask | null) => {
    const minutes = task ? Math.min(60, Math.max(15, task.durationMinutes)) : state.preferences.pomodoroMinutes;
    const totalSeconds = minutes * 60;
    setFocusSession({
      taskId: task?.id ?? null,
      taskTitle: task ? `${task.title} — ${task.description}` : 'Sessão Livre de Estudos',
      mode: 'focus',
      totalSeconds,
      remainingSeconds: totalSeconds,
      isRunning: true,
    });
    setFocusExpanded(true);
  };

  const handleClaimQuest = (questId: QuestId) => {
    const def = DAILY_QUEST_DEFINITIONS.find((q) => q.id === questId);
    if (!def) return;

    setState((prev) => {
      const target = prev.gamification.dailyQuests.find((q) => q.id === questId);
      if (!target || target.claimed || target.progress < def.target) return prev;

      const prevXp = prev.gamification.xp;
      let gamification = {
        ...prev.gamification,
        totalQuestsClaimed: prev.gamification.totalQuestsClaimed + 1,
        dailyQuests: prev.gamification.dailyQuests.map((q) =>
          q.id === questId ? {...q, claimed: true} : q
        ),
      };
      gamification = appendXpEvent(
        gamification,
        `Missão resgatada: ${def.title}`,
        def.xpReward
      );
      return finalizeGamificationUpdate({...prev, gamification}, prevXp);
    });

    playSuccessSound(state.preferences.soundEnabled);
    notify(`Missão "${def.title}" resgatada (+${def.xpReward} XP)!`);
  };

  const handleBuyStreakFreeze = () => {
    if (state.gamification.xp < 150 || state.gamification.streakFreezes >= 3) return;
    setState((prev) => {
      let gamification = {
        ...prev.gamification,
        streakFreezes: prev.gamification.streakFreezes + 1,
      };
      gamification = appendXpEvent(gamification, 'Escudo de Ofensiva adquirido', -150);
      return {...prev, gamification};
    });
    playSuccessSound(state.preferences.soundEnabled);
    notify('Escudo de Ofensiva equipado (-150 XP)!');
  };

  const handleRestoreBackup = (nextState: AppState) => {
    setState(nextState);
  };

  const handleResetDemoData = () => {
    rewardedTopicsRef.current.clear();
    setState(buildInitialAppState());
    notify('Cronograma restaurado para o estado inicial.');
  };

  const handleSelectTab = (tab: AppTab) => {
    if (tab !== 'materias') {
      setOpenSubjectFormOnEnter(false);
    }
    setActiveTab(tab);
  };

  const handleNavigateToMaterias = (openForm = false) => {
    setOpenSubjectFormOnEnter(openForm);
    setActiveTab('materias');
  };

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      xp={state.gamification.xp}
      streak={state.gamification.currentStreak}
      darkMode={state.preferences.darkMode}
      soundEnabled={state.preferences.soundEnabled}
      onToggleDarkMode={() =>
        handleUpdatePreferences({
          ...state.preferences,
          darkMode: !state.preferences.darkMode,
        })
      }
      onToggleSound={() => {
        const next = !state.preferences.soundEnabled;
        handleUpdatePreferences({...state.preferences, soundEnabled: next});
        notify(next ? 'Efeitos sonoros ativados.' : 'Efeitos sonoros silenciados.');
      }}
      primaryActionLabel={
        activeTab === 'hoje'
          ? 'Nova matéria'
          : activeTab === 'materias'
          ? 'Agendar prova'
          : undefined
      }
      onPrimaryAction={
        activeTab === 'hoje'
          ? () => handleNavigateToMaterias(true)
          : activeTab === 'materias'
          ? () => handleSelectTab('calendario')
          : undefined
      }
    >
      {activeTab === 'hoje' && (
        <HojeView
          userName={state.preferences.userName}
          tasks={state.tasks}
          subjects={state.subjects}
          alarm={state.alarm}
          alarmRinging={alarmRinging}
          nextExam={nextExam}
          todayMinutes={todayMinutes}
          dailyGoalMinutes={state.preferences.dailyGoalMinutes}
          gamification={state.gamification}
          activeFocusTaskId={focusSession?.taskId ?? null}
          onUpdateTaskStatus={handleUpdateTaskStatus}
          onAddTask={handleAddTask}
          onEditTask={handleEditTask}
          onDeleteTask={handleDeleteTask}
          onToggleAlarm={handleToggleAlarm}
          onUpdateAlarm={handleUpdateAlarm}
          onDismissRingingAlarm={() => setAlarmRinging(false)}
          onStartFocus={handleStartFocus}
          onClaimQuest={handleClaimQuest}
          onNavigateToMaterias={handleNavigateToMaterias}
          onNavigateToCalendario={() => handleSelectTab('calendario')}
          onNavigateToConquistas={() => handleSelectTab('conquistas')}
          onNotify={notify}
        />
      )}

      {activeTab === 'materias' && (
        <MateriasView
          subjects={state.subjects}
          initialFormOpen={openSubjectFormOnEnter}
          onAddSubject={handleAddSubject}
          onUpdateSubject={handleUpdateSubject}
          onAddTopic={handleAddTopic}
          onCycleTopicStatus={handleCycleTopicStatus}
          onDeleteTopic={handleDeleteTopic}
          onDeleteSubject={handleDeleteSubject}
          onImportSubjects={handleImportSubjects}
          onScheduleTopicToday={handleScheduleTopicToday}
          onNotify={notify}
        />
      )}

      {activeTab === 'calendario' && (
        <CalendarioView
          exams={state.exams}
          subjects={state.subjects}
          onAddExam={handleAddExam}
          onEditExam={handleEditExam}
          onToggleExamReminder={handleToggleExamReminder}
          onDeleteExam={handleDeleteExam}
          onNotify={notify}
        />
      )}

      {activeTab === 'relatorio' && (
        <RelatorioView
          state={state}
          onUpdatePreferences={handleUpdatePreferences}
          onAdjustTodayMinutes={handleAdjustTodayMinutes}
          onRestoreBackup={handleRestoreBackup}
          onNotify={notify}
        />
      )}

      {activeTab === 'conquistas' && (
        <ConquistasView
          userName={state.preferences.userName}
          gamification={state.gamification}
          onClaimQuest={handleClaimQuest}
          onBuyStreakFreeze={handleBuyStreakFreeze}
          onResetDemoData={handleResetDemoData}
        />
      )}

      {/* Focus Timer Modal / Floating Bar */}
      {focusSession && (
        <FocusTimerWidget
          session={focusSession}
          expanded={focusExpanded}
          onToggleExpand={() => setFocusExpanded((v) => !v)}
          onToggleRun={() =>
            setFocusSession((prev) => (prev ? {...prev, isRunning: !prev.isRunning} : null))
          }
          onReset={() =>
            setFocusSession((prev) =>
              prev ? {...prev, remainingSeconds: prev.totalSeconds, isRunning: false} : null
            )
          }
          onCompleteEarly={() => completeFocusCycle(focusSession, true)}
          onSwitchMode={(mode) => {
            const mins =
              mode === 'focus'
                ? state.preferences.pomodoroMinutes
                : state.preferences.breakMinutes;
            const secs = mins * 60;
            setFocusSession((prev) =>
              prev
                ? {
                    ...prev,
                    mode,
                    totalSeconds: secs,
                    remainingSeconds: secs,
                    isRunning: false,
                  }
                : null
            );
          }}
          onClose={() => setFocusSession(null)}
        />
      )}

      {/* Level-up / Achievement Celebration Banner */}
      {celebrationBanner && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-light-primary text-light-on-primary px-5 py-3 shadow-xl flex items-center gap-3 max-w-[92vw] animate-pop-in"
        >
          <span className="material-symbols-outlined text-[24px]">emoji_events</span>
          <div className="min-w-0">
            <p className="font-title-md leading-tight truncate">{celebrationBanner.title}</p>
            <p className="font-body-sm opacity-90 truncate">{celebrationBanner.subtitle}</p>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-light-inverse-surface text-light-inverse-on-surface font-body-sm shadow-md whitespace-nowrap max-w-[90vw] truncate"
        >
          {toastMessage}
        </div>
      )}
    </AppShell>
  );
}

export default App;
