// src/app/api/expenses/route.ts
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { EXPENSE_TYPES } from '@/lib/utils'

const schema = z.object({
  title: z.string().min(1),
  amount: z.number().positive(),
  category: z.string().optional(),
  type: z.enum([EXPENSE_TYPES.expense, EXPENSE_TYPES.creditGiven, EXPENSE_TYPES.creditReceived]).optional(),
  personName: z.string().optional(),
  date: z.string(),
  note: z.string().optional(),
})

export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const month = searchParams.get('month')
  const year = searchParams.get('year')

  let dateFilter = {}
  if (month && year) {
    const start = new Date(parseInt(year), parseInt(month) - 1, 1)
    const end = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59)
    dateFilter = { gte: start, lte: end }
  }

  const expenses = await prisma.expense.findMany({
    where: {
      userId: session.user.id,
      ...(Object.keys(dateFilter).length ? { date: dateFilter } : {}),
    },
    orderBy: { date: 'desc' },
  })

  return NextResponse.json(expenses)
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const data = schema.parse(body)
    const type = data.type ?? EXPENSE_TYPES.expense

    const expense = await prisma.expense.create({
      data: {
        title: data.title,
        amount: data.amount,
        category: data.category ?? (type === EXPENSE_TYPES.expense ? 'other' : type),
        type,
        personName: data.personName?.trim() || null,
        note: data.note?.trim() || null,
        userId: session.user.id,
        date: new Date(data.date),
      },
    })

    return NextResponse.json(expense, { status: 201 })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0].message }, { status: 400 })
    }
    console.error('[POST /api/expenses]', err)
    const message = err instanceof Error ? err.message : 'Server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  await prisma.expense.deleteMany({ where: { id, userId: session.user.id } })
  return NextResponse.json({ success: true })
}
