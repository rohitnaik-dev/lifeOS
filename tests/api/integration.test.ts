/**
 * End-to-end flow across all modules (mock DB).
 */
import { describe, expect, it, beforeEach } from 'vitest'
import { POST as registerPost } from '@/app/api/auth/register/route'
import { GET as expensesGet, POST as expensePost, DELETE as expenseDelete } from '@/app/api/expenses/route'
import { GET as habitsGet, POST as habitPost } from '@/app/api/habits/route'
import { POST as habitLogPost } from '@/app/api/habits/log/route'
import { GET as todosGet, POST as todoPost, PATCH as todoPatch, DELETE as todoDelete } from '@/app/api/todos/route'
import { GET as budgetsGet, POST as budgetPost } from '@/app/api/budgets/route'
import { GET as goalsGet, POST as goalPost } from '@/app/api/goals/route'
import { GET as reviewGet, POST as reviewPost } from '@/app/api/review/route'
import { GET as todayGet } from '@/app/api/today/route'
import { getServerSession } from 'next-auth'
import { vi } from 'vitest'
import { jsonRequest, parseJson } from '../helpers/auth'
import { TEST_USER_ID, TEST_USER_EMAIL } from '../setup'
import { BUDGET_TOTAL, GOAL_TYPES } from '@/lib/life-metrics'
import { EXPENSE_TYPES } from '@/lib/utils'

describe('Full LifeOS module integration', () => {
  beforeEach(() => {
    vi.mocked(getServerSession).mockResolvedValue({
      user: { id: TEST_USER_ID, email: TEST_USER_EMAIL, name: 'Integration' },
      expires: new Date(Date.now() + 86400000).toISOString(),
    })
  })

  it('runs register → expenses → habits → todos → budgets → goals → review → today', async () => {
    // 1. Register (separate user)
    const reg = await registerPost(
      jsonRequest('http://localhost/api/auth/register', 'POST', {
        name: 'Integration User',
        email: 'brand-new@lifeos.dev',
        password: 'securepass99',
      })
    )
    expect(reg.status).toBe(201)

    const now = new Date()
    const month = now.getMonth() + 1
    const year = now.getFullYear()
    const dateStr = now.toISOString().split('T')[0]
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // 2. Expenses
    const exp1 = await expensePost(
      jsonRequest('http://localhost/api/expenses', 'POST', {
        title: 'Integration lunch',
        amount: 200,
        category: 'food',
        date: dateStr,
      })
    )
    expect(exp1.status).toBe(201)

    const credit = await expensePost(
      jsonRequest('http://localhost/api/expenses', 'POST', {
        title: 'Given to friend',
        amount: 100,
        type: EXPENSE_TYPES.creditGiven,
        personName: 'Friend',
        date: dateStr,
      })
    )
    expect(credit.status).toBe(201)

    const expenses = await parseJson<{ amount: number }[]>(
      await expensesGet(new Request(`http://localhost/api/expenses?month=${month}&year=${year}`))
    )
    expect(expenses.length).toBeGreaterThanOrEqual(2)

    // 3. Habits
    const habitRes = await habitPost(
      jsonRequest('http://localhost/api/habits', 'POST', { title: 'Integration habit', icon: '✅' })
    )
    const { id: habitId } = await parseJson<{ id: string }>(habitRes)

    const logRes = await habitLogPost(
      jsonRequest('http://localhost/api/habits/log', 'POST', {
        habitId,
        date: today.toISOString(),
        completed: true,
      })
    )
    expect(logRes.status).toBe(200)

    const habits = await parseJson<{ logs: { completed: boolean }[] }[]>(await habitsGet())
    expect(habits.some(h => h.logs?.length > 0)).toBe(true)

    // 4. Todos
    const todoRes = await todoPost(
      jsonRequest('http://localhost/api/todos', 'POST', {
        title: 'Integration todo',
        priority: 'high',
        dueDate: dateStr,
      })
    )
    const { id: todoId } = await parseJson<{ id: string }>(todoRes)

    await todoPatch(jsonRequest('http://localhost/api/todos', 'PATCH', { id: todoId, completed: true }))

    const todos = await parseJson<{ completed: boolean }[]>(await todosGet())
    expect(todos.find(t => t.completed)).toBeDefined()

    // 5. Budgets
    await budgetPost(
      jsonRequest('http://localhost/api/budgets', 'POST', {
        category: BUDGET_TOTAL,
        amount: 5000,
        month,
        year,
      })
    )
    const budgets = await parseJson<{ spent: number; status: string }[]>(
      await budgetsGet(new Request(`http://localhost/api/budgets?month=${month}&year=${year}`))
    )
    expect(budgets[0].spent).toBeGreaterThan(0)

    // 6. Goals
    await goalPost(
      jsonRequest('http://localhost/api/goals', 'POST', {
        title: 'Integration cap',
        type: GOAL_TYPES.spendingCap,
        targetValue: 10000,
      })
    )
    await goalPost(
      jsonRequest('http://localhost/api/goals', 'POST', {
        title: 'Habit days',
        type: GOAL_TYPES.habitCompletions,
        targetValue: 10,
        habitId,
      })
    )
    const goals = await parseJson<{ progress: { current: number } }[]>(await goalsGet())
    expect(goals.length).toBeGreaterThanOrEqual(2)

    // 7. Review
    const reviewSave = await reviewPost(
      jsonRequest('http://localhost/api/review', 'POST', {
        note: 'Integration test week went well.',
      })
    )
    expect(reviewSave.status).toBe(200)

    const review = await parseJson<{ note: string; spending: { net: number } }>(
      await reviewGet(new Request('http://localhost/api/review'))
    )
    expect(review.note).toContain('Integration test')
    expect(review.spending.net).toBeGreaterThan(0)

    // 8. Today dashboard
    const todayPayload = await parseJson<{
      habitsDone: number
      habitsTotal: number
      goals: unknown[]
      budgets: unknown[]
    }>(await todayGet())
    expect(todayPayload.habitsTotal).toBeGreaterThanOrEqual(1)
    expect(todayPayload.goals.length).toBeGreaterThanOrEqual(1)
    expect(todayPayload.budgets.length).toBeGreaterThanOrEqual(1)

    // Cleanup expense
    const expList = await parseJson<{ id: string }[]>(
      await expensesGet(new Request(`http://localhost/api/expenses?month=${month}&year=${year}`))
    )
    if (expList[0]) {
      await expenseDelete(new Request(`http://localhost/api/expenses?id=${expList[0].id}`))
    }
    await todoDelete(new Request(`http://localhost/api/todos?id=${todoId}`))
  })
})
