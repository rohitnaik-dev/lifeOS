'use client'
// src/app/dashboard/analytics/page.tsx
import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid,
} from 'recharts'
import { EXPENSE_CATEGORIES, EXPENSE_TYPES, calcExpenseTotals } from '@/lib/utils'
import { ChartTooltip } from '@/components/charts/ChartTooltip'
import { useChartTheme } from '@/hooks/use-chart-theme'

export default function AnalyticsPage() {
  const [expenses, setExpenses] = useState<any[]>([])
  const [habits, setHabits] = useState<any[]>([])
  const [todos, setTodos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const { tooltipStyle, tickFill, gridStroke, itemColor, labelColor } = useChartTheme()

  useEffect(() => {
    const load = async () => {
      const now = new Date()
      const [eRes, hRes, tRes] = await Promise.all([
        fetch(`/api/expenses?month=${now.getMonth() + 1}&year=${now.getFullYear()}`),
        fetch('/api/habits'),
        fetch('/api/todos'),
      ])
      const [e, h, t] = await Promise.all([eRes.json(), hRes.json(), tRes.json()])
      setExpenses(Array.isArray(e) ? e : [])
      setHabits(Array.isArray(h) ? h : [])
      setTodos(Array.isArray(t) ? t : [])
      setLoading(false)
    }
    load()
  }, [])

  const regularExpenses = expenses.filter(
    e => (e.type ?? EXPENSE_TYPES.expense) === EXPENSE_TYPES.expense
  )
  const { net, creditGiven, creditReceived } = calcExpenseTotals(expenses)

  // Expense by category pie (regular expenses only)
  const expByCat = EXPENSE_CATEGORIES.map(cat => ({
    name: cat.label.split(' ')[0],
    value: regularExpenses.filter(e => e.category === cat.value).reduce((s, e) => s + e.amount, 0),
    color: cat.color,
    icon: cat.icon,
  })).filter(c => c.value > 0)

  // Expense by day bar chart (all types affect net per day)
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    const dayItems = expenses.filter(e => new Date(e.date).toDateString() === d.toDateString())
    return {
      day: d.toLocaleDateString('en', { weekday: 'short' }),
      amount: calcExpenseTotals(dayItems).net,
    }
  })

  // Habit completion rate (last 7 days)
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    const completed = habits.filter(h =>
      h.logs?.some((l: any) => new Date(l.date).toDateString() === d.toDateString())
    ).length
    return {
      day: d.toLocaleDateString('en', { weekday: 'short' }),
      completed,
      total: habits.length,
      pct: habits.length > 0 ? Math.round((completed / habits.length) * 100) : 0,
    }
  })

  // Todo stats
  const totalTodos = todos.length
  const doneTodos = todos.filter(t => t.completed).length
  const todoPriority = [
    { name: 'High', value: todos.filter(t => t.priority === 'high' && !t.completed).length, color: '#f87171' },
    { name: 'Medium', value: todos.filter(t => t.priority === 'medium' && !t.completed).length, color: '#fbbf24' },
    { name: 'Low', value: todos.filter(t => t.priority === 'low' && !t.completed).length, color: '#34d399' },
  ].filter(t => t.value > 0)

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Analytics</h1>
        <p className="text-text-muted text-sm">Understand your patterns</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card text-center">
          <p className="text-2xl font-bold text-warning">
            ₹{net.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-text-muted mt-0.5">Net outflow this month</p>
          {(creditGiven > 0 || creditReceived > 0) && (
            <p className="text-[10px] text-text-dim mt-1">
              incl. ₹{creditGiven.toLocaleString('en-IN')} given · ₹{creditReceived.toLocaleString('en-IN')} received
            </p>
          )}
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-success">
            {habits.length > 0 ? Math.round((last7.reduce((s, d) => s + d.pct, 0) / 7)) : 0}%
          </p>
          <p className="text-xs text-text-muted mt-0.5">Habit rate</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-accent">
            {totalTodos > 0 ? Math.round((doneTodos / totalTodos) * 100) : 0}%
          </p>
          <p className="text-xs text-text-muted mt-0.5">Tasks done</p>
        </div>
      </div>

      {/* Spending by day */}
      <div className="card">
        <h3 className="font-semibold mb-4">Spending Last 7 Days</h3>
        {expenses.length === 0 ? (
          <p className="text-text-dim text-sm text-center py-8">No expense data yet</p>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={days} barSize={24}>
              <XAxis dataKey="day" tick={{ fill: tickFill, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip
                contentStyle={tooltipStyle}
                itemStyle={{ color: itemColor }}
                labelStyle={{ color: labelColor }}
                formatter={(v: any) => [`₹${v.toLocaleString('en-IN')}`, 'Spent']}
              />
              <Bar dataKey="amount" fill="#7c6af7" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Expense by category */}
      {expByCat.length > 0 && (
        <div className="card">
          <h3 className="font-semibold mb-4">Expenses by Category</h3>
          <div className="flex flex-col md:flex-row items-center gap-6">
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={expByCat} cx="50%" cy="50%" innerRadius={55} outerRadius={80} dataKey="value" paddingAngle={3}>
                  {expByCat.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={
                    <ChartTooltip
                      valueFormatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`}
                    />
                  }
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="w-full md:w-48 space-y-2 flex-shrink-0">
              {expByCat.map(cat => (
                <div key={cat.name} className="flex items-center gap-2 text-sm">
                  <span>{cat.icon}</span>
                  <span className="flex-1 text-text-muted">{cat.name}</span>
                  <span className="font-medium" style={{ color: cat.color }}>
                    ₹{cat.value.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Habit consistency */}
      {habits.length > 0 && (
        <div className="card">
          <h3 className="font-semibold mb-4">Habit Consistency (7 Days)</h3>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={last7}>
              <XAxis dataKey="day" tick={{ fill: tickFill, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} hide />
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <Tooltip
                contentStyle={tooltipStyle}
                itemStyle={{ color: itemColor }}
                labelStyle={{ color: labelColor }}
                formatter={(v: any) => [`${v}%`, 'Completion']}
              />
              <Line
                type="monotone"
                dataKey="pct"
                stroke="#34d399"
                strokeWidth={2}
                dot={{ fill: '#34d399', strokeWidth: 0, r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Todo breakdown */}
      {todoPriority.length > 0 && (
        <div className="card">
          <h3 className="font-semibold mb-4">Pending Tasks by Priority</h3>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={todoPriority} layout="vertical" barSize={18}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" tick={{ fill: tickFill, fontSize: 11 }} axisLine={false} tickLine={false} width={50} />
              <Tooltip
                contentStyle={tooltipStyle}
                itemStyle={{ color: itemColor }}
                labelStyle={{ color: labelColor }}
                formatter={(v: any) => [v, 'Tasks']}
              />
              {todoPriority.map((p, i) => (
                <Bar key={p.name} dataKey="value" radius={[0, 6, 6, 0]}>
                  <Cell fill={p.color} />
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
