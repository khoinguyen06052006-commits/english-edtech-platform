'use client';

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface ProfileActivityPoint {
  date: string;
  label: string;
  cardsReviewed: number;
  avgScore: number;
  quizzesCompleted: number;
}

interface ProfileActivityChartProps {
  data: ProfileActivityPoint[];
  isAuroraDark: boolean;
}

export function ProfileActivityChart({
  data,
  isAuroraDark,
}: ProfileActivityChartProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart
        data={data}
        margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          stroke={isAuroraDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'}
        />
        <XAxis
          dataKey="label"
          tick={{
            fontSize: 11,
            fill: isAuroraDark ? '#94A3B8' : '#64748B',
          }}
          axisLine={{
            stroke: isAuroraDark ? 'rgba(255,255,255,0.16)' : '#CBD5E1',
          }}
        />
        <YAxis
          yAxisId="left"
          allowDecimals={false}
          tick={{
            fontSize: 11,
            fill: isAuroraDark ? '#94A3B8' : '#64748B',
          }}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          domain={[0, 100]}
          tick={{
            fontSize: 11,
            fill: isAuroraDark ? '#94A3B8' : '#64748B',
          }}
          unit="%"
        />
        <Tooltip
          contentStyle={
            isAuroraDark
              ? {
                  backgroundColor: 'rgba(15, 23, 42, 0.95)',
                  borderColor: 'rgba(255, 255, 255, 0.15)',
                  color: '#F1F5F9',
                  borderRadius: '14px',
                  fontSize: '12px',
                }
              : {
                  borderRadius: '14px',
                  borderColor: '#E2E8F0',
                  fontSize: '12px',
                }
          }
        />
        <Legend
          wrapperStyle={{
            fontSize: '12px',
            color: isAuroraDark ? '#CBD5E1' : '#334155',
          }}
        />
        <Bar
          yAxisId="left"
          dataKey="cardsReviewed"
          name="Số từ đã ôn"
          fill="#10B981"
          radius={[6, 6, 0, 0]}
          maxBarSize={32}
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="avgScore"
          name="Điểm TB bài test (%)"
          stroke={isAuroraDark ? '#818CF8' : '#4F46E5'}
          strokeWidth={2.5}
          dot={{ r: 3 }}
          activeDot={{ r: 5 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
