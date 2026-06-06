import { describe, expect, it } from 'vitest'
import { calcExpenseTotals, EXPENSE_TYPES } from '@/lib/utils'

describe('calcExpenseTotals', () => {
  it('sums regular expenses only by default', () => {
    const result = calcExpenseTotals([
      { amount: 100, type: EXPENSE_TYPES.expense },
      { amount: 50, type: EXPENSE_TYPES.expense },
    ])
    expect(result.regular).toBe(150)
    expect(result.net).toBe(150)
  })

  it('includes credit given and received in net', () => {
    const result = calcExpenseTotals([
      { amount: 1000, type: EXPENSE_TYPES.expense },
      { amount: 200, type: EXPENSE_TYPES.creditGiven },
      { amount: 50, type: EXPENSE_TYPES.creditReceived },
    ])
    expect(result.regular).toBe(1000)
    expect(result.creditGiven).toBe(200)
    expect(result.creditReceived).toBe(50)
    expect(result.net).toBe(1150) // 1000 + 200 - 50
  })
})
