import { useState, useEffect, useCallback } from 'react';
import { FastingRecord, FastingGoal } from '../types';
import { getRecords, saveRecords } from '../utils/storage';
import { v4 as uuidv4 } from 'uuid';

export function useFastingData() {
  const [records, setRecords] = useState<FastingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await getRecords();
    data.sort((a, b) => b.startTime - a.startTime);
    setRecords(data);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const addRecord = useCallback(async (data: {
    startTime: number;
    endTime: number;
    goalHours: FastingGoal;
    notes?: string;
  }) => {
    const durationMs = data.endTime - data.startTime;
    const record: FastingRecord = {
      id: uuidv4(),
      ...data,
      completed: durationMs >= data.goalHours * 3600000,
    };
    const all = await getRecords();
    const updated = [record, ...all].sort((a, b) => b.startTime - a.startTime);
    await saveRecords(updated);
    setRecords(updated);
    return record;
  }, []);

  const updateRecord = useCallback(async (id: string, data: Partial<Omit<FastingRecord, 'id'>>) => {
    const all = await getRecords();
    const updated = all.map(r => {
      if (r.id !== id) return r;
      const next = { ...r, ...data };
      next.completed = (next.endTime - next.startTime) >= next.goalHours * 3600000;
      return next;
    });
    updated.sort((a, b) => b.startTime - a.startTime);
    await saveRecords(updated);
    setRecords(updated);
  }, []);

  const deleteRecord = useCallback(async (id: string) => {
    const all = await getRecords();
    const updated = all.filter(r => r.id !== id);
    await saveRecords(updated);
    setRecords(updated);
  }, []);

  return { records, loading, addRecord, updateRecord, deleteRecord, reload: load };
}
