import { describe, expect, it, beforeEach } from 'vitest'
import { GET, POST, DELETE } from '@/app/api/expenses/route'
import { mockAuthenticatedSession, mockUnauthenticatedSession, jsonRequest, parseJson } from '../helpers/auth'
import { EXPENSE_TYPES } from '@/lib/utils'

const BASE = 'http://localhost/api/expenses'

describe('Expenses API', () => {
  beforeEach(() => mockAuthenticatedSession())

  it('GET returns 401 when unauthenticated', async () => {
    mockUnauthenticatedSession()
    const res = await GET(new Request(`${BASE}?month=6&year=2026`))
    expect(res.status).toBe(401)
  })

  it('POST creates regular expense', async () => {
    const res = await POST(
      jsonRequest(BASE, 'POST', {
        title: 'Lunch',
        amount: 250,
        category: 'food',
        date: '2026-06-04',
      })
    )
    expect(res.status).toBe(201)
    const expense = await parseJson<{ title: string; amount: number; type: string }>(res)
    expect(expense.title).toBe('Lunch')
    expect(expense.amount).toBe(250)
    expect(expense.type).toBe(EXPENSE_TYPES.expense)
  })

  it('POST creates credit given', async () => {
    const res = await POST(
      jsonRequest(BASE, 'POST', {
        title: 'Given to Rahul',
        amount: 500,
        type: EXPENSE_TYPES.creditGiven,
        personName: 'Rahul',
        date: '2026-06-04',
      })
    )
    expect(res.status).toBe(201)
    const expense = await parseJson<{ type: string; personName: string }>(res)
    expect(expense.type).toBe(EXPENSE_TYPES.creditGiven)
    expect(expense.personName).toBe('Rahul')
  })

  it('POST rejects invalid amount', async () => {
    const res = await POST(
      jsonRequest(BASE, 'POST', {
        title: 'Bad',
        amount: -10,
        date: '2026-06-04',
      })
    )
    expect(res.status).toBe(400)
  })

  it('GET lists expenses for month', async () => {
    await POST(
      jsonRequest(BASE, 'POST', {
        title: 'Coffee',
        amount: 50,
        category: 'food',
        date: '2026-06-10',
      })
    )
    const res = await GET(new Request(`${BASE}?month=6&year=2026`))
    expect(res.status).toBe(200)
    const list = await parseJson<unknown[]>(res)
    expect(list.length).toBeGreaterThanOrEqual(1)
  })

  it('DELETE removes expense', async () => {
    const created = await POST(
      jsonRequest(BASE, 'POST', {
        title: 'To delete',
        amount: 10,
        category: 'other',
        date: '2026-06-04',
      })
    )
    const { id } = await parseJson<{ id: string }>(created)
    const del = await DELETE(new Request(`${BASE}?id=${id}`))
    expect(del.status).toBe(200)
    const list = await parseJson<unknown[]>(await GET(new Request(`${BASE}?month=6&year=2026`)))
    expect(list.find((e: { id?: string }) => e.id === id)).toBeUndefined()
  })

  it('DELETE requires id', async () => {
    const res = await DELETE(new Request(BASE))
    expect(res.status).toBe(400)
  })
})
