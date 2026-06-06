'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import {
  Flame, CheckCircle2, Circle, AlertTriangle, Plus, Wallet,
  Target, Sparkles, ChevronRight, X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { formatCurrency, EXPENSE_CATEGORIES, EXPENSE_TYPES } from '@/lib/utils'
import { GOAL_TYPES } from '@/lib/life-metrics'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { BudgetBar } from '@/components/ui/BudgetBar'
import { getRandomHabitMessage } from '@/lib/habit-messages'
import { cn } from '@/lib/utils'

interface TodayData {
  habits: { id: string; title: string; icon: string; color: string; streak: number; doneToday: boolean }[]
  habitsDone: number
  habitsTotal: number
  todos: {
    overdue: { id: string; title: string; priority: string; dueDate: string }[]
    dueToday: { id: string; title: string; priority: string; dueDate: string }[]
    other: { id: string; title: string; priority: string }[]
    overdueCount: number
    dueTodayCount: number
  }
  spending: { today: number; dailyAllowance: number | null; monthNet: number }
  budgets: { id: string; category: string; label: string; icon: string; spent: number; limit: number; remaining: number; status: string }[]
  alerts: { label: string; icon: string; status: string; pct: number }[]
  goals: {
    id: string
    title: string
    type: string
    habit?: { icon: string; color: string } | null
    progress: { ringPct: number; label: string; complete: boolean }
  }[]
}

const priorityDot = (p: string) =>
  p === 'high' ? 'bg-danger' : p === 'medium' ? 'bg-warning' : 'bg-success'

