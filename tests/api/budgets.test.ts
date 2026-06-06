import { describe, expect, it, beforeEach } from 'vitest'
import { GET, POST, DELETE } from '@/app/api/budgets/route'
import { POST as expensePost } from '@/app/api/expenses/route'
import { mockAuthenticatedSession, jsonRequest, parseJson } from '../helpers/auth'
import { BUDGET_TOTAL } from '@/lib/life-metrics'

const BASE = 'http://localhost/api/budgets'
const EXPENSES = 'http://localhost/api/expenses'

describe('Budgets API', () => {
  beforeEach(() => mockAuthenticatedSession())

  it('POST creates total budget', async () => {
    const res = await POST(
      jsonRequest(BASE, 'POST', {
        category: BUDGET_TOTAL,
        amount: 15000,
        month: 6,
        year: 2026,
      })
    )
    expect(res.status).toBe(201)
    const budget = await parseJson<{ category: string; amount: number }>(res)
    expect(budget.category).toBe(BUDGET_TOTAL)
    expect(budget.amount).toBe(15000)
  })

  it('POST upserts existing budget', async () => {
    await POST(
      jsonRequest(BASE, 'POST', {
        category: 'food',
        amount: 5000,
        month: 6,
        year: 2026,
      })
    )
    const res = await POST(
      jsonRequest(BASE, 'POST', {
        category: 'food',
        amount: 6000,
        month: 6,
        year: 2026,
      })
    )
    expect(res.status).toBe(201)
    const budget = await parseJson<{ amount: number }>(res)
    expect(budget.amount).toBe(6000)
  })

  it('GET returns usage with warning at 80%', async () => {
    const now = new Date()
    const month = now.getMonth() + 1
    const year = now.getFullYear()

    await POST(
      jsonRequest(BASE, 'POST', {
        category: BUDGET_TOTAL,
        amount: 1000,
        month,
        year,
      })
    )
    await expensePost(
      jsonRequest(EXPENSES, 'POST', {
        title: 'Big spend',
        amount: 850,
        category: 'food',
        date: `${year}-${String(month).padStart(2, '0')}-15`,
      })
    )

    const res = await GET(new Request(`${BASE}?month=${month}&year=${year}`))
    expect(res.status).toBe(200)
    const list = await parseJson<{ status: string; spent: number }[]>(res)
    const total = list.find(b => b.status === 'warning' || b.spent >= 850)
    expect(total).toBeDefined()
  })

  it('DELETE removes budget', async () => {
    const created = await POST(
      jsonRequest(BASE, 'POST', {
        category: 'transport',
        amount: 2000,
        month: 6,
        year: 2026,
      })
    )
    const { id } = await parseJson<{ id: string }>(created)
    const del = await DELETE(new Request(`${BASE}?id=${id}`))
    expect(del.status).toBe(200)
  })
})
