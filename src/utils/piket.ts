import type { AksaraPiketHoliday, AksaraPiketSchedule } from '../types/aksara';

export function getTodayIsoDate(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function isSundayDate(now: Date = new Date()): boolean {
  return now.getDay() === 0;
}

/**
 * Returns the effective holiday for today:
 * 1. Any explicit holiday date saved in `piket_holidays` matching today.
 * 2. Automatic holiday every Sunday (`getDay() === 0`).
 */
export function getEffectiveTodayHoliday(
  piketHolidays: AksaraPiketHoliday[],
  now: Date = new Date()
): AksaraPiketHoliday | null {
  const todayStr = getTodayIsoDate(now);
  const explicit = piketHolidays.find((h) => h.date === todayStr);
  if (explicit) return explicit;

  if (isSundayDate(now)) {
    return {
      id: `auto-sunday-${todayStr}`,
      date: todayStr,
      label: 'Hari Minggu (Libur Otomatis)',
    };
  }
  return null;
}

/** True when a Piket schedule slot itself falls on Sunday (always a holiday). */
export function isSundayPiketSlot(schedule: AksaraPiketSchedule): boolean {
  if (schedule.frequency !== 'harian') return false;
  return (
    schedule.slotKey === '7-minggu' ||
    schedule.slotLabel.trim().toLowerCase() === 'minggu'
  );
}
