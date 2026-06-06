import { calcExpenseTotals, EXPENSE_CATEGORIES, EXPENSE_TYPES } from './utils'

export const BUDGET_TOTAL = 'total'

export const GOAL_TYPES = {
  spendingCap: 'spending_cap',
  habitCompletions: 'habit_completions',
  todoCompletions: 'todo_completions',
} as const

export type GoalType = (typeof GOAL_TYPES)[keyof typeof GOAL_TYPES]

export function startOfDay(d: Date = new Date()) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export function isSameDay(a: Date, b: Date) {
  return a.toDateString() === b.toDateString()
}

export function daysInMonth(month: number, year: number) {
  return new Date(year, month, 0).getDate()
}

/** Monday-based week start */
export function getWeekStart(d: Date = new Date()) {
  const date = startOfDay(d)
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  date.setDate(date.getDate() + diff)
  return date
}

export function getWeekEnd(weekStart: Date) {
  const end = new Date(weekStart)
  end.setDate(end.getDate() + 6)
  end.setHours(23, 59, 59, 999)
  return end
}

export function calcBudgetUsage(spent: number, limit: number) {
  const pct = limit > 0 ? (spent / limit) * 100 : 0
  const remaining = limit - spent
  let status: 'ok' | 'warning' | 'over' = 'ok'
  if (pct >= 100) status = 'over'
  else if (pct >= 80) status = 'warning'
  return { spent, limit, remaining, pct, status }
}

export function calcDailyAllowance(monthlyLimit: number, month: number, year: number) {
  const totalDays = daysInMonth(month, year)
  return totalDays > 0 ? monthlyLimit / totalDays : 0
}

export function getHabitStreak(
  logs: { date: Date | string; completed?: boolean }[],
  from: Date = new Date()
) {
  let streak = 0
  for (let i = 0; i < 365; i++) {
    const d = new Date(from)
    d.setDate(d.getDate() - i)
    d.setHours(0, 0, 0, 0)
    const done = logs.some(l => {
      const ld = new Date(l.date)
      ld.setHours(0, 0, 0, 0)
      return ld.getTime() === d.getTime() && l.completed !== false
    })
    if (done) streak++
    else break
  }
  return streak
}

export function isHabitDoneToday(logs: { date: Date | string }[], today = new Date()) {
  return logs.some(l => isSameDay(new Date(l.date), today))
}

type ExpenseRow = { amount: number; type?: string | null; category?: string; date: Date | string }
type HabitRow = { id: string; logs: { date: Date | string; completed?: boolean }[] }
type TodoRow = { completed: boolean; createdAt: Date | string; updatedAt?: Date | string }
type GoalRow = {
  id: string
  title: string
  type: string
  targetValue: number
  habitId?: string | null
  period: string
  month?: number | null
  year?: number | null
  weekStart?: Date | string | null
  habit?: { id: string; title: string } | null
}

export function computeGoalProgress(
  goal: GoalRow,
  ctx: {
    expenses: ExpenseRow[]
    habits: HabitRow[]
    todos: TodoRow[]
    now?: Date
  }
) {
  const now = ctx.now ?? new Date()
  const month = goal.month ?? now.getMonth() + 1
  const year = goal.year ?? now.getFullYear()

  let current = 0
  let pct = 0

  if (goal.type === GOAL_TYPES.spendingCap) {
    const monthExpenses = ctx.expenses.filter(e => {
      const d = new Date(e.date)
      return d.getMonth() + 1 === month && d.getFullYear() === year
    })
    current = calcExpenseTotals(monthExpenses).net
    pct = goal.targetValue > 0 ? Math.min((current / goal.targetValue) * 100, 100) : 0
    return {
      current,
      target: goal.targetValue,
      pct,
      /** Lower is better — invert for ring display */
      ringPct: Math.max(0, 100 - pct),
      complete: current <= goal.targetValue,
      label: `${Math.round(pct)}% of cap used`,
    }
  }

  if (goal.type === GOAL_TYPES.habitCompletions) {
    const habit = goal.habitId
      ? ctx.habits.find(h => h.id === goal.habitId)
      : null
    const logs = habit?.logs ?? ctx.habits.flatMap(h => h.logs.map(l => ({ ...l, habitId: h.id })))

    if (goal.period === 'week') {
      const ws = goal.weekStart ? startOfDay(new Date(goal.weekStart)) : getWeekStart(now)
      const we = getWeekEnd(ws)
      current = logs.filter(l => {
        const d = new Date(l.date)
        return d >= ws && d <= we && l.completed !== false
      }).length
    } else {
      current = logs.filter(l => {
        const d = new Date(l.date)
        return d.getMonth() + 1 === month && d.getFullYear() === year && l.completed !== false
      }).length
    }
    pct = goal.targetValue > 0 ? Math.min((current / goal.targetValue) * 100, 100) : 0
    return {
      current,
      target: goal.targetValue,
      pct,
      ringPct: pct,
      complete: current >= goal.targetValue,
      label: `${current}/${goal.targetValue} days`,
    }
  }

  if (goal.type === GOAL_TYPES.todoCompletions) {
    if (goal.period === 'week') {
      const ws = goal.weekStart ? startOfDay(new Date(goal.weekStart)) : getWeekStart(now)
      const we = getWeekEnd(ws)
      current = ctx.todos.filter(t => {
        if (!t.completed) return false
        const d = new Date(t.updatedAt ?? t.createdAt)
        return d >= ws && d <= we
      }).length
    } else {
      current = ctx.todos.filter(t => {
        if (!t.completed) return false
        const d = new Date(t.updatedAt ?? t.createdAt)
        return d.getMonth() + 1 === month && d.getFullYear() === year
      }).length
    }
    pct = goal.targetValue > 0 ? Math.min((current / goal.targetValue) * 100, 100) : 0
    return {
      current,
      target: goal.targetValue,
      pct,
      ringPct: pct,
      complete: current >= goal.targetValue,
      label: `${current}/${goal.targetValue} done`,
    }
  }

  return { current: 0, target: goal.targetValue, pct: 0, ringPct: 0, complete: false, label: '' }
}

export function getCategoryLabel(category: string) {
  if (category === BUDGET_TOTAL) return 'Total spending'
  return EXPENSE_CATEGORIES.find(c => c.value === category)?.label ?? category
}

export function filterRegularExpenses(expenses: ExpenseRow[]) {
  return expenses.filter(e => (e.type ?? EXPENSE_TYPES.expense) === EXPENSE_TYPES.expense)
}

export function sumCategorySpend(expenses: ExpenseRow[], category: string) {
  if (category === BUDGET_TOTAL) return calcExpenseTotals(expenses).net
  return filterRegularExpenses(expenses)
    .filter(e => e.category === category)
    .reduce((s, e) => s + e.amount, 0)
}
