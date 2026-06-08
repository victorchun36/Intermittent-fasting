import AsyncStorage from '@react-native-async-storage/async-storage';
import { FastingRecord, TimerState } from '../types';

const RECORDS_KEY = '@fasting:records';
const TIMER_KEY = '@fasting:timer';

export async function getRecords(): Promise<FastingRecord[]> {
  try {
    const data = await AsyncStorage.getItem(RECORDS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export async function saveRecords(records: FastingRecord[]): Promise<void> {
  await AsyncStorage.setItem(RECORDS_KEY, JSON.stringify(records));
}

export async function getTimerState(): Promise<TimerState | null> {
  try {
    const data = await AsyncStorage.getItem(TIMER_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

export async function saveTimerState(state: TimerState): Promise<void> {
  await AsyncStorage.setItem(TIMER_KEY, JSON.stringify(state));
}

export async function clearTimerState(): Promise<void> {
  await AsyncStorage.removeItem(TIMER_KEY);
}
