// src/app/api/habits/log/route.ts
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { habitId, date, completed } = await req.json()

  const dateObj = new Date(date)
  dateObj.setHours(0, 0, 0, 0)

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if (dateObj.getTime() !== today.getTime()) {
    return NextResponse.json({ error: 'You can only update today\'s habit log' }, { status: 400 })
  }

  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId: session.user.id },
  })
  if (!habit) return NextResponse.json({ error: 'Habit not found' }, { status: 404 })

  if (!completed) {
    await prisma.habitLog.deleteMany({
      where: { habitId, userId: session.user.id, date: dateObj },
    })
    return NextResponse.json({ success: true })
  }

  const log = await prisma.habitLog.upsert({
    where: { habitId_date: { habitId, date: dateObj } },
    create: { habitId, userId: session.user.id, date: dateObj, completed: true },
    update: { completed: true },
  })

  return NextResponse.json(log)
}
