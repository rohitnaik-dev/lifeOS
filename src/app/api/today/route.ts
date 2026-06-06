import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import {
  BUDGET_TOTAL,
  calcBudgetUsage,
  calcDailyAllowance,
  computeGoalProgress,
  getHabitStreak,
  isHabitDoneToday,
  startOfDay,
  sumCategorySpend,
} from '@/lib/life-metrics'
import { calcExpenseTotals, EXPENSE_CATEGORIES } from '@/lib/utils'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const now = new Date()
  const today = startOfDay(now)
  const month = now.getMonth() + 1
  const year = now.getFullYear()
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const monthStart = new Date(year, month - 1, 1)
  const monthEnd = new Date(year, month, 0, 23, 59, 59)

  const [habits, todos, allTodos, monthExpenses, todayExpenses, budgets, goals] = await Promise.all([
    prisma.habit.findMany({
      where: { userId: session.user.id },
      include: { logs: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.todo.findMany({
      where: { userId: session.user.id, completed: false },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    }),
    prisma.todo.findMany({ where: { userId: session.user.id } }),
    prisma.expense.findMany({
      where: { userId: session.user.id, date: { gte: monthStart, lte: monthEnd } },
    }),
    prisma.expense.findMany({
      where: {
        userId: session.user.id,
        date: { gte: today, lt: tomorrow },
      },
    }),
    prisma.budget.findMany({
      where: { userId: session.user.id, month, year },
    }),
    prisma.goal.findMany({
      where: { userId: session.user.id },
      include: { habit: { select: { id: true, title: true, icon: true, color: true } } },
      orderBy: { createdAt: 'desc' },
    }),
  ])

  const habitItems = habits.map(h => ({
    id: h.id,
    title: h.title,
    icon: h.icon,
    color: h.color,
    streak: getHabitStreak(h.logs, now),
    doneToday: isHabitDoneToday(h.logs, now),
  }))

  const overdueTodos = todos.filter(t => t.dueDate && new Date(t.dueDate) < today)
  const dueTodayTodos = todos.filter(
    t => t.dueDate && startOfDay(new Date(t.dueDate)).getTime() === today.getTime()
  )
  const otherPending = todos.filter(t => {
    if (!t.dueDate) return true
    const d = startOfDay(new Date(t.dueDate))
    return d.getTime() > today.getTime()
  })

  const todayNet = calcExpenseTotals(todayExpenses).net
  const totalBudget = budgets.find(b => b.category === BUDGET_TOTAL)
  const dailyAllowance = totalBudget
    ? calcDailyAllowance(totalBudget.amount, month, year)
    : null

  const budgetSummary = budgets.map(b => {
    const spent = sumCategorySpend(monthExpenses, b.category)
    const usage = calcBudgetUsage(spent, b.amount)
    const meta = b.category === BUDGET_TOTAL
      ? { label: 'Total', icon: '💰' }
      : EXPENSE_CATEGORIES.find(c => c.value === b.category) ?? { label: b.category, icon: '📊' }
    return {
      id: b.id,
      category: b.category,
      label: meta.label,
      icon: meta.icon,
      ...usage,
    }
  })

  const alerts = budgetSummary.filter(b => b.status === 'warning' || b.status === 'over')

  const goalsWithProgress = goals
    .filter(g => g.period === 'month' && g.month === month && g.year === year)
    .slice(0, 4)
    .map(g => ({
      id: g.id,
      title: g.title,
      type: g.type,
      habit: g.habit,
      progress: computeGoalProgress(g, {
        expenses: monthExpenses,
        habits,
        todos: allTodos,
        now,
      }),
    }))

  return NextResponse.json({
    date: now.toISOString(),
    habits: habitItems,
    habitsDone: habitItems.filter(h => h.doneToday).length,
    habitsTotal: habits.length,
    todos: {
      overdue: overdueTodos,
      dueToday: dueTodayTodos,
      other: otherPending.slice(0, 5),
      overdueCount: overdueTodos.length,
      dueTodayCount: dueTodayTodos.length,
    },
    spending: {
      today: todayNet,
      dailyAllowance,
      monthNet: calcExpenseTotals(monthExpenses).net,
    },
    budgets: budgetSummary,
    alerts,
    goals: goalsWithProgress,
  })
}
