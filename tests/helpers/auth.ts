import { getServerSession } from 'next-auth'
import { vi } from 'vitest'
import { TEST_USER_ID, TEST_USER_EMAIL } from '../setup'

export function mockAuthenticatedSession() {
  vi.mocked(getServerSession).mockResolvedValue({
    user: { id: TEST_USER_ID, email: TEST_USER_EMAIL, name: 'Test User' },
    expires: new Date(Date.now() + 86400000).toISOString(),
  })
}

export function mockUnauthenticatedSession() {
  vi.mocked(getServerSession).mockResolvedValue(null)
}

export function jsonRequest(url: string, method: string, body?: unknown) {
  return new Request(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
}

export async function parseJson<T>(res: Response): Promise<T> {
  return res.json() as Promise<T>
}
