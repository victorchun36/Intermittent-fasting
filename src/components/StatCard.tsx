import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../constants/colors';

interface Props {
  label: string;
  value: string;
  unit?: string;
  accentColor?: string;
  icon?: string;
}

export default function StatCard({ label, value, unit, accentColor = COLORS.primary, icon }: Props) {
  return (
    <View style={[styles.card, { borderColor: accentColor + '30' }]}>
      <View style={[styles.dot, { backgroundColor: accentColor }]} />
      {icon ? <Text style={styles.icon}>{icon}</Text> : null}
      <Text style={[styles.value, { color: accentColor }]}>{value}</Text>
      {unit ? <Text style={styles.unit}>{unit}</Text> : null}
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    marginHorizontal: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    position: 'absolute',
    top: 12,
    right: 12,
  },
  icon: {
    fontSize: 20,
    marginBottom: 6,
  },
  value: {
    fontSize: 26,
    fontWeight: '600',
    letterSpacing: -0.5,
  },
  unit: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  label: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginTop: 6,
    textAlign: 'center',
  },
});
