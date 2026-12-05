import React, {useMemo, useState} from 'react';
import {
  Exam,
  GamificationState,
  QuestId,
  StudyAlarm,
  StudyStatus,
  StudyTask,
  Subject,
  TaskPriority,
} from '../types/study';
import {
  formatCountdownLabel,
  formatDuration,
  formatExamBadgeDate,
  getDaysUntil,
} from '../utils/dates';
import {
  DAILY_QUEST_DEFINITIONS,
  getLevelInfo,
  getSubjectColorStyle,
} from '../utils/gamification';
import {playAlarmChime} from '../utils/sound';

interface HojeViewProps {
  userName: string;
  tasks: StudyTask[];
  subjects: Subject[];
  alarm: StudyAlarm;
  alarmRinging: boolean;
  nextExam: Exam | null;
  todayMinutes: number;
  dailyGoalMinutes: number;
  gamification: GamificationState;
  activeFocusTaskId: string | null;
  onUpdateTaskStatus: (taskId: string, status: StudyStatus) => void;
  onAddTask: (task: Omit<StudyTask, 'id'>) => void;
  onEditTask: (taskId: string, updates: Partial<Omit<StudyTask, 'id'>>) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleAlarm: () => void;
  onUpdateAlarm: (alarm: StudyAlarm) => void;
  onDismissRingingAlarm: () => void;
  onStartFocus: (task: StudyTask | null) => void;
  onClaimQuest: (questId: QuestId) => void;
  onNavigateToMaterias: (openForm?: boolean) => void;
  onNavigateToCalendario: () => void;
  onNavigateToConquistas: () => void;
  onNotify: (msg: string) => void;
}

type TaskFilter = 'all' | 'pending' | 'done' | 'later';

const PRIORITY_META: Record<TaskPriority, {label: string; cls: string}> = {
  high: {
    label: 'Alta',
    cls: 'bg-light-tertiary-container text-light-on-tertiary-container',
  },
  medium: {
    label: 'Média',
    cls: 'bg-warning-container text-on-warning-container',
  },
  low: {
    label: 'Normal',
    cls: 'bg-light-surface-container-high text-light-on-surface-variant',
  },
};

