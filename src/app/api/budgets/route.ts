import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { calcBudgetUsage, sumCategorySpend, BUDGET_TOTAL } from '@/lib/life-metrics'
import { calcExpenseTotals, EXPENSE_CATEGORIES } from '@/lib/utils'

const schema = z.object({
  category: z.string().min(1),
  amount: z.number().positive(),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000),
})

export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const month = parseInt(searchParams.get('month') ?? String(new Date().getMonth() + 1))
  const year = parseInt(searchParams.get('year') ?? String(new Date().getFullYear()))

  const [budgets, expenses] = await Promise.all([
    prisma.budget.findMany({
      where: { userId: session.user.id, month, year },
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
  ])

  const withUsage = budgets.map(b => {
    const spent = sumCategorySpend(expenses, b.category)
    const usage = calcBudgetUsage(spent, b.amount)
    const meta = b.category === BUDGET_TOTAL
      ? { label: 'Total spending', icon: '💰' }
      : EXPENSE_CATEGORIES.find(c => c.value === b.category) ?? { label: b.category, icon: '📊', value: b.category, color: '#6b7280' }

    return {
      ...b,
      spent,
      remaining: usage.remaining,
      pct: usage.pct,
      status: usage.status,
      label: meta.label,
      icon: meta.icon,
    }
  })

  return NextResponse.json(withUsage)
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const data = schema.parse(await req.json())

    const budget = await prisma.budget.upsert({
      where: {
        userId_category_month_year: {
          userId: session.user.id,
          category: data.category,
          month: data.month,
          year: data.year,
        },
      },
      create: { ...data, userId: session.user.id },
      update: { amount: data.amount },
    })

    return NextResponse.json(budget, { status: 201 })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 })
    }
    console.error('[POST /api/budgets]', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  await prisma.budget.deleteMany({ where: { id, userId: session.user.id } })
  return NextResponse.json({ success: true })
}
