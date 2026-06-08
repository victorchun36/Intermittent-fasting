import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Modal,
  Pressable,
  Alert,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Haptics from 'expo-haptics';
import { useFastingData } from '../hooks/useFastingData';
import { COLORS } from '../constants/colors';
import { FastingRecord, FastingGoal } from '../types';
import { formatHours } from '../utils/calculations';
import { exportRecordsToExcel } from '../utils/exportExcel';

const GOAL_OPTS: FastingGoal[] = [12, 14, 16, 18, 20, 24];

type EditForm = {
  id?: string;
  startDate: Date;
  endDate: Date;
  goalHours: FastingGoal;
  notes: string;
};

function defaultForm(): EditForm {
  const end = new Date();
  const start = new Date(end.getTime() - 16 * 3600000);
  return { startDate: start, endDate: end, goalHours: 16, notes: '' };
}

function formatDate(d: Date) {
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function pad(n: number) { return n.toString().padStart(2, '0'); }

function groupByDate(records: FastingRecord[]) {
  const groups: { title: string; data: FastingRecord[] }[] = [];
  const map: Record<string, FastingRecord[]> = {};
  for (const r of records) {
    const d = new Date(r.startTime);
    const key = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
    if (!map[key]) { map[key] = []; groups.push({ title: key, data: map[key] }); }
    map[key].push(r);
  }
  return groups;
}

export default function HistoryScreen() {
  const { records, loading, addRecord, updateRecord, deleteRecord, reload } = useFastingData();
  const [modal, setModal] = useState(false);

  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  const [form, setForm] = useState<EditForm>(defaultForm());
  const [pickerField, setPickerField] = useState<'start' | 'end' | null>(null);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');

  const openAdd = () => {
    setForm(defaultForm());
    setModal(true);
  };

  const openEdit = (r: FastingRecord) => {
    setForm({
      id: r.id,
      startDate: new Date(r.startTime),
      endDate: new Date(r.endTime),
      goalHours: r.goalHours,
      notes: r.notes ?? '',
    });
    setModal(true);
  };

  const confirmDelete = (id: string) => {
    Alert.alert('删除记录', '确定要删除这条断食记录吗？', [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: () => deleteRecord(id) },
    ]);
  };

  const handleSave = async () => {
    if (form.endDate <= form.startDate) {
      Alert.alert('时间错误', '结束时间必须晚于开始时间');
      return;
    }
    const payload = {
      startTime: form.startDate.getTime(),
      endTime: form.endDate.getTime(),
      goalHours: form.goalHours,
      notes: form.notes || undefined,
    };
    if (form.id) {
      await updateRecord(form.id, payload);
    } else {
      await addRecord(payload);
    }
    setModal(false);
  };

  const showPicker = (field: 'start' | 'end', mode: 'date' | 'time') => {
    setPickerField(field);
    setPickerMode(mode);
  };

  const handlePickerChange = (_: unknown, date?: Date) => {
    if (Platform.OS === 'android') setPickerField(null);
    if (!date) return;
    setForm(f => ({ ...f, [pickerField === 'start' ? 'startDate' : 'endDate']: date }));
  };

  const durationMs = form.endDate.getTime() - form.startDate.getTime();

  const groups = groupByDate(records);

  const renderItem = ({ item }: { item: FastingRecord }) => {
    const dur = item.endTime - item.startTime;
    return (
      <TouchableOpacity style={styles.item} onPress={() => openEdit(item)} activeOpacity={0.7}>
        <View style={[styles.itemLeft, { backgroundColor: item.completed ? COLORS.successDim : COLORS.surfaceElevated }]}>
          <Ionicons
            name={item.completed ? 'checkmark' : 'close'}
            size={16}
            color={item.completed ? COLORS.success : COLORS.textTertiary}
          />
        </View>
        <View style={styles.itemBody}>
          <Text style={styles.itemDur}>{formatHours(dur)}</Text>
          <Text style={styles.itemTime}>
            {formatDate(new Date(item.startTime))} → {formatDate(new Date(item.endTime))}
          </Text>
          {item.notes ? <Text style={styles.itemNotes} numberOfLines={1}>{item.notes}</Text> : null}
        </View>
        <View style={styles.itemRight}>
          <Text style={[styles.goalTag, { color: item.completed ? COLORS.success : COLORS.textTertiary }]}>
            {item.goalHours}h
          </Text>
          <TouchableOpacity onPress={() => confirmDelete(item.id)} hitSlop={12}>
            <Ionicons name="trash-outline" size={16} color={COLORS.textTertiary} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={[styles.bg, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: COLORS.textTertiary }}>加载中...</Text>
      </View>
    );
  }

  return (
    <View style={styles.bg}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.title}>历史记录</Text>
          <View style={styles.headerRight}>
            <Text style={styles.count}>{records.length} 条</Text>
            <TouchableOpacity
              onPress={() => exportRecordsToExcel(records).catch(e => Alert.alert('导出失败', e.message))}
              disabled={records.length === 0}
              hitSlop={10}
            >
              <Ionicons name="share-outline" size={20} color={records.length > 0 ? COLORS.textSecondary : COLORS.textTertiary} />
            </TouchableOpacity>
          </View>
        </View>
        {records.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyText}>暂无记录</Text>
            <Text style={styles.emptyHint}>开始第一次断食或手动添加记录</Text>
          </View>
        ) : (
          <FlatList
            data={groups}
            keyExtractor={g => g.title}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item: group }) => (
              <View>
                <Text style={styles.groupTitle}>{group.title}</Text>
                {group.data.map(r => renderItem({ item: r }))}
              </View>
            )}
          />
        )}

        {/* FAB */}
        <TouchableOpacity style={styles.fab} onPress={openAdd} activeOpacity={0.85}>
          <Ionicons name="add" size={28} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </SafeAreaView>

      {/* Add/Edit Modal */}
      <Modal visible={modal} transparent animationType="slide" onRequestClose={() => setModal(false)}>
        <Pressable style={styles.overlay} onPress={() => setModal(false)}>
          <Pressable style={styles.sheet} onPress={e => e.stopPropagation()}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>{form.id ? '编辑记录' : '添加记录'}</Text>

              {/* Duration preview */}
              {durationMs > 0 && (
                <View style={styles.durPreview}>
                  <Text style={styles.durVal}>{formatHours(durationMs)}</Text>
                  <Text style={styles.durLabel}>断食时长</Text>
                </View>
              )}

              {/* Start time */}
              <Text style={styles.fieldLabel}>开始时间</Text>
              <View style={styles.timeRow}>
                <TouchableOpacity style={styles.timeBtn} onPress={() => showPicker('start', 'date')}>
                  <Ionicons name="calendar-outline" size={16} color={COLORS.primary} />
                  <Text style={styles.timeBtnText}>
                    {`${form.startDate.getFullYear()}-${pad(form.startDate.getMonth() + 1)}-${pad(form.startDate.getDate())}`}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.timeBtn} onPress={() => showPicker('start', 'time')}>
                  <Ionicons name="time-outline" size={16} color={COLORS.primary} />
                  <Text style={styles.timeBtnText}>{pad(form.startDate.getHours())}:{pad(form.startDate.getMinutes())}</Text>
                </TouchableOpacity>
              </View>

              {/* End time */}
              <Text style={styles.fieldLabel}>结束时间</Text>
              <View style={styles.timeRow}>
                <TouchableOpacity style={styles.timeBtn} onPress={() => showPicker('end', 'date')}>
                  <Ionicons name="calendar-outline" size={16} color={COLORS.primary} />
                  <Text style={styles.timeBtnText}>
                    {`${form.endDate.getFullYear()}-${pad(form.endDate.getMonth() + 1)}-${pad(form.endDate.getDate())}`}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.timeBtn} onPress={() => showPicker('end', 'time')}>
                  <Ionicons name="time-outline" size={16} color={COLORS.primary} />
                  <Text style={styles.timeBtnText}>{pad(form.endDate.getHours())}:{pad(form.endDate.getMinutes())}</Text>
                </TouchableOpacity>
              </View>

              {/* Goal */}
              <Text style={styles.fieldLabel}>目标时长</Text>
              <View style={styles.goalPills}>
                {GOAL_OPTS.map(h => (
                  <TouchableOpacity
                    key={h}
                    style={[styles.pill, form.goalHours === h && styles.pillActive]}
                    onPress={() => setForm(f => ({ ...f, goalHours: h }))}
                  >
                    <Text style={[styles.pillText, form.goalHours === h && styles.pillTextActive]}>{h}h</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Inline picker (iOS) */}
              {pickerField && Platform.OS === 'ios' && (
                <DateTimePicker
                  value={pickerField === 'start' ? form.startDate : form.endDate}
                  mode={pickerMode}
                  display="spinner"
                  themeVariant="dark"
                  onChange={handlePickerChange}
                />
              )}

              {/* Android picker */}
              {pickerField && Platform.OS === 'android' && (
                <DateTimePicker
                  value={pickerField === 'start' ? form.startDate : form.endDate}
                  mode={pickerMode}
                  display="default"
                  onChange={handlePickerChange}
                />
              )}

              <View style={styles.modalBtns}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setModal(false)}>
                  <Text style={styles.cancelText}>取消</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                  <Text style={styles.saveText}>保存</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: COLORS.background },
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  title: { fontSize: 22, fontWeight: '600', color: COLORS.textPrimary },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  count: { fontSize: 14, color: COLORS.textTertiary },
  list: { paddingHorizontal: 20, paddingBottom: 100 },
  groupTitle: { fontSize: 12, color: COLORS.textTertiary, fontWeight: '600', letterSpacing: 0.5, marginTop: 20, marginBottom: 8 },
  item: { flexDirection: 'row', backgroundColor: COLORS.surface, borderRadius: 14, padding: 14, marginBottom: 8, alignItems: 'center', gap: 12 },
  itemLeft: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  itemBody: { flex: 1, gap: 3 },
  itemDur: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  itemTime: { fontSize: 12, color: COLORS.textSecondary },
  itemNotes: { fontSize: 11, color: COLORS.textTertiary, fontStyle: 'italic' },
  itemRight: { alignItems: 'flex-end', gap: 8 },
  goalTag: { fontSize: 12, fontWeight: '600' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 18, fontWeight: '500', color: COLORS.textSecondary },
  emptyHint: { fontSize: 13, color: COLORS.textTertiary, textAlign: 'center' },
  fab: { position: 'absolute', right: 20, bottom: 24, width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 12, paddingBottom: 40, paddingHorizontal: 20, maxHeight: '90%' },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.border, alignSelf: 'center', marginBottom: 16 },
  sheetTitle: { fontSize: 20, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 16 },
  durPreview: { alignItems: 'center', backgroundColor: COLORS.primaryDim, borderRadius: 14, padding: 14, marginBottom: 16 },
  durVal: { fontSize: 28, fontWeight: '700', color: COLORS.primary },
  durLabel: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textTertiary, letterSpacing: 0.5, marginBottom: 8, marginTop: 16 },
  timeRow: { flexDirection: 'row', gap: 10 },
  timeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.surfaceElevated, borderRadius: 12, padding: 12 },
  timeBtnText: { fontSize: 14, color: COLORS.textPrimary },
  goalPills: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  pill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: COLORS.surfaceElevated, borderWidth: 1, borderColor: COLORS.border },
  pillActive: { backgroundColor: COLORS.primaryDim, borderColor: COLORS.primary },
  pillText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
  pillTextActive: { color: COLORS.primary, fontWeight: '700' },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 24 },
  cancelBtn: { flex: 1, paddingVertical: 16, borderRadius: 14, backgroundColor: COLORS.surfaceElevated, alignItems: 'center' },
  cancelText: { fontSize: 15, color: COLORS.textSecondary, fontWeight: '500' },
  saveBtn: { flex: 2, paddingVertical: 16, borderRadius: 14, backgroundColor: COLORS.primary, alignItems: 'center' },
  saveText: { fontSize: 15, color: COLORS.textPrimary, fontWeight: '600' },
});
