import React, {useMemo, useState} from 'react';
import {Exam, ExamType, Subject} from '../types/study';
import {
  addDaysIso,
  formatCountdownLabel,
  formatExamBadgeDate,
  getDaysUntil,
  getMonthLabel,
  getTodayIso,
} from '../utils/dates';
import {getSubjectColorStyle} from '../utils/gamification';

interface CalendarioViewProps {
  exams: Exam[];
  subjects: Subject[];
  onAddExam: (exam: Omit<Exam, 'id'>) => void;
  onEditExam: (examId: string, updates: Partial<Omit<Exam, 'id'>>) => void;
  onToggleExamReminder: (examId: string) => void;
  onDeleteExam: (examId: string) => void;
  onNotify: (msg: string) => void;
}

const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  prova: 'Prova',
  simulado: 'Simulado',
  trabalho: 'Trabalho',
  vestibular: 'Vestibular',
};

export const CalendarioView: React.FC<CalendarioViewProps> = ({
  exams,
  subjects,
  onAddExam,
  onEditExam,
  onToggleExamReminder,
  onDeleteExam,
  onNotify,
}) => {
  const todayIso = getTodayIso();
  const todayDate = new Date(`${todayIso}T12:00:00`);

  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(addDaysIso(todayIso, 7));
  const [examTime, setExamTime] = useState('09:00');
  const [examNote, setExamNote] = useState('Lembrete por e-mail ativo');
  const [examEmailReminder, setExamEmailReminder] = useState(true);
  const [examSubjectId, setExamSubjectId] = useState<string>('');
  const [examType, setExamType] = useState<ExamType>('prova');

  const subjectById = useMemo(() => {
    const map = new Map<string, Subject>();
    subjects.forEach((s) => map.set(s.id, s));
    return map;
  }, [subjects]);

  const sortedExams = useMemo(() => {
    return [...exams].sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  }, [exams]);

  const examDatesSet = useMemo(() => {
    return new Set(exams.map((e) => e.date));
  }, [exams]);

  const calendarCells = useMemo(() => {
    const firstDayWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells: {day: number; iso: string; inCurrentMonth: boolean}[] = [];

    for (let i = firstDayWeekday - 1; i >= 0; i--) {
      const dayNum = prevMonthDays - i;
      const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
      const iso = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(
        2,
        '0'
      )}`;
      cells.push({day: dayNum, iso, inCurrentMonth: false});
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(
        2,
        '0'
      )}`;
      cells.push({day: d, iso, inCurrentMonth: true});
    }

    const remainder = cells.length % 7;
    if (remainder !== 0) {
      const needed = 7 - remainder;
      const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
      for (let d = 1; d <= needed; d++) {
        const iso = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(d).padStart(
          2,
          '0'
        )}`;
        cells.push({day: d, iso, inCurrentMonth: false});
      }
    }

    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
    setSelectedDate(null);
  };

  const handleDayClick = (iso: string) => {
    if (selectedDate === iso) {
      setSelectedDate(null);
      return;
    }
    setSelectedDate(iso);
    if (!examDatesSet.has(iso)) {
      setExamDate(iso);
    }
  };

  const resetForm = () => {
    setEditingExamId(null);
    setExamTitle('');
    setExamDate(addDaysIso(todayIso, 7));
    setExamTime('09:00');
    setExamNote('Lembrete por e-mail ativo');
    setExamEmailReminder(true);
    setExamSubjectId('');
    setExamType('prova');
    setShowScheduleForm(false);
  };

  const handleOpenEdit = (exam: Exam) => {
    setEditingExamId(exam.id);
    setExamTitle(exam.title);
    setExamDate(exam.date);
    setExamTime(exam.time);
    setExamNote(exam.note);
    setExamEmailReminder(exam.emailReminder);
    setExamSubjectId(exam.subjectId ?? '');
    setExamType(exam.type ?? 'prova');
    setShowScheduleForm(true);
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim() || !examDate) return;
    const payload = {
      title: examTitle.trim(),
      date: examDate,
      time: examTime || '08:00',
      note:
        examNote.trim() ||
        (examEmailReminder ? 'Lembrete por e-mail ativo' : 'Prova agendada'),
      emailReminder: examEmailReminder,
      subjectId: examSubjectId || undefined,
      type: examType,
    };

    if (editingExamId) {
      onEditExam(editingExamId, payload);
      onNotify(`Avaliação "${examTitle.trim()}" atualizada.`);
    } else {
      onAddExam(payload);
      onNotify(`Avaliação "${examTitle.trim()}" agendada (+10 XP).`);
    }

    resetForm();
    setSelectedDate(null);
  };

  const displayedExams = selectedDate
    ? sortedExams.filter((e) => e.date === selectedDate)
    : sortedExams;

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Cabeçalho da Tela */}
      <section className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-display-lg-mobile md:text-3xl text-light-on-surface">Calendário</h1>
          <p className="font-body-sm text-light-on-surface-variant">
            {exams.length} {exams.length === 1 ? 'avaliação agendada' : 'avaliações agendadas'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (showScheduleForm) {
              resetForm();
            } else {
              setShowScheduleForm(true);
            }
          }}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-light-primary text-light-on-primary font-label-md hover:bg-light-primary-container transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {showScheduleForm ? 'close' : 'add'}
          </span>
          <span>{showScheduleForm ? 'Cancelar' : 'Agendar prova'}</span>
        </button>
      </section>

      {/* Formulário de Agendar / Editar Prova */}
      {showScheduleForm && (
        <form
          onSubmit={handleScheduleSubmit}
          className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-3 animate-pop-in"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-title-md text-light-on-surface">
              {editingExamId ? 'Editar avaliação' : 'Agendar nova avaliação'}
            </h2>
            <button
              type="button"
              onClick={resetForm}
              aria-label="Fechar formulário"
              className="text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="exam-title" className="font-label-md text-light-on-surface">
                Matéria ou título da prova
              </label>
              <input
                id="exam-title"
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="Ex: Química • Estequiometria"
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body-md text-light-on-surface"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label htmlFor="exam-type" className="font-label-md text-light-on-surface">
                  Tipo
                </label>
                <select
                  id="exam-type"
                  value={examType}
                  onChange={(e) => setExamType(e.target.value as ExamType)}
                  className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-2 font-body-md text-light-on-surface"
                >
                  <option value="prova">Prova</option>
                  <option value="simulado">Simulado</option>
                  <option value="trabalho">Trabalho</option>
                  <option value="vestibular">Vestibular</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="exam-subject" className="font-label-md text-light-on-surface">
                  Matéria vinculada
                </label>
                <select
                  id="exam-subject"
                  value={examSubjectId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setExamSubjectId(id);
                    const subj = subjectById.get(id);
                    if (subj && !examTitle.trim()) {
                      setExamTitle(subj.name);
                    }
                  }}
                  className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-2 font-body-md text-light-on-surface"
                >
                  <option value="">Geral</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label htmlFor="exam-date" className="font-label-md text-light-on-surface">
                  Data
                </label>
                <input
                  id="exam-date"
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-2 font-mono-sm text-light-on-surface"
                  required
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="exam-time" className="font-label-md text-light-on-surface">
                  Horário
                </label>
                <input
                  id="exam-time"
                  type="time"
                  value={examTime}
                  onChange={(e) => setExamTime(e.target.value)}
                  className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-2 font-mono-sm text-light-on-surface"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="exam-note" className="font-label-md text-light-on-surface">
                Lembrete / Observação
              </label>
              <input
                id="exam-note"
                type="text"
                value={examNote}
                onChange={(e) => setExamNote(e.target.value)}
                placeholder="Ex: Lembrete por e-mail ativo"
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body-md text-light-on-surface"
              />
            </div>

            <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer font-body-md text-light-on-surface">
                <input
                  type="checkbox"
                  checked={examEmailReminder}
                  onChange={(e) => setExamEmailReminder(e.target.checked)}
                  className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                />
                <span>Enviar lembrete por e-mail</span>
              </label>

              <button
                type="submit"
                className="w-full md:w-auto px-5 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label-lg hover:bg-light-primary-container transition-colors cursor-pointer"
              >
                {editingExamId ? 'Salvar alterações' : 'Salvar prova'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 items-start">
        {/* Grade Mensal */}
        <section className="md:col-span-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-3">
          <header className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Mês anterior"
                className="p-1 rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              </button>
              <h2 className="font-title-lg text-light-on-surface">{getMonthLabel(viewYear, viewMonth)}</h2>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Próximo mês"
                className="p-1 rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleJumpToday}
                className="font-label-sm text-light-primary hover:underline cursor-pointer"
              >
                Hoje
              </button>
              <span className="inline-flex items-center gap-1 font-label-sm text-light-on-surface-variant">
                <span className="w-2 h-2 rounded-full bg-light-tertiary" />
                Prova
              </span>
            </div>
          </header>

          <div className="grid grid-cols-7 gap-1 text-center font-label-sm text-light-on-surface-variant">
            <span>D</span>
            <span>S</span>
            <span>T</span>
            <span>Q</span>
            <span>Q</span>
            <span>S</span>
            <span>S</span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center font-mono-sm tabular-nums">
            {calendarCells.map((cell) => {
              const isToday = cell.iso === todayIso;
              const hasExam = examDatesSet.has(cell.iso);
              const isSelected = selectedDate === cell.iso;

              let cellStyle = 'text-light-on-surface hover:bg-light-surface-container-low rounded-sm';
              if (!cell.inCurrentMonth) {
                cellStyle = 'text-light-on-surface-variant/60 hover:bg-light-surface-container-low rounded-sm';
              }
              if (hasExam) {
                cellStyle =
                  'rounded-full bg-light-tertiary-container text-light-on-tertiary-container font-bold';
              }
              if (isToday) {
                cellStyle = 'rounded-full bg-light-primary text-light-on-primary font-bold';
              }

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => handleDayClick(cell.iso)}
                  aria-label={`Dia ${cell.day}${hasExam ? ' (com prova)' : ''}${isToday ? ' (hoje)' : ''}`}
                  className={`py-2 transition-colors cursor-pointer ${cellStyle} ${
                    isSelected ? 'ring-2 ring-light-primary ring-offset-1' : ''
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
        </section>

        {/* Lista de Provas Agendadas */}
        <section aria-labelledby="provas-heading" className="md:col-span-6 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="provas-heading" className="font-headline font-title-md text-light-on-surface">
              {selectedDate
                ? `Provas em ${selectedDate.split('-').reverse().join('/')}`
                : 'Próximas avaliações'}
            </h2>
            {selectedDate && (
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="font-label-md text-light-primary hover:underline cursor-pointer"
              >
                Mostrar todas
              </button>
            )}
          </div>

          {displayedExams.length === 0 ? (
            <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-5 flex flex-col items-center gap-2 text-center">
              <p className="font-body-md text-light-on-surface">Nenhuma avaliação nesta data.</p>
              <button
                type="button"
                onClick={() => {
                  if (selectedDate) setExamDate(selectedDate);
                  setShowScheduleForm(true);
                }}
                className="px-3.5 py-1.5 rounded-md bg-light-primary text-light-on-primary font-label-md cursor-pointer"
              >
                Agendar nesta data
              </button>
            </div>
          ) : (
            displayedExams.map((exam) => {
              const badge = formatExamBadgeDate(exam.date);
              const daysUntil = getDaysUntil(exam.date);
              const isSoon = daysUntil >= 0 && daysUntil <= 5;
              const linkedSubject = exam.subjectId ? subjectById.get(exam.subjectId) : undefined;
              const readinessPct =
                linkedSubject && linkedSubject.topics.length > 0
                  ? Math.round(
                      (linkedSubject.topics.filter((t) => t.status === 'done').length /
                        linkedSubject.topics.length) *
                        100
                    )
                  : null;
              const subjectColor = linkedSubject ? getSubjectColorStyle(linkedSubject.color) : null;

              return (
                <article
                  key={exam.id}
                  className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-md bg-light-tertiary-container text-light-on-tertiary-container flex flex-col items-center justify-center shrink-0">
                        <span className="font-mono-sm font-bold leading-none tabular-nums">
                          {badge.day}
                        </span>
                        <span className="font-label-sm uppercase leading-none">{badge.month}</span>
                      </div>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded bg-light-surface-container text-[10px] font-semibold text-light-on-surface-variant">
                            {EXAM_TYPE_LABELS[exam.type ?? 'prova']}
                          </span>
                          {linkedSubject && subjectColor && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${subjectColor.badge}`}
                            >
                              {linkedSubject.name}
                            </span>
                          )}
                        </div>
                        <h3 className="font-title-md text-light-on-surface truncate">{exam.title}</h3>
                        <p className="font-body-sm text-light-on-surface-variant truncate">
                          {exam.time} • {exam.note}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onToggleExamReminder(exam.id);
                          onNotify(
                            exam.emailReminder
                              ? 'Lembrete por e-mail desativado para esta prova.'
                              : 'Lembrete por e-mail ativado para esta prova.'
                          );
                        }}
                        title={
                          exam.emailReminder
                            ? 'Lembrete por e-mail ativo'
                            : 'Ativar lembrete por e-mail'
                        }
                        aria-label="Alternar lembrete por e-mail"
                        className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                          exam.emailReminder
                            ? 'text-light-primary bg-light-secondary-container/60'
                            : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          {exam.emailReminder ? 'notifications_active' : 'notifications_off'}
                        </span>
                      </button>

                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full font-label-sm tabular-nums whitespace-nowrap ${
                          isSoon
                            ? 'bg-warning-container text-on-warning-container'
                            : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant'
                        }`}
                      >
                        {formatCountdownLabel(daysUntil)}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleOpenEdit(exam)}
                        aria-label={`Editar prova ${exam.title}`}
                        className="p-1 text-light-on-surface-variant/70 hover:text-light-primary cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          edit
                        </span>
                      </button>

                      {exams.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteExam(exam.id);
                            onNotify(`Prova "${exam.title}" removida.`);
                          }}
                          aria-label={`Remover prova ${exam.title}`}
                          className="p-1 text-light-on-surface-variant/60 hover:text-light-error transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {readinessPct !== null && (
                    <div className="pt-2 border-t border-light-outline-variant/60 flex items-center justify-between gap-3">
                      <span className="font-label-sm text-light-on-surface-variant">
                        Preparação em {linkedSubject?.name}
                      </span>
                      <div className="flex items-center gap-2 flex-1 max-w-[160px]">
                        <div className="flex-1 h-1.5 rounded-full bg-light-surface-container-high overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              readinessPct >= 80 ? 'bg-success' : 'bg-light-primary'
                            }`}
                            style={{width: `${readinessPct}%`}}
                          />
                        </div>
                        <span className="font-mono text-[11px] font-semibold text-light-on-surface tabular-nums">
                          {readinessPct}%
                        </span>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
};
