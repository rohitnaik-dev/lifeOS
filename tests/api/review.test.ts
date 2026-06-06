import { describe, expect, it, beforeEach } from 'vitest'
import { GET, POST } from '@/app/api/review/route'
import { POST as expensePost } from '@/app/api/expenses/route'
import { POST as habitPost } from '@/app/api/habits/route'
import { POST as todoPost } from '@/app/api/todos/route'
import { mockAuthenticatedSession, jsonRequest, parseJson } from '../helpers/auth'
import { getWeekStart } from '@/lib/life-metrics'

const BASE = 'http://localhost/api/review'

describe('Review API', () => {
  beforeEach(() => mockAuthenticatedSession())

  it('GET returns week stats', async () => {
    const weekStart = getWeekStart(new Date())
    const dateStr = weekStart.toISOString().split('T')[0]

    await expensePost(
      jsonRequest('http://localhost/api/expenses', 'POST', {
        title: 'Week lunch',
        amount: 300,
        category: 'food',
        date: dateStr,
      })
    )
    await habitPost(jsonRequest('http://localhost/api/habits', 'POST', { title: 'Walk' }))
    await todoPost(jsonRequest('http://localhost/api/todos', 'POST', { title: 'Week task' }))

    const res = await GET(new Request(`${BASE}?weekStart=${weekStart.toISOString()}`))
    expect(res.status).toBe(200)
    const data = await parseJson<{
      spending: { net: number }
      habitStats: unknown[]
      todos: { created: number }
      note: string
    }>(res)
    expect(data.spending.net).toBeGreaterThanOrEqual(0)
    expect(Array.isArray(data.habitStats)).toBe(true)
    expect(typeof data.todos.created).toBe('number')
  })

  it('POST saves weekly reflection', async () => {
    const weekStart = getWeekStart(new Date())
    const res = await POST(
      jsonRequest(BASE, 'POST', {
        note: 'Had a productive week with habits and spending control.',
        weekStart: weekStart.toISOString(),
      })
    )
    expect(res.status).toBe(200)
    const saved = await parseJson<{ note: string }>(res)
    expect(saved.note).toContain('productive week')

    const get = await GET(new Request(`${BASE}?weekStart=${weekStart.toISOString()}`))
    const data = await parseJson<{ note: string }>(get)
    expect(data.note).toContain('productive week')
  })
})
