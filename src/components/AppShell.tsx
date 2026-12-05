import React, {useEffect, useState} from 'react';
import {AppTab} from '../types/study';
import {formatHeaderDatePt} from '../utils/dates';
import {getLevelInfo} from '../utils/gamification';

interface AppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onPrimaryAction?: () => void;
  primaryActionLabel?: string;
  xp: number;
  streak: number;
  darkMode: boolean;
  soundEnabled: boolean;
  onToggleDarkMode: () => void;
  onToggleSound: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: {id: AppTab; label: string; icon: string}[] = [
  {id: 'hoje', label: 'Hoje', icon: 'today'},
  {id: 'materias', label: 'Matérias', icon: 'menu_book'},
  {id: 'calendario', label: 'Calendário', icon: 'event'},
  {id: 'relatorio', label: 'Relatório', icon: 'bar_chart'},
  {id: 'conquistas', label: 'Conquistas', icon: 'emoji_events'},
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  onPrimaryAction,
  primaryActionLabel,
  xp,
  streak,
  darkMode,
  soundEnabled,
  onToggleDarkMode,
  onToggleSound,
  children,
}) => {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [offlineModeOverride, setOfflineModeOverride] = useState<boolean>(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const showOfflineBadge = !isOnline || offlineModeOverride;
  const levelInfo = getLevelInfo(xp);
  const todayLabel = formatHeaderDatePt();

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex flex-col transition-colors duration-200">
      {/* Mobile Header */}
      <header className="md:hidden sticky top-0 z-20 bg-light-surface/95 backdrop-blur-sm border-b border-light-outline-variant px-4 py-2.5 flex items-center justify-between gap-2 max-w-[430px] w-full mx-auto">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-md bg-light-primary flex items-center justify-center text-light-on-primary shrink-0">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              calendar_clock
            </span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-title-md text-light-on-surface leading-tight truncate">
              Meu Cronograma
            </span>
            <span className="font-body-sm text-light-on-surface-variant capitalize">
              {todayLabel}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('conquistas')}
            title={`Nível ${levelInfo.level} • ${xp} XP`}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono-sm font-semibold cursor-pointer"
          >
            <span className="material-symbols-outlined text-[14px] text-warning" aria-hidden="true">
              local_fire_department
            </span>
            <span>{streak}d</span>
            <span className="opacity-50">•</span>
            <span>Nv.{levelInfo.level}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Ativar tema claro' : 'Ativar tema escuro'}
            className="w-8 h-8 rounded-full bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant cursor-pointer"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              {darkMode ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
        </div>
      </header>

      {/* Desktop Top Navigation Bar */}
      <header className="hidden md:block sticky top-0 z-30 bg-light-surface/95 backdrop-blur-sm border-b border-light-outline-variant">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectTab('hoje')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-light-primary rounded-md"
          >
            <span className="w-8 h-8 rounded-md bg-light-primary flex items-center justify-center text-light-on-primary shrink-0">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                calendar_clock
              </span>
            </span>
            <div className="flex flex-col">
              <span className="font-headline text-base font-bold tracking-tight text-light-on-surface leading-tight">
                Meu Cronograma
              </span>
              <span className="font-label-sm text-light-on-surface-variant capitalize leading-tight">
                {todayLabel}
              </span>
            </div>
          </button>

          <nav aria-label="Navegação principal desktop" className="flex items-center gap-5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? 'text-light-primary'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-[17px]"
                    style={isActive ? {fontVariationSettings: "'FILL' 1"} : undefined}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-light-primary rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSelectTab('conquistas')}
              title={`${levelInfo.title} • ${xp} XP (${levelInfo.xpToNext} XP para o próximo nível)`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono-sm hover:opacity-90 transition-opacity cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px] text-warning" aria-hidden="true">
                local_fire_department
              </span>
              <span className="font-semibold">{streak}d</span>
              <span className="opacity-40">|</span>
              <span className="font-semibold">Nv.{levelInfo.level}</span>
              <span className="text-[11px] opacity-80">({xp} XP)</span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              title={soundEnabled ? 'Silenciar efeitos sonoros' : 'Ativar efeitos sonoros'}
              aria-label={soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
              className="w-9 h-9 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {soundEnabled ? 'volume_up' : 'volume_off'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              title={darkMode ? 'Alternar para modo claro' : 'Alternar para modo escuro'}
              aria-label={darkMode ? 'Modo claro' : 'Modo escuro'}
              className="w-9 h-9 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {darkMode ? 'light_mode' : 'dark_mode'}
              </span>
            </button>

            {onPrimaryAction && primaryActionLabel ? (
              <button
                type="button"
                onClick={onPrimaryAction}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-light-primary text-light-on-primary font-label-md hover:bg-light-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  add
                </span>
                <span>{primaryActionLabel}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setOfflineModeOverride((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-info-container text-on-info-container font-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {showOfflineBadge ? 'offline_pin' : 'cloud_done'}
                </span>
                <span>{showOfflineBadge ? 'Offline' : 'Offline pronto'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[430px] md:max-w-5xl mx-auto px-4 md:px-6 pt-4 md:pt-8 pb-24 md:pb-12 flex flex-col gap-5 md:gap-6">
        {children}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navegação principal"
        className="md:hidden fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 bg-light-surface-container-lowest border-t border-light-outline-variant px-1.5 py-1.5 grid grid-cols-5 gap-1"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-md transition-colors cursor-pointer min-h-[44px] ${
                isActive
                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
              }`}
            >
              <span
                className="material-symbols-outlined text-[20px]"
                style={isActive ? {fontVariationSettings: "'FILL' 1"} : undefined}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="text-[10px] font-semibold leading-tight tracking-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
