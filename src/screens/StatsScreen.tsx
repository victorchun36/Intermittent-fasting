import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useFastingData } from '../hooks/useFastingData';
import { getTimerState } from '../utils/storage';
import { ChartTab, FastingGoal } from '../types';
import { COLORS } from '../constants/colors';
import StatCard from '../components/StatCard';
import BarChart from '../components/BarChart';
import { getLast7DaysData, getLast4WeeksData, getStats } from '../utils/calculations';

export default function StatsScreen() {
  const { records, reload } = useFastingData();
  const [tab, setTab] = useState<ChartTab>('week');
  const [goalHours, setGoalHours] = useState<FastingGoal>(16);

  useFocusEffect(useCallback(() => {
    reload();
    getTimerState().then(s => { if (s) setGoalHours(s.goalHours); });
  }, [reload]));

  const stats = getStats(records);
  const weekData = getLast7DaysData(records).map(d => ({ label: d.label, value: d.hours }));
  const monthData = getLast4WeeksData(records).map(d => ({ label: d.label, value: d.completionRate * 100 }));

  const noData = records.length === 0;

  return (
    <View style={styles.bg}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>数据统计</Text>

          {/* Stat cards row 1 */}
          <View style={styles.cardRow}>
            <StatCard
              label="连续天数"
              value={stats.streak.toString()}
              unit="天"
              icon="🔥"
              accentColor={COLORS.warning}
            />
            <StatCard
              label="平均时长"
              value={stats.avgHours.toFixed(1)}
              unit="小时"
              icon="⏱"
              accentColor={COLORS.primary}
            />
          </View>

          {/* Stat cards row 2 */}
          <View style={[styles.cardRow, { marginTop: 10 }]}>
            <StatCard
              label="总次数"
              value={stats.totalCount.toString()}
              unit="次"
              icon="📊"
              accentColor={COLORS.secondary}
            />
            <StatCard
              label="达标率"
              value={stats.completionRate.toFixed(0)}
              unit="%"
              icon="✅"
              accentColor={COLORS.success}
            />
          </View>

          {/* Chart tabs */}
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tab, tab === 'week' && styles.tabActive]}
              onPress={() => setTab('week')}
            >
              <Text style={[styles.tabText, tab === 'week' && styles.tabTextActive]}>近7天</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, tab === 'month' && styles.tabActive]}
              onPress={() => setTab('month')}
            >
              <Text style={[styles.tabText, tab === 'month' && styles.tabTextActive]}>近4周</Text>
            </TouchableOpacity>
          </View>

          {/* Chart card */}
          <View style={styles.chartCard}>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>
                {tab === 'week' ? '每日断食时长' : '每周完成率'}
              </Text>
              <Text style={styles.chartUnit}>
                {tab === 'week' ? '单位：小时' : '单位：%'}
              </Text>
            </View>
            {noData ? (
              <View style={styles.noData}>
                <Text style={styles.noDataIcon}>📈</Text>
                <Text style={styles.noDataText}>暂无数据</Text>
                <Text style={styles.noDataHint}>完成断食后数据将显示在这里</Text>
              </View>
            ) : (
              <BarChart
                data={tab === 'week' ? weekData : monthData}
                maxValue={tab === 'week' ? 24 : 100}
                color={tab === 'week' ? COLORS.primary : COLORS.success}
                unit={tab === 'week' ? 'h' : '%'}
                goalLine={tab === 'week' ? goalHours : undefined}
              />
            )}
          </View>

          {/* Monthly breakdown */}
          {!noData && (
            <View style={styles.breakdownCard}>
              <Text style={styles.breakdownTitle}>本月概览</Text>
              <MonthlyBreakdown records={records} />
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function MonthlyBreakdown({ records }: { records: import('../types').FastingRecord[] }) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const monthRecords = records.filter(r => r.startTime >= monthStart);
  const completed = monthRecords.filter(r => r.completed);
  const totalMs = monthRecords.reduce((s, r) => s + (r.endTime - r.startTime), 0);
  const avgMs = monthRecords.length ? totalMs / monthRecords.length : 0;
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysPassed = now.getDate();
  const activeDays = new Set(monthRecords.map(r => new Date(r.startTime).getDate())).size;

  const rows = [
    { label: '本月断食次数', val: `${monthRecords.length} 次` },
    { label: '目标达成次数', val: `${completed.length} 次` },
    { label: '平均断食时长', val: avgMs > 0 ? `${(avgMs / 3600000).toFixed(1)} 小时` : '–' },
    { label: '断食活跃天数', val: `${activeDays} / ${daysInMonth} 天` },
    { label: '月度达标率', val: monthRecords.length ? `${Math.round(completed.length / monthRecords.length * 100)}%` : '–' },
  ];

  return (
    <View>
      {rows.map((r, i) => (
        <View key={i} style={[styles.row, i < rows.length - 1 && styles.rowBorder]}>
          <Text style={styles.rowLabel}>{r.label}</Text>
          <Text style={styles.rowVal}>{r.val}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: COLORS.background },
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: '600', color: COLORS.textPrimary, paddingTop: 8, paddingBottom: 20 },
  cardRow: { flexDirection: 'row', gap: 0 },
  tabRow: { flexDirection: 'row', backgroundColor: COLORS.surface, borderRadius: 12, padding: 4, marginTop: 20, marginBottom: 12 },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 9 },
  tabActive: { backgroundColor: COLORS.surfaceElevated },
  tabText: { fontSize: 14, color: COLORS.textTertiary, fontWeight: '500' },
  tabTextActive: { color: COLORS.textPrimary, fontWeight: '600' },
  chartCard: { backgroundColor: COLORS.surface, borderRadius: 16, padding: 16, paddingBottom: 8 },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  chartTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  chartUnit: { fontSize: 11, color: COLORS.textTertiary },
  noData: { alignItems: 'center', paddingVertical: 40, gap: 8 },
  noDataIcon: { fontSize: 36 },
  noDataText: { fontSize: 16, color: COLORS.textSecondary },
  noDataHint: { fontSize: 12, color: COLORS.textTertiary, textAlign: 'center' },
  breakdownCard: { backgroundColor: COLORS.surface, borderRadius: 16, padding: 16, marginTop: 12 },
  breakdownTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 13 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  rowLabel: { fontSize: 14, color: COLORS.textSecondary },
  rowVal: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
});
