const PT_MONTHS_SHORT = [
  'JAN',
  'FEV',
  'MAR',
  'ABR',
  'MAI',
  'JUN',
  'JUL',
  'AGO',
  'SET',
  'OUT',
  'NOV',
  'DEZ',
];

const PT_MONTHS_LOWER = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

const PT_MONTHS_FULL = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const PT_WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayIso(): string {
  return toLocalIsoDate(new Date());
}

export function addDaysIso(baseIso: string, days: number): string {
  const date = new Date(`${baseIso}T12:00:00`);
  date.setDate(date.getDate() + days);
  return toLocalIsoDate(date);
}

export function formatHeaderDatePt(dateIso: string = getTodayIso()): string {
  const date = new Date(`${dateIso}T12:00:00`);
  const weekday = PT_WEEKDAYS_SHORT[date.getDay()];
  const day = String(date.getDate()).padStart(2, '0');
  const month = PT_MONTHS_LOWER[date.getMonth()];
  return `${weekday}, ${day} ${month}`;
}

export function formatShortDayMonth(dateIso: string): string {
  const parts = dateIso.split('-');
  const monthIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  return `${parts[2] || '01'} ${PT_MONTHS_LOWER[monthIdx]}`;
}

export function getCurrentWeekRangeLabel(todayIso: string = getTodayIso()): string {
  const startIso = addDaysIso(todayIso, -5);
  return `Semana de ${formatShortDayMonth(startIso)} a ${formatShortDayMonth(todayIso)}`;
}

export function getWeekdayShortPt(dateIso: string): string {
  const date = new Date(`${dateIso}T12:00:00`);
  return PT_WEEKDAYS_SHORT[date.getDay()];
}

export function getDaysUntil(dateIso: string, fromIso: string = getTodayIso()): number {
  const target = new Date(`${dateIso}T00:00:00`);
  const base = new Date(`${fromIso}T00:00:00`);
  return Math.round((target.getTime() - base.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatCountdownLabel(days: number): string {
  if (days < 0) return `Há ${Math.abs(days)}d`;
  if (days === 0) return 'Hoje';
  if (days === 1) return 'Amanhã';
  return `Em ${days} dias`;
}

export function formatDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}

export function formatClockTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatExamBadgeDate(dateIso: string): {day: string; month: string} {
  const parts = dateIso.split('-');
  const monthIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  return {
    day: parts[2] || '01',
    month: PT_MONTHS_SHORT[monthIdx],
  };
}

export function getMonthLabel(year: number, monthIndex: number): string {
  return `${PT_MONTHS_FULL[monthIndex]} ${year}`;
}
