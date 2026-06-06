import { describe, expect, it, beforeEach } from 'vitest'
import { GET } from '@/app/api/today/route'
import { POST as habitPost } from '@/app/api/habits/route'
import { POST as todoPost } from '@/app/api/todos/route'
import { POST as budgetPost } from '@/app/api/budgets/route'
import { POST as goalPost } from '@/app/api/goals/route'
import { mockAuthenticatedSession, mockUnauthenticatedSession, parseJson } from '../helpers/auth'
import { BUDGET_TOTAL, GOAL_TYPES } from '@/lib/life-metrics'

describe('Today API', () => {
  beforeEach(() => mockAuthenticatedSession())

  it('GET returns 401 when unauthenticated', async () => {
    mockUnauthenticatedSession()
    const res = await GET()
    expect(res.status).toBe(401)
  })

  it('GET returns today dashboard payload', async () => {
    await habitPost(
      new Request('http://localhost/api/habits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Stretch' }),
      })
    )
    await todoPost(
      new Request('http://localhost/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Due task', dueDate: new Date().toISOString() }),
      })
    )

    const now = new Date()
    await budgetPost(
      new Request('http://localhost/api/budgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: BUDGET_TOTAL,
          amount: 10000,
          month: now.getMonth() + 1,
          year: now.getFullYear(),
        }),
      })
    )
    await goalPost(
      new Request('http://localhost/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Monthly cap',
          type: GOAL_TYPES.spendingCap,
          targetValue: 8000,
        }),
      })
    )

    const res = await GET()
    expect(res.status).toBe(200)
    const data = await parseJson<{
      habits: unknown[]
      habitsTotal: number
      todos: { dueToday: unknown[]; overdue: unknown[] }
      spending: { dailyAllowance: number | null }
      budgets: unknown[]
      goals: { progress: unknown }[]
    }>(res)

    expect(data.habitsTotal).toBeGreaterThanOrEqual(1)
    expect(data.spending.dailyAllowance).not.toBeNull()
    expect(data.budgets.length).toBeGreaterThanOrEqual(1)
    expect(data.goals.length).toBeGreaterThanOrEqual(1)
    expect(data.goals[0].progress).toBeDefined()
  })
})
