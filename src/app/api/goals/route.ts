import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { computeGoalProgress, getWeekStart, GOAL_TYPES, startOfDay } from '@/lib/life-metrics'

const schema = z.object({
  title: z.string().min(1),
  type: z.enum([
    GOAL_TYPES.spendingCap,
    GOAL_TYPES.habitCompletions,
    GOAL_TYPES.todoCompletions,
  ]),
  targetValue: z.number().positive(),
  habitId: z.string().optional().nullable(),
  period: z.enum(['month', 'week']).optional(),
  month: z.number().int().min(1).max(12).optional(),
  year: z.number().int().min(2000).optional(),
})

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()
  const weekStart = getWeekStart(now)

  const [goals, expenses, habits, todos] = await Promise.all([
    prisma.goal.findMany({
      where: { userId: session.user.id },
      include: { habit: { select: { id: true, title: true, icon: true, color: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.expense.findMany({
      where: {
        userId: session.user.id,
        date: {
          gte: new Date(year, month - 1, 1),
          lte: new Date(year, month, 0, 23, 59, 59),
        },
      },
    }),
    prisma.habit.findMany({
      where: { userId: session.user.id },
      include: { logs: true },
    }),
    prisma.todo.findMany({ where: { userId: session.user.id } }),
  ])

  const activeGoals = goals.filter(g => {
    if (g.period === 'week') {
      const ws = g.weekStart ? startOfDay(new Date(g.weekStart)) : weekStart
      return ws.getTime() === weekStart.getTime()
    }
    return g.month === month && g.year === year
  })

  const withProgress = activeGoals.map(goal => ({
    ...goal,
    progress: computeGoalProgress(goal, { expenses, habits, todos, now }),
  }))

  return NextResponse.json(withProgress)
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = schema.parse(await req.json())
    const now = new Date()
    const period = body.period ?? 'month'

    const goal = await prisma.goal.create({
      data: {
        userId: session.user.id,
        title: body.title,
        type: body.type,
        targetValue: body.targetValue,
        habitId: body.habitId || null,
        period,
        month: period === 'month' ? (body.month ?? now.getMonth() + 1) : null,
        year: period === 'month' ? (body.year ?? now.getFullYear()) : null,
        weekStart: period === 'week' ? getWeekStart(now) : null,
      },
      include: { habit: { select: { id: true, title: true, icon: true, color: true } } },
    })

    return NextResponse.json(goal, { status: 201 })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 })
    }
    console.error('[POST /api/goals]', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  await prisma.goal.deleteMany({ where: { id, userId: session.user.id } })
  return NextResponse.json({ success: true })
}
