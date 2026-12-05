import React, {useMemo, useState} from 'react';
import {GamificationState, QuestId} from '../types/study';
import {addDaysIso, getTodayIso, getWeekdayShortPt} from '../utils/dates';
import {
  ACHIEVEMENTS,
  DAILY_QUEST_DEFINITIONS,
  getLevelInfo,
} from '../utils/gamification';

interface ConquistasViewProps {
  userName: string;
  gamification: GamificationState;
  onClaimQuest: (questId: QuestId) => void;
  onBuyStreakFreeze: () => void;
  onResetDemoData: () => void;
}

type BadgeFilter = 'all' | 'unlocked' | 'locked';

const CATEGORY_LABEL: Record<string, string> = {
  foco: 'Foco',
  consistencia: 'Consistência',
  dominio: 'Domínio',
  organizacao: 'Organização',
};

export const ConquistasView: React.FC<ConquistasViewProps> = ({
  userName,
  gamification,
  onClaimQuest,
  onBuyStreakFreeze,
  onResetDemoData,
}) => {
  const [badgeFilter, setBadgeFilter] = useState<BadgeFilter>('all');
  const [confirmReset, setConfirmReset] = useState(false);

  const levelInfo = getLevelInfo(gamification.xp);
  const unlockedCount = Object.keys(gamification.unlockedAchievements).length;
  const todayIso = getTodayIso();

  const last7Days = useMemo(() => {
    return [-6, -5, -4, -3, -2, -1, 0].map((offset) => {
      const iso = addDaysIso(todayIso, offset);
      return {
        iso,
        label: getWeekdayShortPt(iso),
        active: gamification.activeDays.includes(iso),
        isToday: offset === 0,
      };
    });
  }, [todayIso, gamification.activeDays]);

  const filteredAchievements = useMemo(() => {
    return ACHIEVEMENTS.filter((ach) => {
      const isUnlocked = Boolean(gamification.unlockedAchievements[ach.id]);
      if (badgeFilter === 'unlocked') return isUnlocked;
      if (badgeFilter === 'locked') return !isUnlocked;
      return true;
    });
  }, [badgeFilter, gamification.unlockedAchievements]);

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Cabeçalho */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="font-display-lg-mobile md:text-3xl text-light-on-surface">
            Conquistas & Progresso
          </h1>
          <p className="font-body-md text-light-on-surface-variant">
            Jornada acadêmica de {userName} • {unlockedCount} de {ACHIEVEMENTS.length} medalhas
          </p>
        </div>
      </section>

      {/* Hero Card: Nível, XP e Ofensiva */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <article className="md:col-span-7 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-xl bg-light-primary text-light-on-primary flex flex-col items-center justify-center shrink-0 shadow-sm">
                <span className="text-[10px] font-semibold uppercase tracking-wider opacity-85">
                  Nível
                </span>
                <span className="font-mono text-2xl font-bold leading-none">
                  {levelInfo.level}
                </span>
              </div>
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label-sm">
                  Patente: {levelInfo.title}
                </span>
                <h2 className="font-title-lg text-light-on-surface mt-1 tabular-nums">
                  {gamification.xp} XP totais
                </h2>
              </div>
            </div>

            <div className="text-right hidden sm:block">
              <span className="font-mono-sm text-light-primary font-semibold tabular-nums">
                Faltam {levelInfo.xpToNext} XP
              </span>
              <p className="font-body-sm text-light-on-surface-variant">
                para o Nível {levelInfo.level + 1}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="w-full h-3 rounded-full bg-light-surface-container-high overflow-hidden">
              <div
                className="h-full bg-light-primary rounded-full transition-all duration-300"
                style={{width: `${levelInfo.progressPct}%`}}
              />
            </div>
            <div className="flex items-center justify-between font-mono text-[11px] text-light-on-surface-variant tabular-nums">
              <span>{levelInfo.xpInLevel} XP no nível</span>
              <span>{levelInfo.xpNeededForLevel} XP</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-light-outline-variant">
            <div>
              <span className="font-label-sm text-light-on-surface-variant">Blocos feitos</span>
              <p className="font-mono-lg text-light-on-surface tabular-nums">
                {gamification.totalTasksCompleted}
              </p>
            </div>
            <div>
              <span className="font-label-sm text-light-on-surface-variant">Ciclos Foco</span>
              <p className="font-mono-lg text-light-on-surface tabular-nums">
                {gamification.totalFocusSessions}
              </p>
            </div>
            <div>
              <span className="font-label-sm text-light-on-surface-variant">Foco total</span>
              <p className="font-mono-lg text-light-on-surface tabular-nums">
                {gamification.totalFocusMinutes}m
              </p>
            </div>
          </div>
        </article>

        {/* Ofensiva e Escudo */}
        <article className="md:col-span-5 rounded-xl bg-light-surface-container-low border border-light-outline-variant p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[26px]">
                  local_fire_department
                </span>
              </div>
              <div>
                <h2 className="font-title-lg text-light-on-surface tabular-nums">
                  {gamification.currentStreak}{' '}
                  {gamification.currentStreak === 1 ? 'dia seguido' : 'dias seguidos'}
                </h2>
                <p className="font-body-sm text-light-on-surface-variant">
                  Recorde pessoal: {gamification.bestStreak} dias
                </p>
              </div>
            </div>
          </div>

          {/* Mini calendário dos últimos 7 dias */}
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {last7Days.map((d) => (
              <div key={d.iso} className="flex flex-col items-center gap-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center border ${
                    d.active
                      ? 'bg-warning-container text-on-warning-container border-warning/40'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant/50 border-light-outline-variant'
                  } ${d.isToday ? 'ring-2 ring-light-primary ring-offset-1' : ''}`}
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {d.active ? 'local_fire_department' : 'remove'}
                  </span>
                </div>
                <span className="font-label-sm text-light-on-surface-variant">{d.label}</span>
              </div>
            ))}
          </div>

          {/* Escudo de Ofensiva */}
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="material-symbols-outlined text-[22px] text-info shrink-0">
                shield
              </span>
              <div className="min-w-0">
                <p className="font-label-md text-light-on-surface">
                  Escudo de Ofensiva ({gamification.streakFreezes})
                </p>
                <p className="font-body-sm text-light-on-surface-variant truncate">
                  Protege sua sequência se falhar 1 dia
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBuyStreakFreeze}
              disabled={gamification.xp < 150 || gamification.streakFreezes >= 3}
              className="px-3 py-1.5 rounded-md bg-info-container text-on-info-container font-label-sm hover:opacity-90 disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
            >
              {gamification.streakFreezes >= 3 ? 'Máx (3)' : '150 XP'}
            </button>
          </div>
        </article>
      </section>

      {/* Missões Diárias */}
      <section className="flex flex-col gap-3">
        <h2 className="font-headline font-title-md text-light-on-surface">
          Missões de hoje
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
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
              <article
                key={def.id}
                className={`rounded-lg border p-3.5 flex flex-col justify-between gap-2.5 ${
                  stateQuest.claimed
                    ? 'bg-success-container/30 border-success/30'
                    : isReady
                    ? 'bg-light-secondary-container/50 border-light-primary/40'
                    : 'bg-light-surface-container-lowest border-light-outline-variant'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      stateQuest.claimed ? 'text-success' : 'text-light-primary'
                    }`}
                  >
                    {stateQuest.claimed ? 'verified' : def.icon}
                  </span>
                  <span className="font-mono-sm text-light-primary font-semibold">
                    +{def.xpReward} XP
                  </span>
                </div>

                <div>
                  <h3 className="font-title-md text-light-on-surface">{def.title}</h3>
                  <p className="font-body-sm text-light-on-surface-variant">{def.description}</p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="w-full h-1.5 rounded-full bg-light-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        stateQuest.claimed || isReady ? 'bg-success' : 'bg-light-primary'
                      }`}
                      style={{width: `${pct}%`}}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                      {clamped}/{def.target}
                    </span>
                    {stateQuest.claimed ? (
                      <span className="font-label-sm text-success">Resgatado</span>
                    ) : isReady ? (
                      <button
                        type="button"
                        onClick={() => onClaimQuest(def.id)}
                        className="px-2.5 py-1 rounded-full bg-light-primary text-light-on-primary font-label-sm cursor-pointer"
                      >
                        Resgatar
                      </button>
                    ) : (
                      <span className="font-label-sm text-light-on-surface-variant">Em curso</span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Sala de Medalhas */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline font-title-md text-light-on-surface">
            Medalhas & Conquistas ({unlockedCount}/{ACHIEVEMENTS.length})
          </h2>
          <div className="flex items-center gap-1.5">
            {(
              [
                {id: 'all', label: 'Todas'},
                {id: 'unlocked', label: 'Desbloqueadas'},
                {id: 'locked', label: 'Bloqueadas'},
              ] as {id: BadgeFilter; label: string}[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setBadgeFilter(f.id)}
                className={`px-3 py-1 rounded-full font-label-sm cursor-pointer ${
                  badgeFilter === f.id
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredAchievements.map((ach) => {
            const unlockedAt = gamification.unlockedAchievements[ach.id];
            const isUnlocked = Boolean(unlockedAt);

            return (
              <article
                key={ach.id}
                className={`rounded-lg border p-4 flex items-start gap-3 transition-opacity ${
                  isUnlocked
                    ? 'bg-light-surface-container-lowest border-light-outline-variant'
                    : 'bg-light-surface-container-low/60 border-light-outline-variant/60 opacity-70'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${
                    isUnlocked
                      ? 'bg-light-secondary-container text-light-on-secondary-container'
                      : 'bg-light-surface-container-high text-light-on-surface-variant'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-[22px]"
                    style={isUnlocked ? {fontVariationSettings: "'FILL' 1"} : undefined}
                  >
                    {isUnlocked ? ach.icon : 'lock'}
                  </span>
                </div>

                <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label-sm text-light-on-surface-variant">
                      {CATEGORY_LABEL[ach.category]}
                    </span>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        isUnlocked ? 'text-success' : 'text-light-on-surface-variant'
                      }`}
                    >
                      +{ach.xpReward} XP
                    </span>
                  </div>
                  <h3 className="font-title-md text-light-on-surface truncate">{ach.title}</h3>
                  <p className="font-body-sm text-light-on-surface-variant">{ach.description}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Histórico de XP e Manutenção */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <article className="md:col-span-8 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-2.5">
          <h2 className="font-headline font-title-md text-light-on-surface">
            Histórico recente de XP
          </h2>
          {gamification.xpHistory.length === 0 ? (
            <p className="font-body-sm text-light-on-surface-variant">
              Conclua blocos de estudo ou sessões de foco para acumular XP.
            </p>
          ) : (
            <ul className="divide-y divide-light-outline-variant/60">
              {gamification.xpHistory.slice(0, 6).map((evt) => (
                <li key={evt.id} className="py-2 flex items-center justify-between gap-2">
                  <span className="font-body-sm text-light-on-surface truncate">{evt.label}</span>
                  <span
                    className={`font-mono-sm font-semibold tabular-nums shrink-0 ${
                      evt.amount >= 0 ? 'text-success' : 'text-warning'
                    }`}
                  >
                    {evt.amount >= 0 ? `+${evt.amount}` : evt.amount} XP
                  </span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="md:col-span-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-4 flex flex-col gap-3">
          <h2 className="font-headline font-title-md text-light-on-surface">Reiniciar dados</h2>
          <p className="font-body-sm text-light-on-surface-variant">
            Restaura o cronograma inicial de demonstração caso queira começar um ciclo novo.
          </p>
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 rounded-md bg-light-error text-light-on-error font-label-sm cursor-pointer"
              >
                Confirmar reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-md font-label-sm text-light-on-surface-variant cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="self-start px-3.5 py-2 rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-label-sm text-light-error hover:bg-light-error-container/30 cursor-pointer"
            >
              Restaurar dados iniciais
            </button>
          )}
        </article>
      </section>
    </div>
  );
};
