import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  Alert,
  ScrollView,
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import TimerCircle from '../components/TimerCircle';
import { useTimer } from '../hooks/useTimer';
import { useFastingData } from '../hooks/useFastingData';
import { COLORS } from '../constants/colors';
import { FastingGoal } from '../types';
import { formatHours } from '../utils/calculations';

const GOAL_OPTIONS: { value: FastingGoal; label: string; desc: string }[] = [
  { value: 12, label: '12:12', desc: '轻度断食，适合初学者' },
  { value: 14, label: '14:10', desc: '均衡方案，易于坚持' },
  { value: 16, label: '16:8', desc: '经典方案，最受欢迎' },
  { value: 18, label: '18:6', desc: '进阶断食，燃脂增强' },
  { value: 20, label: '20:4', desc: '战士方案，显著酮症' },
  { value: 24, label: '24h', desc: '完整断食，专业人士' },
];

const PHASES = [
  { minH: 0, name: '消化期', color: COLORS.phaseFed, desc: '消化上一餐食物' },
  { minH: 4, name: '燃烧期', color: COLORS.phaseBurning, desc: '糖原耗尽，开始燃脂' },
  { minH: 12, name: '酮症期', color: COLORS.phaseKetosis, desc: '进入生酮代谢状态' },
  { minH: 18, name: '深度断食', color: COLORS.phaseDeep, desc: '自噬激活，深度修复' },
];

