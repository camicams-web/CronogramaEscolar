import React from 'react';
import {FocusSessionState} from '../types/study';
import {formatClockTimer} from '../utils/dates';

interface FocusTimerWidgetProps {
  session: FocusSessionState;
  expanded: boolean;
  onToggleExpand: () => void;
  onToggleRun: () => void;
  onReset: () => void;
  onCompleteEarly: () => void;
  onSwitchMode: (mode: 'focus' | 'break') => void;
  onClose: () => void;
}

export const FocusTimerWidget: React.FC<FocusTimerWidgetProps> = ({
  session,
  expanded,
  onToggleExpand,
  onToggleRun,
  onReset,
  onCompleteEarly,
  onSwitchMode,
  onClose,
}) => {
  const progress =
    session.totalSeconds > 0
      ? Math.min(1, Math.max(0, 1 - session.remainingSeconds / session.totalSeconds))
      : 0;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);
  const isBreak = session.mode === 'break';

  if (!expanded) {
    return (
      <div className="fixed bottom-16 md:bottom-6 right-3 md:right-6 z-40 animate-pop-in">
        <div className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-lg px-3.5 py-2.5 flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleExpand}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                session.isRunning ? 'bg-success animate-pulse' : 'bg-warning'
              }`}
            />
            <div className="flex flex-col">
              <span className="font-mono-sm font-bold text-light-on-surface tabular-nums">
                {formatClockTimer(session.remainingSeconds)}
              </span>
              <span className="font-label-sm text-light-on-surface-variant max-w-[130px] truncate">
                {isBreak ? 'Pausa' : session.taskTitle}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onToggleRun}
            aria-label={session.isRunning ? 'Pausar foco' : 'Retomar foco'}
            className="w-8 h-8 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center cursor-pointer hover:bg-light-primary-container transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">
              {session.isRunning ? 'pause' : 'play_arrow'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            aria-label="Expandir cronômetro"
            className="p-1 rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">open_in_full</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="focus-dialog-title"
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-5 shadow-xl animate-pop-in">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-full font-label-sm ${
                isBreak
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-light-secondary-container text-light-on-secondary-container'
              }`}
            >
              {isBreak ? 'Intervalo Curto' : 'Modo Foco • +25 XP'}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleExpand}
              title="Minimizar para barra flutuante"
              aria-label="Minimizar cronômetro"
              className="p-1.5 rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
            >
              <span className="material-symbols-outlined text-[19px]">close_fullscreen</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Encerrar cronômetro"
              aria-label="Fechar cronômetro"
              className="p-1.5 rounded-md text-light-on-surface-variant hover:text-light-error hover:bg-light-surface-container-low cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        <div className="text-center flex flex-col gap-1">
          <h2 id="focus-dialog-title" className="font-title-lg text-light-on-surface truncate">
            {isBreak ? 'Respire e descanse a mente' : session.taskTitle}
          </h2>
          <p className="font-body-sm text-light-on-surface-variant">
            {isBreak
              ? 'Aproveite a pausa para hidratar-se antes do próximo ciclo.'
              : 'Mantenha o foco até o fim para registrar os minutos e ganhar bônus de XP.'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
          <button
            type="button"
            onClick={() => onSwitchMode('focus')}
            className={`py-1.5 rounded-md font-label-md transition-colors cursor-pointer ${
              !isBreak
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Foco
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('break')}
            className={`py-1.5 rounded-md font-label-md transition-colors cursor-pointer ${
              isBreak
                ? 'bg-success text-on-success'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Pausa
          </button>
        </div>

        {/* Circular SVG Ring */}
        <div className="relative flex items-center justify-center py-2">
          <svg className="w-40 h-40 -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              strokeWidth="8"
              className="stroke-light-surface-container-high"
            />
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className={`transition-all duration-500 ${
                isBreak ? 'stroke-success' : 'stroke-light-primary'
              }`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-3xl font-bold text-light-on-surface tabular-nums">
              {formatClockTimer(session.remainingSeconds)}
            </span>
            <span className="font-label-sm text-light-on-surface-variant mt-0.5">
              {session.isRunning ? 'Em andamento' : 'Pausado'}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onReset}
            aria-label="Reiniciar tempo"
            className="w-11 h-11 rounded-full border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">replay</span>
          </button>

          <button
            type="button"
            onClick={onToggleRun}
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-full font-label-lg transition-colors cursor-pointer ${
              isBreak
                ? 'bg-success text-on-success hover:opacity-90'
                : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
            }`}
          >
            <span className="material-symbols-outlined text-[22px]">
              {session.isRunning ? 'pause' : 'play_arrow'}
            </span>
            <span>{session.isRunning ? 'Pausar' : 'Iniciar'}</span>
          </button>

          {!isBreak && (
            <button
              type="button"
              onClick={onCompleteEarly}
              title="Concluir ciclo agora e registrar XP"
              aria-label="Concluir ciclo"
              className="w-11 h-11 rounded-full bg-success-container text-on-success-container hover:opacity-90 flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">check</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