export const HojeView: React.FC<HojeViewProps> = ({
  userName,
  tasks,
  subjects,
  alarm,
  alarmRinging,
  nextExam,
  todayMinutes,
  dailyGoalMinutes,
  gamification,
  activeFocusTaskId,
  onUpdateTaskStatus,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onToggleAlarm,
  onUpdateAlarm,
  onDismissRingingAlarm,
  onStartFocus,
  onClaimQuest,
  onNavigateToMaterias,
  onNavigateToCalendario,
  onNavigateToConquistas,
  onNotify,
}) => {
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [showAddTask, setShowAddTask] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newTime, setNewTime] = useState('19:00');
  const [newDuration, setNewDuration] = useState('45');
  const [newSubjectId, setNewSubjectId] = useState<string>('');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');

  const [editingAlarm, setEditingAlarm] = useState(false);
  const [alarmTimeInput, setAlarmTimeInput] = useState(alarm.time);
  const [alarmLabelInput, setAlarmLabelInput] = useState(alarm.label);

  const totalCount = tasks.length;
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const goalPct =
    dailyGoalMinutes > 0
      ? Math.min(100, Math.round((todayMinutes / dailyGoalMinutes) * 100))
      : 0;
  const levelInfo = getLevelInfo(gamification.xp);

  const subjectById = useMemo(() => {
    const map = new Map<string, Subject>();
    subjects.forEach((s) => map.set(s.id, s));
    return map;
  }, [subjects]);

  const filteredTasks = useMemo(() => {
    const sorted = [...tasks].sort((a, b) => a.time.localeCompare(b.time));
    if (filter === 'all') return sorted;
    return sorted.filter((t) => t.status === filter);
  }, [tasks, filter]);

  const resetTaskForm = () => {
    setNewTitle('');
    setNewDesc('');
    setNewTime('19:00');
    setNewDuration('45');
    setNewSubjectId('');
    setNewPriority('medium');
    setEditingTaskId(null);
    setShowAddTask(false);
  };

  const handleOpenEditTask = (task: StudyTask) => {
    setEditingTaskId(task.id);
    setNewTitle(task.title);
    setNewDesc(task.description);
    setNewTime(task.time);
    setNewDuration(String(task.durationMinutes));
    setNewSubjectId(task.subjectId ?? '');
    setNewPriority(task.priority ?? 'medium');
    setShowAddTask(true);
  };

  const handleTaskFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const payload = {
      title: newTitle.trim(),
      description: newDesc.trim() || 'Sessão de revisão programada',
      time: newTime || '19:00',
      durationMinutes: Math.max(10, Math.min(300, Number(newDuration) || 45)),
      subjectId: newSubjectId || undefined,
      priority: newPriority,
    };

    if (editingTaskId) {
      onEditTask(editingTaskId, payload);
      onNotify('Bloco de estudo atualizado.');
    } else {
      onAddTask({
        ...payload,
        status: 'pending',
      });
      onNotify('Bloco adicionado ao cronograma de hoje.');
    }
    resetTaskForm();
  };

  const handleSaveAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateAlarm({
      ...alarm,
      time: alarmTimeInput || alarm.time,
      label: alarmLabelInput.trim() || alarm.label,
    });
    setEditingAlarm(false);
    onNotify(`Alarme atualizado para ${alarmTimeInput}.`);
  };

  const nextExamBadge = nextExam ? formatExamBadgeDate(nextExam.date) : null;
  const nextExamDays = nextExam ? getDaysUntil(nextExam.date) : 0;

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Alarme disparando em tempo real */}
      {alarmRinging && (
        <div
          role="alert"
          className="rounded-xl bg-light-primary text-light-on-primary p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md animate-pop-in"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[26px] animate-bounce">
              notifications_active
            </span>
            <div>
              <p className="font-title-md">Hora de estudar! ({alarm.time})</p>
              <p className="font-body-sm opacity-90">{alarm.label}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onDismissRingingAlarm();
                onStartFocus(null);
              }}
              className="px-3.5 py-1.5 rounded-md bg-white/20 hover:bg-white/30 font-label-md cursor-pointer"
            >
              Iniciar Foco
            </button>
            <button
              type="button"
              onClick={onDismissRingingAlarm}
              className="px-3.5 py-1.5 rounded-md bg-white text-light-primary font-label-md cursor-pointer"
            >
              Dispensar
            </button>
          </div>
        </div>
      )}

      {/* Saudação, Meta Diária e HUD Gamificado */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <div className="md:col-span-7 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-4 md:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-display-lg-mobile md:text-3xl text-light-on-surface text-balance">
                Olá, {userName}
              </h1>
              <p className="font-body-sm text-light-on-surface-variant mt-0.5">
                {doneCount === totalCount && totalCount > 0
                  ? 'Incrível! Você concluiu todos os blocos de hoje.'
                  : `${doneCount} de ${totalCount} blocos concluídos • Meta: ${formatDuration(
                      todayMinutes
                    )} / ${formatDuration(dailyGoalMinutes)}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartFocus(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-light-primary text-light-on-primary font-label-md hover:bg-light-primary-container transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                timer
              </span>
              <span>Modo Foco</span>
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between font-label-sm text-light-on-surface-variant">
              <span>Progresso da meta diária ({goalPct}%)</span>
              <span className="font-mono-sm text-light-primary tabular-nums">{progressPct}% blocos</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-light-surface-container-high overflow-hidden">
              <div
                className="h-full bg-light-primary rounded-full transition-all duration-300 ease-out"
                style={{width: `${Math.max(goalPct, progressPct > 0 ? 6 : 0)}%`}}
              />
            </div>
          </div>
        </div>

        {/* Cartão de Nível & Ofensiva */}
        <button
          type="button"
          onClick={onNavigateToConquistas}
          className="md:col-span-5 text-left rounded-xl bg-light-surface-container-low border border-light-outline-variant p-4 md:p-5 flex flex-col justify-between gap-3 hover:bg-light-surface-container transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-lg bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-mono-lg">
                {levelInfo.level}
              </div>
              <div>
                <p className="font-label-sm text-light-on-surface-variant uppercase tracking-wide">
                  Nível {levelInfo.level} • {levelInfo.title}
                </p>
                <p className="font-mono-sm font-bold text-light-on-surface tabular-nums">
                  {gamification.xp} XP acumulados
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-mono-sm font-bold">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                local_fire_department
              </span>
              <span>{gamification.currentStreak}d</span>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="w-full h-2 rounded-full bg-light-surface-container-highest overflow-hidden">
              <div
                className="h-full bg-light-primary rounded-full transition-all duration-300"
                style={{width: `${levelInfo.progressPct}%`}}
              />
            </div>
            <div className="flex items-center justify-between font-label-sm text-light-on-surface-variant">
              <span>{levelInfo.progressPct}% para Nível {levelInfo.level + 1}</span>
              <span className="text-light-primary">Ver conquistas →</span>
            </div>
          </div>
        </button>
      </section>

      {/* Main Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 items-start">
        {/* Right Column on Desktop */}
        <div className="md:col-span-5 md:order-2 flex flex-col gap-5">
          {/* Alarme de Estudo */}
          <section aria-labelledby="alarme-heading" className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 id="alarme-heading" className="font-headline font-title-md text-light-on-surface">
                Próximo alarme de estudo
              </h2>
              <button
                type="button"
                onClick={() => {
                  setAlarmTimeInput(alarm.time);
                  setAlarmLabelInput(alarm.label);
                  setEditingAlarm((v) => !v);
                }}
                className="font-label-md text-light-primary hover:underline cursor-pointer"
              >
                {editingAlarm ? 'Fechar' : 'Editar'}
              </button>
            </div>

            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      playAlarmChime();
                      onNotify(`Som de alarme testado (${alarm.time}).`);
                    }}
                    title="Testar toque do alarme"
                    className="w-11 h-11 rounded-md bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                  >
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                      alarm
                    </span>
                  </button>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-lg text-light-on-surface tabular-nums">
                        {alarm.time}
                      </span>
                      <span className="font-label-md text-light-primary">{alarm.dayLabel}</span>
                    </div>
                    <p className="font-body-sm text-light-on-surface-variant truncate">
                      {alarm.label}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={alarm.enabled}
                  aria-label={`Ativar alarme das ${alarm.time}`}
                  onClick={() => {
                    onToggleAlarm();
                    onNotify(
                      alarm.enabled
                        ? 'Alarme desativado.'
                        : `Alarme ativado para ${alarm.time}.`
                    );
                  }}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150 cursor-pointer ${
                    alarm.enabled
                      ? 'bg-light-primary'
                      : 'bg-light-surface-container-highest border border-light-outline-variant'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full transition-transform duration-150 ${
                      alarm.enabled
                        ? 'bg-light-on-primary translate-x-5'
                        : 'bg-light-on-surface-variant translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {editingAlarm && (
                <form
                  onSubmit={handleSaveAlarm}
                  className="pt-3 border-t border-light-outline-variant flex flex-col gap-2.5"
                >
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-1 flex flex-col gap-1">
                      <label htmlFor="alarm-time" className="font-label-sm text-light-on-surface-variant">
                        Horário
                      </label>
                      <input
                        id="alarm-time"
                        type="time"
                        value={alarmTimeInput}
                        onChange={(e) => setAlarmTimeInput(e.target.value)}
                        className="rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-mono-sm text-light-on-surface"
                        required
                      />
                    </div>
                    <div className="col-span-2 flex flex-col gap-1">
                      <label htmlFor="alarm-label" className="font-label-sm text-light-on-surface-variant">
                        Matéria / Lembrete
                      </label>
                      <input
                        id="alarm-label"
                        type="text"
                        value={alarmLabelInput}
                        onChange={(e) => setAlarmLabelInput(e.target.value)}
                        className="rounded-md border border-light-outline-variant bg-light-surface px-2.5 py-1.5 font-body-md text-light-on-surface"
                        required
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingAlarm(false)}
                      className="px-3 py-1.5 rounded-md font-label-md text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-md bg-light-primary text-light-on-primary font-label-md hover:bg-light-primary-container cursor-pointer"
                    >
                      Salvar
                    </button>
                  </div>
                </form>
              )}
            </article>
          </section>

          {/* Missões Diárias */}
          <section aria-labelledby="missoes-heading" className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h2 id="missoes-heading" className="font-headline font-title-md text-light-on-surface">
                Missões diárias
              </h2>
              <span className="font-label-sm text-light-on-surface-variant">
                {gamification.dailyQuests.filter((q) => q.claimed).length}/
                {DAILY_QUEST_DEFINITIONS.length} resgatadas
              </span>
            </div>

            <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex flex-col gap-2.5">
              {DAILY_QUEST_DEFINITIONS.map((def) => {
                const stateQuest = gamification.dailyQuests.find((q) => q.id === def.id) ?? {
                  id: def.id,
                  progress: 0,
                  claimed: false,
                };
                const clamped = Math.min(def.target, stateQuest.progress);
                const pct = Math.round((clamped / def.target) * 100);
                const isReady = clamped >= def.target && !stateQuest.claimed;

                return (
                  <div
                    key={def.id}
                    className={`rounded-md p-2.5 border transition-colors ${
                      stateQuest.claimed
                        ? 'bg-success-container/35 border-success/25'
                        : isReady
                        ? 'bg-light-secondary-container/50 border-light-primary/40'
                        : 'bg-light-surface-container-low border-light-outline-variant/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`material-symbols-outlined text-[18px] shrink-0 ${
                            stateQuest.claimed ? 'text-success' : 'text-light-primary'
                          }`}
                        >
                          {stateQuest.claimed ? 'verified' : def.icon}
                        </span>
                        <div className="min-w-0">
                          <p className="font-label-md text-light-on-surface truncate">
                            {def.title}
                          </p>
                          <p className="font-body-sm text-light-on-surface-variant truncate">
                            {def.description}
                          </p>
                        </div>
                      </div>

                      {stateQuest.claimed ? (
                        <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label-sm shrink-0">
                          Resgatado
                        </span>
                      ) : isReady ? (
                        <button
                          type="button"
                          onClick={() => onClaimQuest(def.id)}
                          className="px-2.5 py-1 rounded-full bg-light-primary text-light-on-primary font-label-sm hover:bg-light-primary-container cursor-pointer whitespace-nowrap shrink-0"
                        >
                          +{def.xpReward} XP
                        </button>
                      ) : (
                        <span className="font-mono-sm text-light-on-surface-variant shrink-0 tabular-nums">
                          {clamped}/{def.target}
                        </span>
                      )}
                    </div>

                    {!stateQuest.claimed && (
                      <div className="w-full h-1.5 rounded-full bg-light-surface-container-highest overflow-hidden mt-2">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isReady ? 'bg-success' : 'bg-light-primary'
                          }`}
                          style={{width: `${pct}%`}}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Próxima Prova (Desktop) */}
          {nextExam && nextExamBadge && (
            <section aria-labelledby="proxima-prova-heading-desktop" className="hidden md:flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="proxima-prova-heading-desktop"
                  className="font-headline font-title-md text-light-on-surface"
                >
                  Próxima prova
                </h2>
                <button
                  type="button"
                  onClick={onNavigateToCalendario}
                  className="font-label-md text-light-primary hover:underline cursor-pointer"
                >
                  Ver calendário
                </button>
              </div>

              <button
                type="button"
                onClick={onNavigateToCalendario}
                className="w-full text-left rounded-lg bg-light-surface-container-low border border-light-outline-variant p-4 flex items-center justify-between gap-3 hover:bg-light-surface-container transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-md bg-light-secondary-container text-light-on-secondary-container flex flex-col items-center justify-center shrink-0">
                    <span className="font-mono-sm font-bold leading-none tabular-nums">
                      {nextExamBadge.day}
                    </span>
                    <span className="font-label-sm uppercase leading-none">{nextExamBadge.month}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <h3 className="font-title-md text-light-on-surface truncate">
                      {nextExam.title.startsWith('Prova') ? nextExam.title : `Prova de ${nextExam.title}`}
                    </h3>
                    <p className="font-body-sm text-light-on-surface-variant truncate">
                      {formatCountdownLabel(nextExamDays)} • {nextExam.note}
                    </p>
                  </div>
                </div>
                <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant shrink-0" aria-hidden="true">
                  chevron_right
                </span>
              </button>
            </section>
          )}
        </div>

        {/* Lista de Estudos de Hoje */}
        <section aria-labelledby="estudos-heading" className="md:col-span-7 md:order-1 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="estudos-heading" className="font-headline font-title-md text-light-on-surface">
              Cronograma de hoje
            </h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (showAddTask) {
                    resetTaskForm();
                  } else {
                    setShowAddTask(true);
                  }
                }}
                className="font-label-md text-light-primary hover:underline cursor-pointer whitespace-nowrap"
              >
                {showAddTask ? 'Fechar' : '+ Bloco hoje'}
              </button>
              <button
                type="button"
                onClick={() => onNavigateToMaterias(true)}
                className="font-label-md text-light-primary hover:underline cursor-pointer whitespace-nowrap"
              >
                + Nova matéria
              </button>
            </div>
          </div>

          {/* Filtros rápidos */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                {id: 'all', label: `Todos (${tasks.length})`},
                {id: 'pending', label: `Pendentes (${tasks.filter((t) => t.status === 'pending').length})`},
                {id: 'done', label: `Concluídos (${doneCount})`},
                {id: 'later', label: `Depois (${tasks.filter((t) => t.status === 'later').length})`},
              ] as {id: TaskFilter; label: string}[]
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`px-3 py-1 rounded-full font-label-sm transition-colors cursor-pointer ${
                  filter === chip.id
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {showAddTask && (
            <form
              onSubmit={handleTaskFormSubmit}
              className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-3 animate-pop-in"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-title-md text-light-on-surface">
                  {editingTaskId ? 'Editar bloco de estudo' : 'Novo bloco de estudo'}
                </h3>
                <button
                  type="button"
                  onClick={resetTaskForm}
                  aria-label="Fechar formulário"
                  className="text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="today-task-title" className="font-label-md text-light-on-surface">
                    Matéria ou foco
                  </label>
                  <input
                    id="today-task-title"
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Ex: Química Orgânica"
                    className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body-md text-light-on-surface"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="today-task-desc" className="font-label-md text-light-on-surface">
                    Descrição
                  </label>
                  <input
                    id="today-task-desc"
                    type="text"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Ex: Exercícios de isomeria"
                    className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body-md text-light-on-surface"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="today-task-subject" className="font-label-md text-light-on-surface">
                    Vincular matéria
                  </label>
                  <select
                    id="today-task-subject"
                    value={newSubjectId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setNewSubjectId(id);
                      const subj = subjectById.get(id);
                      if (subj && !newTitle.trim()) {
                        setNewTitle(subj.name);
                      }
                    }}
                    className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body-md text-light-on-surface"
                  >
                    <option value="">Sem vínculo específico</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="today-task-priority" className="font-label-md text-light-on-surface">
                    Prioridade
                  </label>
                  <select
                    id="today-task-priority"
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                    className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body-md text-light-on-surface"
                  >
                    <option value="high">Alta prioridade</option>
                    <option value="medium">Média prioridade</option>
                    <option value="low">Normal</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="today-task-time" className="font-label-md text-light-on-surface">
                    Horário
                  </label>
                  <input
                    id="today-task-time"
                    type="time"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono-sm text-light-on-surface"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="today-task-dur" className="font-label-md text-light-on-surface">
                    Duração (min)
                  </label>
                  <input
                    id="today-task-dur"
                    type="number"
                    min={10}
                    max={300}
                    step={5}
                    value={newDuration}
                    onChange={(e) => setNewDuration(e.target.value)}
                    className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono-sm text-light-on-surface"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-md bg-light-primary text-light-on-primary font-label-lg hover:bg-light-primary-container transition-colors cursor-pointer"
              >
                {editingTaskId ? 'Salvar alterações' : 'Adicionar ao cronograma'}
              </button>
            </form>
          )}

          <div className="flex flex-col gap-3">
            {filteredTasks.length === 0 ? (
              <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-6 text-center flex flex-col items-center gap-2">
                <span className="material-symbols-outlined text-[28px] text-light-on-surface-variant">
                  event_available
                </span>
                <p className="font-title-md text-light-on-surface">
                  {tasks.length === 0
                    ? 'Nenhum bloco agendado para hoje'
                    : 'Nenhum bloco neste filtro'}
                </p>
                <p className="font-body-sm text-light-on-surface-variant">
                  {tasks.length === 0
                    ? 'Clique em "+ Bloco hoje" para planejar sua próxima sessão de estudos.'
                    : 'Alterne os filtros acima para visualizar outros blocos.'}
                </p>
              </div>
            ) : (
              filteredTasks.map((task) => {
                const isPending = task.status === 'pending';
                const linkedSubject = task.subjectId ? subjectById.get(task.subjectId) : undefined;
                const subjectStyle = linkedSubject
                  ? getSubjectColorStyle(linkedSubject.color)
                  : null;
                const priorityMeta = PRIORITY_META[task.priority ?? 'medium'];
                const estXp = 30 + Math.floor(task.durationMinutes / 2);
                const isFocusingThis = activeFocusTaskId === task.id;

                return (
                  <article
                    key={task.id}
                    className={`rounded-lg bg-light-surface-container-lowest border p-4 flex flex-col gap-3 group transition-colors ${
                      isFocusingThis
                        ? 'border-light-primary ring-1 ring-light-primary/40'
                        : 'border-light-outline-variant'
                    }`}
                  >
                    <header className="flex items-start justify-between gap-2">
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {linkedSubject && subjectStyle && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${subjectStyle.badge}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${subjectStyle.dot}`} />
                              {linkedSubject.name}
                            </span>
                          )}
                          {task.priority === 'high' && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${priorityMeta.cls}`}
                            >
                              Prioridade {priorityMeta.label}
                            </span>
                          )}
                          <span className="font-mono text-[11px] text-light-on-surface-variant">
                            {task.durationMinutes} min • +{estXp} XP
                          </span>
                        </div>
                        <h3 className="font-title-md text-light-on-surface">{task.title}</h3>
                        <p className="font-body-sm text-light-on-surface-variant">
                          {task.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`font-mono-sm tabular-nums mr-1 ${
                            isPending ? 'text-light-primary font-semibold' : 'text-light-on-surface-variant'
                          }`}
                        >
                          {task.time}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenEditTask(task)}
                          aria-label={`Editar ${task.title}`}
                          className="p-1 rounded-md text-light-on-surface-variant/70 hover:text-light-primary hover:bg-light-surface-container-low cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                            edit
                          </span>
                        </button>
                        {tasks.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            aria-label={`Remover ${task.title}`}
                            className="p-1 rounded-md text-light-on-surface-variant/70 hover:text-light-error hover:bg-light-surface-container-low cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        )}
                      </div>
                    </header>

                    <footer className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusButton
                          active={task.status === 'done'}
                          variant="done"
                          icon="check_circle"
                          label="Concluído"
                          onClick={() => onUpdateTaskStatus(task.id, 'done')}
                        />
                        <StatusButton
                          active={task.status === 'pending'}
                          variant="pending"
                          icon="schedule"
                          label="Preciso concluir"
                          onClick={() => onUpdateTaskStatus(task.id, 'pending')}
                        />
                        <StatusButton
                          active={task.status === 'later'}
                          variant="later"
                          icon="bookmark"
                          label="Ver mais tarde"
                          onClick={() => onUpdateTaskStatus(task.id, 'later')}
                        />
                      </div>

                      {task.status !== 'done' && (
                        <button
                          type="button"
                          onClick={() => onStartFocus(task)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label-sm hover:opacity-90 cursor-pointer whitespace-nowrap"
                        >
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            play_circle
                          </span>
                          <span>{isFocusingThis ? 'Focando...' : 'Focar'}</span>
                        </button>
                      )}
                    </footer>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Próxima Prova (Mobile position) */}
      {nextExam && nextExamBadge && (
        <section aria-labelledby="proxima-prova-heading" className="md:hidden flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 id="proxima-prova-heading" className="font-headline font-title-md text-light-on-surface">
              Próxima prova
            </h2>
            <button
              type="button"
              onClick={onNavigateToCalendario}
              className="font-label-md text-light-primary hover:underline cursor-pointer"
            >
              Ver calendário
            </button>
          </div>

          <button
            type="button"
            onClick={onNavigateToCalendario}
            className="w-full text-left rounded-lg bg-light-surface-container-low border border-light-outline-variant p-4 flex items-center justify-between gap-3 hover:bg-light-surface-container transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-md bg-light-secondary-container text-light-on-secondary-container flex flex-col items-center justify-center shrink-0">
                <span className="font-mono-sm font-bold leading-none tabular-nums">
                  {nextExamBadge.day}
                </span>
                <span className="font-label-sm uppercase leading-none">{nextExamBadge.month}</span>
              </div>
              <div className="flex flex-col gap-0.5 min-w-0">
                <h3 className="font-title-md text-light-on-surface truncate">
                  {nextExam.title.startsWith('Prova') ? nextExam.title : `Prova de ${nextExam.title}`}
                </h3>
                <p className="font-body-sm text-light-on-surface-variant truncate">
                  {formatCountdownLabel(nextExamDays)} • {nextExam.note}
                </p>
              </div>
            </div>
            <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant shrink-0" aria-hidden="true">
              chevron_right
            </span>
          </button>
        </section>
      )}
    </div>
  );
};

interface StatusButtonProps {
  active: boolean;
  variant: StudyStatus;
  icon: string;
  label: string;
  onClick: () => void;
}

const StatusButton: React.FC<StatusButtonProps> = ({active, variant, icon, label, onClick}) => {
  const activeStyle =
    variant === 'done'
      ? 'bg-success-container text-on-success-container border-transparent'
      : variant === 'pending'
      ? 'bg-warning-container text-on-warning-container border-transparent'
      : 'bg-info-container text-on-info-container border-transparent';

  const inactiveStyle =
    'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border font-label-md transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
        active ? activeStyle : inactiveStyle
      }`}
    >
      {active && (
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{label}</span>
    </button>
  );
};
