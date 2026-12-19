'use client'

import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { PublicStats } from '@/lib/types'

export function ReportCharts({ stats }: { stats: PublicStats }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-[2rem] border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-ink">Mavzular kesimida adolatli tanlov</h2>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">Har bir mavzu bo‘yicha foiz</p>
        <div className="mt-5 flex flex-col gap-4">
          {stats.byTopic.map((topic) => (
            <div key={topic.topic}>
              <div className="flex items-center justify-between text-sm font-bold">
                <span className="text-ink">{topic.label}</span>
                <span className="text-muted-foreground">
                  {topic.attempts > 0 ? `${topic.fairPercent}% · ${topic.attempts} urinish` : 'Hali ma’lumot yo‘q'}
                </span>
              </div>
              <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-700"
                  style={{ width: `${topic.fairPercent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-[2rem] border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-ink">Oylik dinamika</h2>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">Urinishlar soni va adolatli tanlov foizi</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={stats.monthly} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
              <defs>
                <linearGradient id="hqMonthly" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-4)" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="var(--chart-4)" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }} />
              <YAxis yAxisId="left" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, 100]}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              />
              <Tooltip
                contentStyle={{ borderRadius: 16, border: '1px solid var(--border)', fontSize: 12 }}
                formatter={(value, name) => [name === 'fairPercent' ? `${value}%` : value, name === 'fairPercent' ? 'Adolatli tanlov' : 'Urinishlar']}
              />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="attempts"
                stroke="var(--chart-4)"
                strokeWidth={2}
                fill="url(#hqMonthly)"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="fairPercent"
                stroke="var(--chart-1)"
                strokeWidth={3}
                dot={{ r: 4, fill: 'var(--chart-1)' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-xs font-bold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-sky" aria-hidden="true" />
            Urinishlar
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-primary" aria-hidden="true" />
            Adolatli tanlov %
          </span>
        </div>
      </div>
    </div>
  )
}
