import { describe, expect, it, beforeEach } from 'vitest'
import { GET, POST, DELETE } from '@/app/api/goals/route'
import { POST as habitPost } from '@/app/api/habits/route'
import { mockAuthenticatedSession, jsonRequest, parseJson } from '../helpers/auth'
import { GOAL_TYPES } from '@/lib/life-metrics'

const BASE = 'http://localhost/api/goals'

describe('Goals API', () => {
  beforeEach(() => mockAuthenticatedSession())

  it('POST creates spending cap goal', async () => {
    const res = await POST(
      jsonRequest(BASE, 'POST', {
        title: 'Stay under 10k',
        type: GOAL_TYPES.spendingCap,
        targetValue: 10000,
      })
    )
    expect(res.status).toBe(201)
    const goal = await parseJson<{ type: string; targetValue: number }>(res)
    expect(goal.type).toBe(GOAL_TYPES.spendingCap)
    expect(goal.targetValue).toBe(10000)
  })

  it('POST creates habit completion goal', async () => {
    const habit = await habitPost(jsonRequest('http://localhost/api/habits', 'POST', { title: 'Gym' }))
    const { id: habitId } = await parseJson<{ id: string }>(habit)

    const res = await POST(
      jsonRequest(BASE, 'POST', {
        title: '20 gym days',
        type: GOAL_TYPES.habitCompletions,
        targetValue: 20,
        habitId,
      })
    )
    expect(res.status).toBe(201)
    const goal = await parseJson<{ habitId: string }>(res)
    expect(goal.habitId).toBe(habitId)
  })

  it('GET returns goals with progress', async () => {
    await POST(
      jsonRequest(BASE, 'POST', {
        title: 'Cap',
        type: GOAL_TYPES.spendingCap,
        targetValue: 5000,
      })
    )
    const res = await GET()
    expect(res.status).toBe(200)
    const list = await parseJson<{ progress: { label: string } }[]>(res)
    expect(list.length).toBeGreaterThanOrEqual(1)
    expect(list[0].progress.label).toBeDefined()
  })

  it('DELETE removes goal', async () => {
    const created = await POST(
      jsonRequest(BASE, 'POST', {
        title: 'Todo goal',
        type: GOAL_TYPES.todoCompletions,
        targetValue: 5,
        period: 'week',
      })
    )
    const { id } = await parseJson<{ id: string }>(created)
    const del = await DELETE(new Request(`${BASE}?id=${id}`))
    expect(del.status).toBe(200)
  })
})
