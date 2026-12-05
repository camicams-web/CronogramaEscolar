import React, {useRef, useState} from 'react';
import {AppState, DailyStudyHour, ReportPreferences} from '../types/study';
import {formatDuration, getCurrentWeekRangeLabel} from '../utils/dates';
import {getLevelInfo, getSubjectColorStyle} from '../utils/gamification';
import {
  exportFullBackupJson,
  exportWeeklyReportCsv,
  parseFullBackupJson,
} from '../utils/storage';

interface RelatorioViewProps {
  state: AppState;
  onUpdatePreferences: (prefs: ReportPreferences) => void;
  onAdjustTodayMinutes: (deltaMinutes: number) => void;
  onRestoreBackup: (nextState: AppState) => void;
  onNotify: (msg: string) => void;
}

const WEEK_BASELINE = {
  done: 11,
  pending: 3,
  later: 1,
};

export const RelatorioView: React.FC<RelatorioViewProps> = ({
  state,
  onUpdatePreferences,
  onAdjustTodayMinutes,
  onRestoreBackup,
  onNotify,
}) => {
  const [selectedBar, setSelectedBar] = useState<DailyStudyHour | null>(null);
  const [editingEmail, setEditingEmail] = useState(false);
  const [emailInput, setEmailInput] = useState(state.preferences.emailAddress);
  const [editingProfile, setEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState(state.preferences.userName);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const totalWeeklyMinutes = state.weeklyMinutes.reduce((sum, d) => sum + d.minutes, 0);
  const maxMinutes = Math.max(
    state.preferences.dailyGoalMinutes,
    200,
    ...state.weeklyMinutes.map((d) => d.minutes)
  );

  const todayDone = state.tasks.filter((t) => t.status === 'done').length;
  const todayPending = state.tasks.filter((t) => t.status === 'pending').length;
  const todayLater = state.tasks.filter((t) => t.status === 'later').length;

  const totalDone = WEEK_BASELINE.done + todayDone;
  const totalPending = WEEK_BASELINE.pending + todayPending;
  const totalLater = WEEK_BASELINE.later + todayLater;
  const totalTasks = totalDone + totalPending + totalLater;

  const diffMinutes = totalWeeklyMinutes - 730;
  const diffFormatted =
    diffMinutes >= 0
      ? `+${Math.floor(diffMinutes / 60)}h${String(diffMinutes % 60).padStart(2, '0')} vs. anterior`
      : `-${Math.floor(Math.abs(diffMinutes) / 60)}h${String(Math.abs(diffMinutes) % 60).padStart(
          2,
          '0'
        )} vs. anterior`;

  const levelInfo = getLevelInfo(state.gamification.xp);

  const handleSaveEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    onUpdatePreferences({
      ...state.preferences,
      emailAddress: emailInput.trim(),
    });
    setEditingEmail(false);
    onNotify('E-mail do relatório semanal atualizado.');
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    onUpdatePreferences({
      ...state.preferences,
      userName: nameInput.trim(),
    });
    setEditingProfile(false);
    onNotify('Nome do estudante atualizado.');
  };

  const handleExportCsv = () => {
    exportWeeklyReportCsv(state);
    onNotify('Planilha semanal exportada (meu-cronograma-semanal.csv).');
  };

  const handleExportJson = () => {
    exportFullBackupJson(state);
    onNotify('Backup completo exportado (.json).');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const restored = parseFullBackupJson(text);
      if (!restored) {
        onNotify('Arquivo de backup inválido.');
        return;
      }
      onRestoreBackup(restored);
      onNotify('Backup restaurado com sucesso!');
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Título */}
      <section className="flex flex-col gap-1">
        <h1 className="font-display-lg-mobile md:text-3xl text-light-on-surface">Relatório semanal</h1>
        <p className="font-body-md text-light-on-surface-variant">
          {getCurrentWeekRangeLabel()} • {state.preferences.userName}
        </p>
      </section>

      {/* Métricas da Semana */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 items-stretch">
        <article className="h-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-1">
          <span className="font-label-md text-light-on-surface-variant">Tempo estudado</span>
          <span className="font-mono-lg text-light-primary tabular-nums">
            {formatDuration(totalWeeklyMinutes)}
          </span>
          <span className={`font-body-sm ${diffMinutes >= 0 ? 'text-success' : 'text-warning'}`}>
            {diffFormatted}
          </span>
        </article>

        <article className="h-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-1">
          <span className="font-label-md text-light-on-surface-variant">Concluídos</span>
          <span className="font-mono-lg text-light-on-surface tabular-nums">
            {totalDone} / {totalTasks}
          </span>
          <span className="font-body-sm text-light-on-surface-variant">
            {totalPending} pendentes • {totalLater} depois
          </span>
        </article>

        <article className="h-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-1">
          <span className="font-label-md text-light-on-surface-variant">Nível & XP</span>
          <span className="font-mono-lg text-light-on-surface tabular-nums">
            Nv. {levelInfo.level}
          </span>
          <span className="font-body-sm text-light-on-surface-variant">
            {state.gamification.xp} XP • {state.gamification.totalFocusSessions} ciclos foco
          </span>
        </article>

        <article className="h-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-1">
          <span className="font-label-md text-light-on-surface-variant">Ofensiva</span>
          <span className="font-mono-lg text-warning tabular-nums">
            {state.gamification.currentStreak} dias
          </span>
          <span className="font-body-sm text-light-on-surface-variant">
            Recorde: {state.gamification.bestStreak} dias
          </span>
        </article>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 items-start">
        {/* Gráfico de Barras Diário */}
        <section className="md:col-span-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-3">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-headline font-title-md text-light-on-surface">Horas por dia</h2>
            <span className="font-mono-sm text-light-on-surface-variant tabular-nums">
              Meta: {formatDuration(state.preferences.dailyGoalMinutes)}/dia
            </span>
          </header>

          <div className="grid grid-cols-6 gap-2 items-end h-36 pt-2">
            {state.weeklyMinutes.map((item) => {
              const heightPct = Math.max(12, Math.round((item.minutes / maxMinutes) * 100));
              const metGoal = item.minutes >= state.preferences.dailyGoalMinutes;
              const isSelected = selectedBar?.day === item.day;

              return (
                <button
                  key={item.day}
                  type="button"
                  onClick={() => setSelectedBar(isSelected ? null : item)}
                  aria-label={`${item.day}: ${formatDuration(item.minutes)}`}
                  className="flex flex-col items-center gap-1 h-full justify-end cursor-pointer group focus-visible:outline-2 focus-visible:outline-light-primary rounded-sm"
                >
                  <span className="font-mono text-[10px] text-light-on-surface-variant tabular-nums opacity-80 group-hover:opacity-100">
                    {formatDuration(item.minutes).replace(' ', '')}
                  </span>
                  <div
                    className={`w-full rounded-sm transition-all duration-200 ${
                      metGoal ? 'bg-light-primary' : 'bg-light-secondary-container'
                    } ${isSelected ? 'ring-2 ring-light-primary ring-offset-1' : ''}`}
                    style={{height: `${heightPct}%`}}
                  />
                  <span
                    className={`font-label-sm ${
                      item.isToday ? 'text-light-primary font-bold' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {item.day}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-light-outline-variant flex items-center justify-between gap-2">
            <span className="font-body-sm text-light-on-surface-variant">
              {selectedBar
                ? `${selectedBar.day}: ${formatDuration(selectedBar.minutes)}`
                : `Hoje: ${formatDuration(
                    state.weeklyMinutes.find((d) => d.isToday)?.minutes ?? 0
                  )}`}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onAdjustTodayMinutes(-15)}
                className="px-2.5 py-1 rounded-md border border-light-outline-variant font-mono-sm text-light-on-surface hover:bg-light-surface-container-low cursor-pointer"
              >
                -15m
              </button>
              <button
                type="button"
                onClick={() => {
                  onAdjustTodayMinutes(15);
                  onNotify('+15 min registrados no estudo de hoje.');
                }}
                className="px-2.5 py-1 rounded-md bg-light-secondary-container text-light-on-secondary-container font-mono-sm hover:bg-light-surface-variant cursor-pointer"
              >
                +15m hoje
              </button>
            </div>
          </div>

          {/* Progresso por Matéria */}
          <div className="pt-3 border-t border-light-outline-variant flex flex-col gap-2.5">
            <h3 className="font-title-md text-light-on-surface">Domínio por matéria</h3>
            {state.subjects.map((subject) => {
              const total = subject.topics.length;
              const done = subject.topics.filter((t) => t.status === 'done').length;
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              const colorStyle = getSubjectColorStyle(subject.color);

              return (
                <div key={subject.id} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-label-md text-light-on-surface flex items-center gap-1.5 truncate">
                      <span className={`w-2 h-2 rounded-full ${colorStyle.dot}`} />
                      {subject.name}
                    </span>
                    <span className="font-mono-sm text-light-on-surface-variant tabular-nums">
                      {done}/{total} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-light-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full ${colorStyle.bar}`}
                      style={{width: `${pct}%`}}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Preferências, Metas e Exportação */}
        <section className="md:col-span-6 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-4">
          <h2 className="font-headline font-title-md text-light-on-surface">
            Preferências & metas
          </h2>

          {/* Perfil & Meta diária */}
          <div className="flex flex-col gap-3 pb-3 border-b border-light-outline-variant">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="font-body-md text-light-on-surface">Estudante</span>
                <p className="font-body-sm text-light-on-surface-variant">
                  {state.preferences.userName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNameInput(state.preferences.userName);
                  setEditingProfile((v) => !v);
                }}
                className="font-label-sm text-light-primary hover:underline cursor-pointer"
              >
                {editingProfile ? 'Fechar' : 'Alterar nome'}
              </button>
            </div>

            {editingProfile && (
              <form onSubmit={handleSaveName} className="flex items-center gap-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="flex-1 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-body-sm text-light-on-surface"
                  required
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-md bg-light-primary text-light-on-primary font-label-sm cursor-pointer"
                >
                  Salvar
                </button>
              </form>
            )}

            <div className="flex items-center justify-between gap-2">
              <label htmlFor="daily-goal-select" className="font-body-md text-light-on-surface">
                Meta diária de estudo
              </label>
              <select
                id="daily-goal-select"
                value={state.preferences.dailyGoalMinutes}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdatePreferences({...state.preferences, dailyGoalMinutes: val});
                  onNotify(`Meta diária ajustada para ${formatDuration(val)}.`);
                }}
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-mono-sm text-light-on-surface"
              >
                <option value={60}>1h 00m</option>
                <option value={90}>1h 30m</option>
                <option value={120}>2h 00m</option>
                <option value={150}>2h 30m</option>
                <option value={180}>3h 00m</option>
                <option value={240}>4h 00m</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-2">
              <label htmlFor="pomo-select" className="font-body-md text-light-on-surface">
                Ciclo padrão do Modo Foco
              </label>
              <select
                id="pomo-select"
                value={state.preferences.pomodoroMinutes}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdatePreferences({...state.preferences, pomodoroMinutes: val});
                  onNotify(`Modo Foco padrão: ${val} min.`);
                }}
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-mono-sm text-light-on-surface"
              >
                <option value={25}>25 min (Pomodoro)</option>
                <option value={40}>40 min</option>
                <option value={50}>50 min (Deep Work)</option>
              </select>
            </div>
          </div>

          {/* Resumo por E-mail */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col min-w-0">
                <span className="font-body-md text-light-on-surface">Enviar resumo por e-mail</span>
                <span id="email-desc" className="font-body-sm text-light-on-surface-variant break-words">
                  Todo domingo às 19:00 para {state.preferences.emailAddress}
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={state.preferences.emailSummaryEnabled}
                aria-describedby="email-desc"
                onClick={() => {
                  const next = !state.preferences.emailSummaryEnabled;
                  onUpdatePreferences({
                    ...state.preferences,
                    emailSummaryEnabled: next,
                  });
                  onNotify(
                    next
                      ? 'Resumo semanal por e-mail ativado.'
                      : 'Resumo semanal por e-mail pausado.'
                  );
                }}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150 cursor-pointer ${
                  state.preferences.emailSummaryEnabled
                    ? 'bg-light-primary'
                    : 'bg-light-surface-container-highest border border-light-outline-variant'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full transition-transform duration-150 ${
                    state.preferences.emailSummaryEnabled
                      ? 'bg-light-on-primary translate-x-5'
                      : 'bg-light-on-surface-variant translate-x-0'
                  }`}
                />
              </button>
            </div>

            {editingEmail ? (
              <form onSubmit={handleSaveEmail} className="flex items-center gap-2 pt-1">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="flex-1 rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-body-sm text-light-on-surface"
                  required
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-md bg-light-primary text-light-on-primary font-label-sm cursor-pointer"
                >
                  Salvar
                </button>
                <button
                  type="button"
                  onClick={() => setEditingEmail(false)}
                  className="px-2 py-1.5 rounded-md font-label-sm text-light-on-surface-variant cursor-pointer"
                >
                  Cancelar
                </button>
              </form>
            ) : (
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setEmailInput(state.preferences.emailAddress);
                    setEditingEmail(true);
                  }}
                  className="font-label-sm text-light-primary hover:underline cursor-pointer"
                >
                  Alterar e-mail de recebimento
                </button>
              </div>
            )}
          </div>

          {/* Exportações & Backup */}
          <div className="border-t border-light-outline-variant pt-3 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="font-body-md text-light-on-surface">
                  Exportar planilha (.csv)
                </span>
                <span className="font-body-sm text-light-on-surface-variant">
                  Compatível com Excel e Google Planilhas
                </span>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-light-primary text-light-on-primary font-label-md hover:bg-light-primary-container transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  download
                </span>
                <span>CSV</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="font-body-md text-light-on-surface">Backup offline (.json)</span>
                <span className="font-body-sm text-light-on-surface-variant">
                  Salve ou restaure todos os dados e conquistas
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  ref={backupInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => backupInputRef.current?.click()}
                  className="px-3 py-2 rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-label-sm text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                >
                  Restaurar
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="px-3 py-2 rounded-md bg-light-secondary-container text-light-on-secondary-container font-label-sm hover:opacity-90 cursor-pointer"
                >
                  Salvar JSON
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
