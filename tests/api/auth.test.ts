import { describe, expect, it } from 'vitest'
import { POST as registerPost } from '@/app/api/auth/register/route'
import { jsonRequest, parseJson } from '../helpers/auth'

describe('POST /api/auth/register', () => {
  it('creates a new user', async () => {
    const res = await registerPost(
      jsonRequest('http://localhost/api/auth/register', 'POST', {
        name: 'New User',
        email: 'newuser@lifeos.dev',
        password: 'password123',
      })
    )
    expect(res.status).toBe(201)
    const data = await parseJson<{ user: { email: string } }>(res)
    expect(data.user.email).toBe('newuser@lifeos.dev')
  })

  it('rejects duplicate email', async () => {
    await registerPost(
      jsonRequest('http://localhost/api/auth/register', 'POST', {
        name: 'Dup',
        email: 'dup@lifeos.dev',
        password: 'password123',
      })
    )
    const res = await registerPost(
      jsonRequest('http://localhost/api/auth/register', 'POST', {
        name: 'Dup2',
        email: 'dup@lifeos.dev',
        password: 'password123',
      })
    )
    expect(res.status).toBe(400)
    const data = await parseJson<{ error: string }>(res)
    expect(data.error).toContain('already registered')
  })

  it('rejects short password', async () => {
    const res = await registerPost(
      jsonRequest('http://localhost/api/auth/register', 'POST', {
        name: 'Bad',
        email: 'bad@lifeos.dev',
        password: 'short',
      })
    )
    expect(res.status).toBe(400)
  })

  it('rejects invalid email', async () => {
    const res = await registerPost(
      jsonRequest('http://localhost/api/auth/register', 'POST', {
        name: 'Bad',
        email: 'not-an-email',
        password: 'password123',
      })
    )
    expect(res.status).toBe(400)
  })
})
