import { vi } from 'vitest'
import { createMemoryPrisma, resetMemoryDb } from './helpers/memory-db'

export const TEST_USER_ID = 'test-user-1'
export const TEST_USER_EMAIL = 'test@lifeos.dev'

const memoryPrisma = createMemoryPrisma()

vi.mock('@/lib/prisma', () => ({
  prisma: memoryPrisma,
}))

vi.mock('next-auth', () => ({
  getServerSession: vi.fn(),
}))

beforeEach(() => {
  resetMemoryDb()
  memoryPrisma.$seedTestUser(TEST_USER_ID, TEST_USER_EMAIL)
})
