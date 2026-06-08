import * as XLSX from 'xlsx';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { FastingRecord } from '../types';

function pad(n: number) { return n.toString().padStart(2, '0'); }

function shortDateTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDuration(ms: number): string {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${h}:${pad(m)}:${pad(s)}`;
}

export async function exportRecordsToExcel(records: FastingRecord[]): Promise<void> {
  const rows: string[][] = [['开始时间', '结束时间', '断食时长']];
  for (const r of records) {
    rows.push([
      shortDateTime(r.startTime),
      shortDateTime(r.endTime),
      formatDuration(r.endTime - r.startTime),
    ]);
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '断食记录');

  const base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' }) as string;
  const fileUri = `${FileSystem.cacheDirectory}fasting_records.xlsx`;

  await FileSystem.writeAsStringAsync(fileUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  await Sharing.shareAsync(fileUri, {
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    UTI: 'com.microsoft.excel.xlsx',
    dialogTitle: '导出断食记录',
  });
}