export default function TimerScreen() {
  const { isRunning, elapsed, goalHours, start, stop, setGoal } = useTimer();
  const { addRecord } = useFastingData();
  const [showPicker, setShowPicker] = useState(false);
  const [selectedStart, setSelectedStart] = useState(new Date());

  const progress = goalHours > 0 ? elapsed / (goalHours * 3600000) : 0;
  const elapsedH = elapsed / 3600000;
  const remainMs = Math.max(goalHours * 3600000 - elapsed, 0);
  const phase = PHASES.reduce((p, c) => (elapsedH >= c.minH ? c : p));
  const goalMet = elapsed >= goalHours * 3600000;
  const endDate = isRunning && !goalMet ? new Date(Date.now() + remainMs) : null;

  const handleToggle = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (isRunning) {
      Alert.alert('结束断食', '确定结束本次断食并保存记录吗？', [
        { text: '取消', style: 'cancel' },
        {
          text: '结束',
          style: 'destructive',
          onPress: async () => {
            const result = await stop();
            if (result) {
              await addRecord({
                startTime: result.startTime,
                endTime: result.endTime,
                goalHours: result.goalHours,
              });
            }
          },
        },
      ]);
    } else {
      await start(Math.min(selectedStart.getTime(), Date.now()));
    }
  };

  return (
    <View style={styles.bg}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>轻断食</Text>
            <TouchableOpacity style={styles.goalChip} onPress={() => setShowPicker(true)}>
              <Text style={styles.goalChipText}>{GOAL_OPTIONS.find(o => o.value === goalHours)?.label ?? `${goalHours}h`}</Text>
              <Ionicons name="chevron-down" size={12} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Circle */}
          <View style={styles.circleWrap}>
            <TimerCircle
              progress={progress}
              elapsed={elapsed}
              isRunning={isRunning}
              phaseColor={phase.color}
              goalHours={goalHours}
            />
          </View>

          {/* Phase badge */}
          <View style={[styles.phaseBadge, { borderColor: phase.color + '60' }]}>
            <View style={[styles.phaseDot, { backgroundColor: phase.color }]} />
            <Text style={[styles.phaseLabel, { color: phase.color }]}>{phase.name}</Text>
            <Text style={styles.phaseDesc}>{phase.desc}</Text>
          </View>

          {/* Info row */}
          <View style={styles.infoRow}>
            <View style={styles.infoCell}>
              <Text style={styles.infoVal}>
                {isRunning ? formatHours(remainMs) : `${goalHours}h`}
              </Text>
              <Text style={styles.infoKey}>{isRunning ? '剩余时间' : '目标时长'}</Text>
            </View>
            <View style={styles.infoSep} />
            <View style={styles.infoCell}>
              <Text style={styles.infoVal}>{Math.min(Math.round(progress * 100), 100)}%</Text>
              <Text style={styles.infoKey}>完成进度</Text>
            </View>
            {endDate && (
              <>
                <View style={styles.infoSep} />
                <View style={styles.infoCell}>
                  <Text style={styles.infoVal}>
                    {pad(endDate.getHours())}:{pad(endDate.getMinutes())}
                  </Text>
                  <Text style={styles.infoKey}>预计完成</Text>
                </View>
              </>
            )}
          </View>

          {/* Phase timeline */}
          <View style={styles.timeline}>
            {PHASES.map((p, i) => {
              const active = elapsedH >= p.minH;
              const current = phase.name === p.name;
              return (
                <View key={p.name} style={styles.timelineItem}>
                  <View style={[styles.timelineDot, {
                    backgroundColor: active ? p.color : COLORS.border,
                    transform: [{ scale: current ? 1.3 : 1 }],
                  }]} />
                  {i < PHASES.length - 1 && (
                    <View style={[styles.timelineLine, {
                      backgroundColor: active && elapsedH >= PHASES[i + 1].minH ? p.color : COLORS.border,
                    }]} />
                  )}
                  <Text style={[styles.timelineLabel, { color: active ? p.color : COLORS.textTertiary }]}>
                    {p.minH}h
                  </Text>
                  <Text style={[styles.timelineName, { color: active ? COLORS.textSecondary : COLORS.textTertiary }]}>
                    {p.name}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* CTA button */}
          <View style={styles.btnWrap}>
            {!isRunning && (
              <View style={styles.startTimeRow}>
                <Text style={styles.startTimeLabel}>开始时间</Text>
                <DateTimePicker
                  value={selectedStart}
                  mode="time"
                  display={Platform.OS === 'ios' ? 'compact' : 'default'}
                  themeVariant="dark"
                  maximumDate={new Date()}
                  minimumDate={new Date(new Date().setHours(0, 0, 0, 0))}
                  onChange={(_, date) => date && setSelectedStart(date)}
                />
              </View>
            )}
            {isRunning ? (
              <TouchableOpacity style={styles.stopBtn} onPress={handleToggle} activeOpacity={0.75}>
                <Ionicons name="stop-circle-outline" size={22} color={COLORS.danger} />
                <Text style={[styles.btnText, { color: COLORS.danger }]}>结束断食</Text>
              </TouchableOpacity>
            ) : (
              <LinearGradient
                colors={['#7C6FF0', '#5A54C4']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.startGrad}
              >
                <TouchableOpacity style={styles.startBtn} onPress={handleToggle} activeOpacity={0.85}>
                  <Ionicons name="play-circle-outline" size={22} color={COLORS.textPrimary} />
                  <Text style={styles.btnText}>开始断食</Text>
                </TouchableOpacity>
              </LinearGradient>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>

      {/* Goal picker bottom sheet */}
      <Modal visible={showPicker} transparent animationType="slide" onRequestClose={() => setShowPicker(false)}>
        <Pressable style={styles.overlay} onPress={() => setShowPicker(false)}>
          <Pressable style={styles.sheet} onPress={e => e.stopPropagation()}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>选择断食方案</Text>
            {GOAL_OPTIONS.map(opt => {
              const active = goalHours === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.goalRow, active && styles.goalRowActive]}
                  onPress={async () => {
                    await Haptics.selectionAsync();
                    await setGoal(opt.value);
                    setShowPicker(false);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.goalRowLeft}>
                    <Text style={[styles.goalRowLabel, active && { color: COLORS.primary }]}>
                      {opt.label}
                    </Text>
                    <Text style={styles.goalRowDesc}>{opt.desc}</Text>
                  </View>
                  {active && <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />}
                </TouchableOpacity>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function pad(n: number) { return n.toString().padStart(2, '0'); }

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: COLORS.background },
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, paddingBottom: 16 },
  title: { fontSize: 22, fontWeight: '600', color: COLORS.textPrimary },
  goalChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.surfaceElevated, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  goalChipText: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '500' },
  circleWrap: { alignItems: 'center', paddingVertical: 8 },
  phaseBadge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 8, borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, marginTop: 4 },
  phaseDot: { width: 8, height: 8, borderRadius: 4 },
  phaseLabel: { fontSize: 13, fontWeight: '600' },
  phaseDesc: { fontSize: 12, color: COLORS.textTertiary },
  infoRow: { flexDirection: 'row', backgroundColor: COLORS.surface, borderRadius: 16, marginTop: 20, padding: 20 },
  infoCell: { flex: 1, alignItems: 'center' },
  infoVal: { fontSize: 18, fontWeight: '600', color: COLORS.textPrimary },
  infoKey: { fontSize: 11, color: COLORS.textTertiary, marginTop: 4 },
  infoSep: { width: 1, backgroundColor: COLORS.border, marginVertical: 4 },
  timeline: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: COLORS.surface, borderRadius: 16, marginTop: 12, padding: 20 },
  timelineItem: { flex: 1, alignItems: 'center', gap: 4 },
  timelineDot: { width: 10, height: 10, borderRadius: 5 },
  timelineLine: { position: 'absolute', top: 4, left: '50%', width: '100%', height: 2 },
  timelineLabel: { fontSize: 11, fontWeight: '600' },
  timelineName: { fontSize: 9, textAlign: 'center' },
  btnWrap: { marginTop: 24 },
  startTimeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 12 },
  startTimeLabel: { fontSize: 14, color: COLORS.textSecondary },
  startGrad: { borderRadius: 16 },
  startBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 18 },
  stopBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 18, borderRadius: 16, borderWidth: 1.5, borderColor: COLORS.danger + '60', backgroundColor: COLORS.dangerDim },
  btnText: { fontSize: 17, fontWeight: '600', color: COLORS.textPrimary },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 12, paddingBottom: 40, paddingHorizontal: 20 },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.border, alignSelf: 'center', marginBottom: 20 },
  sheetTitle: { fontSize: 18, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 12 },
  goalRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderRadius: 12, marginBottom: 6 },
  goalRowActive: { backgroundColor: COLORS.primaryDim },
  goalRowLeft: { flex: 1, gap: 2 },
  goalRowLabel: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  goalRowDesc: { fontSize: 12, color: COLORS.textTertiary },
});
