import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Rect, Line, Text as SvgText, Defs, LinearGradient, Stop } from 'react-native-svg';
import { COLORS } from '../constants/colors';

interface BarData {
  label: string;
  value: number;
}

interface Props {
  data: BarData[];
  maxValue?: number;
  height?: number;
  color?: string;
  unit?: string;
  goalLine?: number;
}

export default function BarChart({
  data,
  maxValue,
  height = 160,
  color = COLORS.primary,
  unit = 'h',
  goalLine,
}: Props) {
  const paddingLeft = 28;
  const paddingRight = 12;
  const paddingTop = 16;
  const paddingBottom = 32;
  // 20 screen padding each side + 16 card padding each side = 72px total horizontal inset
  const chartWidth = Dimensions.get('window').width - 72;
  const chartHeight = height;
  const plotWidth = chartWidth - paddingLeft - paddingRight;
  const plotHeight = chartHeight - paddingTop - paddingBottom;

  const maxVal = maxValue ?? Math.max(...data.map(d => d.value), goalLine ?? 0, 1);
  const barWidth = plotWidth / data.length;
  const barPad = barWidth * 0.3;

  return (
    <View>
      <Svg width={chartWidth} height={chartHeight}>
        <Defs>
          <LinearGradient id="barGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={color} stopOpacity="1" />
            <Stop offset="100%" stopColor={color} stopOpacity="0.3" />
          </LinearGradient>
        </Defs>

        {/* Y-axis grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map(t => {
          const y = paddingTop + plotHeight * (1 - t);
          const num = (maxVal * t).toFixed(t === 0 ? 0 : 1);
          const label = t === 1 ? `${num}${unit}` : num;
          return (
            <React.Fragment key={t}>
              <Line
                x1={paddingLeft}
                y1={y}
                x2={chartWidth - paddingRight}
                y2={y}
                stroke={COLORS.border}
                strokeWidth={0.5}
              />
              <SvgText
                x={paddingLeft - 4}
                y={y + 4}
                fontSize={9}
                fill={COLORS.textTertiary}
                textAnchor="end"
              >
                {label}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* Goal line */}
        {goalLine != null && goalLine > 0 && (
          <Line
            x1={paddingLeft}
            y1={paddingTop + plotHeight * (1 - goalLine / maxVal)}
            x2={chartWidth - paddingRight}
            y2={paddingTop + plotHeight * (1 - goalLine / maxVal)}
            stroke={COLORS.warning}
            strokeWidth={1}
            strokeDasharray="4 4"
          />
        )}

        {/* Bars */}
        {data.map((d, i) => {
          const barH = Math.max((d.value / maxVal) * plotHeight, d.value > 0 ? 2 : 0);
          const x = paddingLeft + i * barWidth + barPad / 2;
          const y = paddingTop + plotHeight - barH;
          const w = barWidth - barPad;
          const isToday = i === data.length - 1;
          return (
            <React.Fragment key={i}>
              <Rect
                x={x}
                y={y}
                width={w}
                height={barH}
                rx={4}
                fill={isToday ? 'url(#barGrad)' : color}
                opacity={isToday ? 1 : 0.45}
              />
              <SvgText
                x={x + w / 2}
                y={chartHeight - 6}
                fontSize={10}
                fill={isToday ? COLORS.textPrimary : COLORS.textSecondary}
                textAnchor="middle"
              >
                {d.label}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({});
