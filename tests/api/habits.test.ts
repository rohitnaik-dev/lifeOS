import { describe, expect, it, beforeEach } from 'vitest'
import { GET, POST } from '@/app/api/habits/route'
import { POST as logPost } from '@/app/api/habits/log/route'
import { mockAuthenticatedSession, jsonRequest, parseJson } from '../helpers/auth'

const HABITS = 'http://localhost/api/habits'
const LOG = 'http://localhost/api/habits/log'

describe('Habits API', () => {
  beforeEach(() => mockAuthenticatedSession())

  it('POST creates habit', async () => {
    const res = await POST(
      jsonRequest(HABITS, 'POST', {
        title: 'Morning run',
        icon: '🏃',
        color: '#22c55e',
      })
    )
    expect(res.status).toBe(201)
    const habit = await parseJson<{ title: string; icon: string }>(res)
    expect(habit.title).toBe('Morning run')
    expect(habit.icon).toBe('🏃')
  })

  it('GET lists habits with logs', async () => {
    await POST(jsonRequest(HABITS, 'POST', { title: 'Read' }))
    const res = await GET()
    expect(res.status).toBe(200)
    const list = await parseJson<{ logs: unknown[] }[]>(res)
    expect(list.length).toBeGreaterThanOrEqual(1)
    expect(Array.isArray(list[0].logs)).toBe(true)
  })

  it('POST log completes habit for today', async () => {
    const created = await POST(jsonRequest(HABITS, 'POST', { title: 'Meditate' }))
    const { id: habitId } = await parseJson<{ id: string }>(created)
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const res = await logPost(
      jsonRequest(LOG, 'POST', {
        habitId,
        date: today.toISOString(),
        completed: true,
      })
    )
    expect(res.status).toBe(200)
    const log = await parseJson<{ completed: boolean }>(res)
    expect(log.completed).toBe(true)
  })

  it('POST log unchecks habit for today', async () => {
    const created = await POST(jsonRequest(HABITS, 'POST', { title: 'Water' }))
    const { id: habitId } = await parseJson<{ id: string }>(created)
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    await logPost(
      jsonRequest(LOG, 'POST', { habitId, date: today.toISOString(), completed: true })
    )
    const res = await logPost(
      jsonRequest(LOG, 'POST', { habitId, date: today.toISOString(), completed: false })
    )
    expect(res.status).toBe(200)
    const data = await parseJson<{ success?: boolean }>(res)
    expect(data.success).toBe(true)
  })

  it('POST log rejects past dates', async () => {
    const created = await POST(jsonRequest(HABITS, 'POST', { title: 'Past' }))
    const { id: habitId } = await parseJson<{ id: string }>(created)
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    yesterday.setHours(0, 0, 0, 0)

    const res = await logPost(
      jsonRequest(LOG, 'POST', {
        habitId,
        date: yesterday.toISOString(),
        completed: true,
      })
    )
    expect(res.status).toBe(400)
  })

  it('POST log returns 404 for unknown habit', async () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const res = await logPost(
      jsonRequest(LOG, 'POST', {
        habitId: 'nonexistent',
        date: today.toISOString(),
        completed: true,
      })
    )
    expect(res.status).toBe(404)
  })
})
