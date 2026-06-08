import { useState, useEffect, useRef, useCallback } from 'react';
import { FastingGoal, TimerState } from '../types';
import { getTimerState, saveTimerState } from '../utils/storage';

export interface UseTimerReturn {
  isRunning: boolean;
  startTime: number | null;
  elapsed: number;
  goalHours: FastingGoal;
  start: (customStartTime?: number) => Promise<void>;
  stop: () => Promise<{ startTime: number; endTime: number; goalHours: FastingGoal } | null>;
  setGoal: (h: FastingGoal) => Promise<void>;
}

export function useTimer(): UseTimerReturn {
  const [isRunning, setIsRunning] = useState(false);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [goalHours, setGoalHours] = useState<FastingGoal>(16);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number | null>(null);

  useEffect(() => {
    getTimerState().then(state => {
      if (!state) return;
      setGoalHours(state.goalHours);
      if (state.isRunning && state.startTime) {
        setIsRunning(true);
        setStartTime(state.startTime);
        startTimeRef.current = state.startTime;
        setElapsed(Date.now() - state.startTime);
      }
    });
  }, []);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        if (startTimeRef.current) {
          setElapsed(Date.now() - startTimeRef.current);
        }
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  const start = useCallback(async (customStartTime?: number) => {
    const now = customStartTime ?? Date.now();
    startTimeRef.current = now;
    setIsRunning(true);
    setStartTime(now);
    setElapsed(Math.max(0, Date.now() - now));
    await saveTimerState({ isRunning: true, startTime: now, goalHours });
  }, [goalHours]);

  const stop = useCallback(async () => {
    const st = startTimeRef.current;
    if (!st) return null;
    const endTime = Date.now();
    startTimeRef.current = null;
    setIsRunning(false);
    setStartTime(null);
    setElapsed(0);
    await saveTimerState({ isRunning: false, startTime: null, goalHours });
    return { startTime: st, endTime, goalHours };
  }, [goalHours]);

  const setGoal = useCallback(async (h: FastingGoal) => {
    setGoalHours(h);
    await saveTimerState({ isRunning, startTime, goalHours: h });
  }, [isRunning, startTime]);

  return { isRunning, startTime, elapsed, goalHours, start, stop, setGoal };
}
