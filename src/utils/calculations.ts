import { FastingRecord, DailyData, WeeklyData } from '../types';

export function formatTimer(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function formatHours(ms: number): string {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (h === 0) return `${m}分钟`;
  if (m === 0) return `${h}小时`;
  return `${h}小时${m}分钟`;
}

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function getLast7DaysData(records: FastingRecord[]): DailyData[] {
  const today = startOfDay(new Date());
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const next = addDays(date, 1);
    const dayMs = records
      .filter(r => r.startTime >= date.getTime() && r.startTime < next.getTime())
      .reduce((sum, r) => sum + (r.endTime - r.startTime), 0);
    const weekdayLabels = ['日', '一', '二', '三', '四', '五', '六'];
    return {
      label: i === 6 ? '今天' : weekdayLabels[date.getDay()],
      hours: dayMs / 3600000,
      date,
    };
  });
}

export function getLast4WeeksData(records: FastingRecord[]): WeeklyData[] {
  return Array.from({ length: 4 }, (_, i) => {
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay() - (3 - i) * 7);
    const weekStartDay = startOfDay(weekStart);
    const weekEnd = addDays(weekStartDay, 7);
    const weekRecords = records.filter(
      r => r.startTime >= weekStartDay.getTime() && r.startTime < weekEnd.getTime()
    );
    const completed = weekRecords.filter(r => r.completed).length;
    const endDay = addDays(weekStartDay, 6);
    const label = weekStartDay.getMonth() === endDay.getMonth()
      ? `${weekStartDay.getMonth() + 1}/${weekStartDay.getDate()}-${endDay.getDate()}`
      : `${weekStartDay.getMonth() + 1}/${weekStartDay.getDate()}-${endDay.getMonth() + 1}/${endDay.getDate()}`;
    return {
      label,
      count: weekRecords.length,
      completionRate: weekRecords.length ? completed / weekRecords.length : 0,
    };
  });
}

export function getStats(records: FastingRecord[]) {
  if (records.length === 0) {
    return { avgHours: 0, totalCount: 0, streak: 0, completionRate: 0 };
  }
  const totalMs = records.reduce((s, r) => s + (r.endTime - r.startTime), 0);
  const completed = records.filter(r => r.completed).length;

  const today = startOfDay(new Date()).getTime();
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const dayStart = today - i * 86400000;
    const dayEnd = dayStart + 86400000;
    const has = records.some(r => r.startTime >= dayStart && r.startTime < dayEnd);
    if (has) {
      streak++;
    } else if (i === 0) {
      // today has no record yet — don't break, check yesterday
      continue;
    } else {
      break;
    }
  }

  return {
    avgHours: totalMs / records.length / 3600000,
    totalCount: records.length,
    streak,
    completionRate: (completed / records.length) * 100,
  };
}
