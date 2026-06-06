import { describe, expect, it, beforeEach } from 'vitest'
import { GET, POST, PATCH, DELETE } from '@/app/api/todos/route'
import { mockAuthenticatedSession, jsonRequest, parseJson } from '../helpers/auth'

const BASE = 'http://localhost/api/todos'

describe('Todos API', () => {
  beforeEach(() => mockAuthenticatedSession())

  it('POST creates todo', async () => {
    const res = await POST(
      jsonRequest(BASE, 'POST', {
        title: 'Buy groceries',
        priority: 'high',
        dueDate: '2026-06-10',
      })
    )
    expect(res.status).toBe(201)
    const todo = await parseJson<{ title: string; priority: string; completed: boolean }>(res)
    expect(todo.title).toBe('Buy groceries')
    expect(todo.priority).toBe('high')
    expect(todo.completed).toBe(false)
  })

  it('GET lists todos', async () => {
    await POST(jsonRequest(BASE, 'POST', { title: 'Task A' }))
    const res = await GET()
    expect(res.status).toBe(200)
    const list = await parseJson<unknown[]>(res)
    expect(list.length).toBeGreaterThanOrEqual(1)
  })

  it('PATCH marks todo complete', async () => {
    const created = await POST(jsonRequest(BASE, 'POST', { title: 'Complete me' }))
    const { id } = await parseJson<{ id: string }>(created)
    const res = await PATCH(
      jsonRequest(BASE, 'PATCH', { id, completed: true })
    )
    expect(res.status).toBe(200)
    const list = await parseJson<{ id: string; completed: boolean }[]>(await GET())
    expect(list.find(t => t.id === id)?.completed).toBe(true)
  })

  it('DELETE removes todo', async () => {
    const created = await POST(jsonRequest(BASE, 'POST', { title: 'Remove me' }))
    const { id } = await parseJson<{ id: string }>(created)
    const del = await DELETE(new Request(`${BASE}?id=${id}`))
    expect(del.status).toBe(200)
    const list = await parseJson<{ id: string }[]>(await GET())
    expect(list.find(t => t.id === id)).toBeUndefined()
  })

  it('POST rejects empty title', async () => {
    await expect(POST(jsonRequest(BASE, 'POST', { title: '' }))).rejects.toThrow()
  })
})
