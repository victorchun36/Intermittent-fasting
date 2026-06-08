import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { COLORS } from '../constants/colors';
import { formatTimer } from '../utils/calculations';

interface Props {
  progress: number;
  elapsed: number;
  isRunning: boolean;
  phaseColor: string;
  goalHours: number;
}

const SIZE = 280;
const STROKE = 14;
const R = (SIZE - STROKE) / 2;
const CX = SIZE / 2;
const CY = SIZE / 2;
const CIRCUMFERENCE = 2 * Math.PI * R;

function polarToCartesian(angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return {
    x: CX + R * Math.cos(rad),
    y: CY + R * Math.sin(rad),
  };
}

function describeArc(progress: number): string {
  if (progress <= 0) return '';
  if (progress >= 1) {
    return `M ${CX} ${CY - R} A ${R} ${R} 0 1 1 ${CX - 0.001} ${CY - R} Z`;
  }
  const endAngle = 360 * progress;
  const start = polarToCartesian(0);
  const end = polarToCartesian(endAngle);
  const largeArc = endAngle > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${R} ${R} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

export default function TimerCircle({ progress, elapsed, isRunning, phaseColor, goalHours }: Props) {
  const arcPath = describeArc(Math.min(progress, 1));
  const overflowProgress = Math.max(progress - 1, 0);
  const overflowPath = overflowProgress > 0 ? describeArc(Math.min(overflowProgress, 1)) : '';

  return (
    <View style={styles.container}>
      <Svg width={SIZE} height={SIZE}>
        <Defs>
          <LinearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={phaseColor} stopOpacity="1" />
            <Stop offset="100%" stopColor={phaseColor} stopOpacity="0.6" />
          </LinearGradient>
        </Defs>

        {/* Track */}
        <Circle
          cx={CX}
          cy={CY}
          r={R}
          fill="none"
          stroke={COLORS.border}
          strokeWidth={STROKE}
        />

        {/* Progress arc */}
        {arcPath ? (
          <Path
            d={arcPath}
            fill="none"
            stroke="url(#arcGrad)"
            strokeWidth={STROKE}
            strokeLinecap="round"
          />
        ) : null}

        {/* Overflow arc (exceeded goal) */}
        {overflowPath ? (
          <Path
            d={overflowPath}
            fill="none"
            stroke={COLORS.primaryLight}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray="4 6"
          />
        ) : null}
      </Svg>

      {/* Center content */}
      <View style={styles.center} pointerEvents="none">
        {isRunning ? (
          <>
            <Text style={[styles.timerText, { color: COLORS.textPrimary }]}>
              {formatTimer(elapsed)}
            </Text>
            <Text style={styles.goalLabel}>目标 {goalHours}h</Text>
          </>
        ) : (
          <>
            <Text style={styles.readyIcon}>🌙</Text>
            <Text style={styles.readyText}>准备断食</Text>
            <Text style={styles.goalLabel}>目标 {goalHours}h</Text>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerText: {
    fontSize: 44,
    fontWeight: '200',
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
  goalLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 6,
    letterSpacing: 1,
  },
  readyIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  readyText: {
    fontSize: 20,
    color: COLORS.textSecondary,
    fontWeight: '300',
  },
});
