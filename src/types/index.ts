export type FastingGoal = 12 | 14 | 16 | 18 | 20 | 24;

export interface FastingRecord {
  id: string;
  startTime: number;
  endTime: number;
  goalHours: FastingGoal;
  completed: boolean;
  notes?: string;
}

export interface TimerState {
  isRunning: boolean;
  startTime: number | null;
  goalHours: FastingGoal;
}

export type ChartTab = 'week' | 'month';

export interface DailyData {
  label: string;
  hours: number;
  date: Date;
}

export interface WeeklyData {
  label: string;
  count: number;
  completionRate: number;
}
