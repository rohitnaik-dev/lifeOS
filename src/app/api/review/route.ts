import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import {
  calcExpenseTotals,
  EXPENSE_CATEGORIES,
  EXPENSE_TYPES,
} from '@/lib/utils'
import {
  getWeekEnd,
  getWeekStart,
  startOfDay,
} from '@/lib/life-metrics'

function parseWeekStart(param: string | null) {
  if (param) {
    const d = startOfDay(new Date(param))
    if (!Number.isNaN(d.getTime())) return getWeekStart(d)
  }
  return getWeekStart(new Date())
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const weekStart = parseWeekStart(searchParams.get('weekStart'))
  const weekEnd = getWeekEnd(weekStart)

  const [expenses, habits, todos, review] = await Promise.all([
    prisma.expense.findMany({
      where: {
        userId: session.user.id,
        date: { gte: weekStart, lte: weekEnd },
      },
    }),
    prisma.habit.findMany({
      where: { userId: session.user.id },
      include: { logs: { where: { date: { gte: weekStart, lte: weekEnd } } } },
    }),
    prisma.todo.findMany({
      where: {
        userId: session.user.id,
        createdAt: { lte: weekEnd },
      },
    }),
    prisma.weeklyReview.findUnique({
      where: {
        userId_weekStart: { userId: session.user.id, weekStart },
      },
    }),
  ])

  const { net, regular, creditGiven, creditReceived } = calcExpenseTotals(expenses)
  const regularExpenses = expenses.filter(
    e => (e.type ?? EXPENSE_TYPES.expense) === EXPENSE_TYPES.expense
  )

  const topCategories = EXPENSE_CATEGORIES.map(cat => ({
    ...cat,
    total: regularExpenses.filter(e => e.category === cat.value).reduce((s, e) => s + e.amount, 0),
  }))
    .filter(c => c.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 5)

  const habitStats = habits.map(h => {
    const daysInWeek = 7
    const completed = h.logs.filter(l => l.completed).length
    return {
      id: h.id,
      title: h.title,
      icon: h.icon,
      color: h.color,
      completed,
      total: daysInWeek,
      pct: Math.round((completed / daysInWeek) * 100),
    }
  })

  const todosCreated = todos.filter(t => {
    const c = new Date(t.createdAt)
    return c >= weekStart && c <= weekEnd
  }).length

  const todosCompleted = todos.filter(t => {
    if (!t.completed) return false
    const u = new Date(t.updatedAt)
    return u >= weekStart && u <= weekEnd
  }).length

  return NextResponse.json({
    weekStart: weekStart.toISOString(),
    weekEnd: weekEnd.toISOString(),
    note: review?.note ?? '',
    reviewId: review?.id ?? null,
    spending: { net, regular, creditGiven, creditReceived },
    topCategories,
    habitStats,
    todos: { created: todosCreated, completed: todosCompleted },
  })
}

const noteSchema = z.object({
  note: z.string().max(2000),
  weekStart: z.string().optional(),
})

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = noteSchema.parse(await req.json())
    const weekStart = body.weekStart ? parseWeekStart(body.weekStart) : getWeekStart(new Date())

    const review = await prisma.weeklyReview.upsert({
      where: {
        userId_weekStart: { userId: session.user.id, weekStart },
      },
      create: {
        userId: session.user.id,
        weekStart,
        note: body.note.trim() || null,
      },
      update: { note: body.note.trim() || null },
    })

    return NextResponse.json(review)
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 })
    }
    console.error('[POST /api/review]', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