export default function DashboardPage() {
  const { data: session } = useSession()
  const [data, setData] = useState<TodayData | null>(null)
  const [loading, setLoading] = useState(true)
  const [showExpense, setShowExpense] = useState(false)
  const [showGoal, setShowGoal] = useState(false)
  const [habitsList, setHabitsList] = useState<{ id: string; title: string; icon: string }[]>([])
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    amount: '',
    category: 'food',
  })
  const [goalForm, setGoalForm] = useState({
    title: '',
    type: GOAL_TYPES.spendingCap as string,
    targetValue: '',
    habitId: '',
    period: 'month' as 'month' | 'week',
  })
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    const res = await fetch('/api/today')
    if (res.ok) setData(await res.json())
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    fetch('/api/habits').then(r => r.json()).then(h => {
      if (Array.isArray(h)) setHabitsList(h.map((x: { id: string; title: string; icon: string }) => ({
        id: x.id, title: x.title, icon: x.icon,
      })))
    })
  }, [load])

  useEffect(() => {
    if (!data?.alerts?.length) return
    const over = data.alerts.filter(a => a.status === 'over')
    if (over.length) {
      toast.error(`${over[0].label} budget exceeded`, { id: 'budget-over' })
    }
  }, [data?.alerts])

  const toggleHabit = async (habitId: string, doneToday: boolean) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const completed = !doneToday

    setData(prev => {
      if (!prev) return prev
      return {
        ...prev,
        habits: prev.habits.map(h =>
          h.id === habitId ? { ...h, doneToday: completed } : h
        ),
        habitsDone: prev.habitsDone + (completed ? 1 : -1),
      }
    })

    const res = await fetch('/api/habits/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ habitId, date: today.toISOString(), completed }),
    })

    if (!res.ok) {
      toast.error('Could not update habit')
      load()
    } else if (completed) {
      toast.success(getRandomHabitMessage())
    }
  }

  const completeTodo = async (id: string) => {
    setData(prev => {
      if (!prev) return prev
      return {
        ...prev,
        todos: {
          ...prev.todos,
          overdue: prev.todos.overdue.filter(t => t.id !== id),
          dueToday: prev.todos.dueToday.filter(t => t.id !== id),
          other: prev.todos.other.filter(t => t.id !== id),
          overdueCount: prev.todos.overdue.filter(t => t.id !== id).length,
          dueTodayCount: prev.todos.dueToday.filter(t => t.id !== id).length,
        },
      }
    })

    const res = await fetch('/api/todos', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, completed: true }),
    })
    if (res.ok) toast.success('Task done!')
    else { toast.error('Failed'); load() }
  }

  const submitExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: expenseForm.title,
        amount: parseFloat(expenseForm.amount),
        category: expenseForm.category,
        type: EXPENSE_TYPES.expense,
        date: new Date().toISOString().split('T')[0],
      }),
    })
    setSubmitting(false)
    if (res.ok) {
      toast.success('Expense logged')
      setShowExpense(false)
      setExpenseForm({ title: '', amount: '', category: 'food' })
      load()
    } else toast.error('Failed to log expense')
  }

  const submitGoal = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const res = await fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: goalForm.title,
        type: goalForm.type,
        targetValue: parseFloat(goalForm.targetValue),
        habitId: goalForm.type === GOAL_TYPES.habitCompletions ? goalForm.habitId || null : null,
        period: goalForm.period,
      }),
    })
    setSubmitting(false)
    if (res.ok) {
      toast.success('Goal created')
      setShowGoal(false)
      setGoalForm({ title: '', type: GOAL_TYPES.spendingCap, targetValue: '', habitId: '', period: 'month' })
      load()
    } else toast.error('Failed to create goal')
  }

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const firstName = session?.user?.name?.split(' ')[0] || 'there'

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
      </div>
    )
  }

  const totalBudget = data?.budgets.find(b => b.category === 'total')

  return (
    <div className="space-y-5 animate-fade-in max-w-2xl mx-auto">
      {/* Header */}
      <div>
        <p className="text-text-muted text-sm">
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
        <h1 className="text-2xl md:text-3xl font-bold mt-0.5">
          {greeting}, <span className="text-gradient">{firstName}</span>
        </h1>
        <p className="text-sm text-text-muted mt-1">Here&apos;s your focus for today</p>
      </div>

      {/* Budget alerts */}
      {data?.alerts && data.alerts.length > 0 && (
        <div className="space-y-2">
          {data.alerts.map((a, i) => (
            <div
              key={i}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-xl border text-sm',
                a.status === 'over'
                  ? 'bg-danger/10 border-danger/30 text-danger'
                  : 'bg-warning/10 border-warning/30 text-warning'
              )}
            >
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>
                {a.icon} <strong>{a.label}</strong>{' '}
                {a.status === 'over' ? 'is over budget' : `at ${Math.round(a.pct)}% — almost at limit`}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Today spend */}
      <div className="card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-text-muted uppercase tracking-wide">Today&apos;s spending</p>
            <p className="text-2xl font-bold text-warning mt-0.5">
              {formatCurrency(data?.spending.today ?? 0)}
            </p>
            {data?.spending.dailyAllowance != null ? (
              <p className="text-xs text-text-muted mt-1">
                Daily allowance: {formatCurrency(data.spending.dailyAllowance)}
                {(data.spending.today ?? 0) > data.spending.dailyAllowance && (
                  <span className="text-danger ml-1">· over today</span>
                )}
              </p>
            ) : (
              <Link href="/dashboard/expenses" className="text-xs text-accent hover:underline mt-1 inline-block">
                Set a monthly budget →
              </Link>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowExpense(true)}
            className="btn-primary flex items-center gap-1.5 text-sm py-2 px-3"
          >
            <Plus className="w-4 h-4" /> Log
          </button>
        </div>
        {totalBudget && (
          <div className="mt-4 pt-4 border-t border-border">
            <BudgetBar
              label={totalBudget.label}
              icon={totalBudget.icon}
              spent={totalBudget.spent}
              limit={totalBudget.limit}
              status={totalBudget.status as 'ok' | 'warning' | 'over'}
            />
          </div>
        )}
      </div>

      {/* Habits */}
      <section className="card">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-success" />
            <h2 className="font-semibold">Habits</h2>
            <span className="text-xs text-text-muted">
              {data?.habitsDone}/{data?.habitsTotal}
            </span>
          </div>
          <Link href="/dashboard/habits" className="text-xs text-accent">All</Link>
        </div>
        {!data?.habits.length ? (
          <p className="text-sm text-text-dim text-center py-4">
            No habits yet.{' '}
            <Link href="/dashboard/habits" className="text-accent">Add one</Link>
          </p>
        ) : (
          <div className="space-y-2">
            {data.habits.map(h => (
              <button
                key={h.id}
                type="button"
                onClick={() => toggleHabit(h.id, h.doneToday)}
                className={cn(
                  'w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left',
                  h.doneToday
                    ? 'bg-success/10 border-success/30'
                    : 'bg-surface/50 border-border hover:border-accent/40'
                )}
              >
                <span className="text-xl">{h.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className={cn('font-medium text-sm', h.doneToday && 'line-through text-text-muted')}>
                    {h.title}
                  </p>
                  {h.streak > 0 && (
                    <p className="text-xs text-text-muted flex items-center gap-1 mt-0.5">
                      <Flame className="w-3 h-3 text-warning" /> {h.streak} day streak
                    </p>
                  )}
                </div>
                {h.doneToday
                  ? <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
                  : <Circle className="w-5 h-5 text-text-dim flex-shrink-0" />}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Todos */}
      <section className="card">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-info" />
            <h2 className="font-semibold">Tasks</h2>
            {(data?.todos.overdueCount ?? 0) > 0 && (
              <span className="text-xs bg-danger/15 text-danger px-2 py-0.5 rounded-lg">
                {data?.todos.overdueCount} overdue
              </span>
            )}
          </div>
          <Link href="/dashboard/todos" className="text-xs text-accent">All</Link>
        </div>

        {[...(data?.todos.overdue ?? []), ...(data?.todos.dueToday ?? []), ...(data?.todos.other ?? [])].length === 0 ? (
          <p className="text-sm text-text-dim text-center py-4">All caught up! 🎉</p>
        ) : (
          <div className="space-y-1.5">
            {data?.todos.overdue.map(t => (
              <TodoRow key={t.id} todo={t} overdue onComplete={completeTodo} />
            ))}
            {data?.todos.dueToday.map(t => (
              <TodoRow key={t.id} todo={t} dueToday onComplete={completeTodo} />
            ))}
            {data?.todos.other.map(t => (
              <TodoRow key={t.id} todo={t} onComplete={completeTodo} />
            ))}
          </div>
        )}
      </section>

      {/* Goals */}
      <section className="card">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent" />
            <h2 className="font-semibold">Goals</h2>
          </div>
          <button type="button" onClick={() => setShowGoal(true)} className="text-xs text-accent">
            + Add goal
          </button>
        </div>
        {!data?.goals.length ? (
          <p className="text-sm text-text-dim text-center py-3">
            Set a spending cap, habit target, or todo goal
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {data.goals.map(g => (
              <div key={g.id} className="flex items-center gap-3 p-3 rounded-xl bg-surface/50 border border-border">
                <ProgressRing
                  pct={g.progress.ringPct}
                  color={g.progress.complete ? '#34d399' : '#7c6af7'}
                  size={48}
                  stroke={4}
                >
                  {Math.round(g.progress.ringPct)}%
                </ProgressRing>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold truncate">{g.title}</p>
                  <p className="text-[10px] text-text-muted">{g.progress.label}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Weekly review CTA */}
      <Link
        href="/dashboard/review"
        className="interactive-link p-4"
      >
        <div className="w-10 h-10 rounded-xl bg-accent/15 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-accent" />
        </div>
        <div className="flex-1">
          <p className="font-semibold text-sm">Weekly Review</p>
          <p className="text-xs text-text-muted">Reflect on your week & write what went well</p>
        </div>
        <ChevronRight className="w-4 h-4 text-text-muted" />
      </Link>

      {/* Quick expense modal */}
      {showExpense && (
        <Modal title="Log expense" onClose={() => setShowExpense(false)}>
          <form onSubmit={submitExpense} className="space-y-4">
            <div>
              <label className="label">What did you spend on?</label>
              <input
                className="input"
                placeholder="Coffee, groceries…"
                value={expenseForm.title}
                onChange={e => setExpenseForm(f => ({ ...f, title: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="label">Amount (₹)</label>
              <input
                type="number"
                className="input"
                placeholder="0"
                min="1"
                step="any"
                value={expenseForm.amount}
                onChange={e => setExpenseForm(f => ({ ...f, amount: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="label">Category</label>
              <div className="flex flex-wrap gap-2">
                {EXPENSE_CATEGORIES.slice(0, 6).map(c => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setExpenseForm(f => ({ ...f, category: c.value }))}
                    className={cn(
                      'chip text-xs',
                      expenseForm.category === c.value ? 'chip-active' : 'chip-inactive'
                    )}
                  >
                    {c.icon} {c.label.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Saving…' : 'Log expense'}
            </button>
          </form>
        </Modal>
      )}

      {/* Add goal modal */}
      {showGoal && (
        <Modal title="New goal" onClose={() => setShowGoal(false)}>
          <form onSubmit={submitGoal} className="space-y-4">
            <div>
              <label className="label">Goal name</label>
              <input
                className="input"
                placeholder="Save ₹10,000, Exercise 20 days…"
                value={goalForm.title}
                onChange={e => setGoalForm(f => ({ ...f, title: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="label">Type</label>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { value: GOAL_TYPES.spendingCap, label: 'Spending cap (max ₹/month)' },
                  { value: GOAL_TYPES.habitCompletions, label: 'Habit completions (days/month)' },
                  { value: GOAL_TYPES.todoCompletions, label: 'Todos completed' },
                ].map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setGoalForm(f => ({ ...f, type: opt.value }))}
                    className={cn(
                      'text-left px-3 py-2 rounded-xl text-sm border transition-all',
                      goalForm.type === opt.value
                        ? 'border-accent bg-accent/10 text-accent'
                        : 'border-border text-text-muted hover:border-accent/30'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            {goalForm.type === GOAL_TYPES.habitCompletions && habitsList.length > 0 && (
              <div>
                <label className="label">Habit</label>
                <select
                  className="input"
                  value={goalForm.habitId}
                  onChange={e => setGoalForm(f => ({ ...f, habitId: e.target.value }))}
                  required
                >
                  <option value="">Select habit</option>
                  {habitsList.map(h => (
                    <option key={h.id} value={h.id}>{h.icon} {h.title}</option>
                  ))}
                </select>
              </div>
            )}
            {goalForm.type === GOAL_TYPES.todoCompletions && (
              <div>
                <label className="label">Period</label>
                <div className="flex gap-2">
                  {(['month', 'week'] as const).map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setGoalForm(f => ({ ...f, period: p }))}
                      className={cn('chip flex-1', goalForm.period === p ? 'chip-active' : 'chip-inactive')}
                    >
                      This {p}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <label className="label">Target</label>
              <input
                type="number"
                className="input"
                placeholder={goalForm.type === GOAL_TYPES.spendingCap ? '10000' : '20'}
                min="1"
                value={goalForm.targetValue}
                onChange={e => setGoalForm(f => ({ ...f, targetValue: e.target.value }))}
                required
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Creating…' : 'Create goal'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  )
}

function TodoRow({
  todo,
  overdue,
  dueToday,
  onComplete,
}: {
  todo: { id: string; title: string; priority: string }
  overdue?: boolean
  dueToday?: boolean
  onComplete: (id: string) => void
}) {
  return (
    <div className="flex items-center gap-3 py-2 px-1">
      <button
        type="button"
        onClick={() => onComplete(todo.id)}
        className="text-text-dim hover:text-success transition-colors flex-shrink-0"
        aria-label={`Complete ${todo.title}`}
      >
        <Circle className="w-5 h-5" />
      </button>
      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${priorityDot(todo.priority)}`} />
      <p className="text-sm flex-1 min-w-0 truncate">{todo.title}</p>
      {overdue && <span className="text-[10px] text-danger font-medium">Overdue</span>}
      {dueToday && !overdue && <span className="text-[10px] text-info font-medium">Today</span>}
    </div>
  )
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md bg-bg-card border border-border rounded-2xl p-5 animate-slide-up shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg">{title}</h3>
          <button type="button" onClick={onClose} className="btn-icon" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
