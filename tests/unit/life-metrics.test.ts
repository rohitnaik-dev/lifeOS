import { describe, expect, it } from 'vitest'
import {
  BUDGET_TOTAL,
  calcBudgetUsage,
  calcDailyAllowance,
  computeGoalProgress,
  getHabitStreak,
  getWeekStart,
  GOAL_TYPES,
  isHabitDoneToday,
  sumCategorySpend,
} from '@/lib/life-metrics'
import { EXPENSE_TYPES } from '@/lib/utils'

describe('calcBudgetUsage', () => {
  it('returns ok under 80%', () => {
    expect(calcBudgetUsage(500, 1000).status).toBe('ok')
  })
  it('returns warning at 80%', () => {
    expect(calcBudgetUsage(800, 1000).status).toBe('warning')
  })
  it('returns over at 100%+', () => {
    expect(calcBudgetUsage(1000, 1000).status).toBe('over')
    expect(calcBudgetUsage(1200, 1000).status).toBe('over')
  })
})

describe('calcDailyAllowance', () => {
  it('divides monthly limit by days in month', () => {
    const allowance = calcDailyAllowance(3100, 1, 2026) // Jan has 31 days
    expect(allowance).toBeCloseTo(100, 0)
  })
})

describe('getHabitStreak', () => {
  it('counts consecutive days from today backward', () => {
    const today = new Date('2026-06-04T12:00:00')
    const logs = [
      { date: new Date('2026-06-04'), completed: true },
      { date: new Date('2026-06-03'), completed: true },
      { date: new Date('2026-06-02'), completed: true },
    ]
    expect(getHabitStreak(logs, today)).toBe(3)
  })

  it('stops at first gap', () => {
    const today = new Date('2026-06-04T12:00:00')
    const logs = [
      { date: new Date('2026-06-04'), completed: true },
      { date: new Date('2026-06-02'), completed: true },
    ]
    expect(getHabitStreak(logs, today)).toBe(1)
  })
})

describe('isHabitDoneToday', () => {
  it('detects log for today', () => {
    const today = new Date()
    expect(isHabitDoneToday([{ date: today }])).toBe(true)
  })
})

describe('sumCategorySpend', () => {
  it('sums net for total category', () => {
    const spent = sumCategorySpend(
      [
        { amount: 100, type: EXPENSE_TYPES.expense, category: 'food' },
        { amount: 50, type: EXPENSE_TYPES.creditGiven, category: 'credit_given' },
      ],
      BUDGET_TOTAL
    )
    expect(spent).toBe(150)
  })

  it('sums regular expenses for food category', () => {
    const spent = sumCategorySpend(
      [
        { amount: 100, type: EXPENSE_TYPES.expense, category: 'food' },
        { amount: 200, type: EXPENSE_TYPES.expense, category: 'transport' },
      ],
      'food'
    )
    expect(spent).toBe(100)
  })
})

describe('computeGoalProgress', () => {
  const now = new Date('2026-06-15T12:00:00')

  it('tracks spending cap', () => {
    const progress = computeGoalProgress(
      {
        id: '1',
        title: 'Cap',
        type: GOAL_TYPES.spendingCap,
        targetValue: 10000,
        period: 'month',
        month: 6,
        year: 2026,
      },
      {
        expenses: [{ amount: 3000, date: '2026-06-10', type: EXPENSE_TYPES.expense }],
        habits: [],
        todos: [],
        now,
      }
    )
    expect(progress.current).toBe(3000)
    expect(progress.complete).toBe(true)
    expect(progress.pct).toBe(30)
  })

  it('tracks habit completions', () => {
    const progress = computeGoalProgress(
      {
        id: '1',
        title: 'Exercise',
        type: GOAL_TYPES.habitCompletions,
        targetValue: 5,
        habitId: 'h1',
        period: 'month',
        month: 6,
        year: 2026,
      },
      {
        expenses: [],
        habits: [
          {
            id: 'h1',
            logs: [
              { date: '2026-06-01', completed: true },
              { date: '2026-06-02', completed: true },
              { date: '2026-06-03', completed: true },
            ],
          },
        ],
        todos: [],
        now,
      }
    )
    expect(progress.current).toBe(3)
    expect(progress.label).toBe('3/5 days')
  })

  it('tracks todo completions', () => {
    const progress = computeGoalProgress(
      {
        id: '1',
        title: 'Tasks',
        type: GOAL_TYPES.todoCompletions,
        targetValue: 2,
        period: 'month',
        month: 6,
        year: 2026,
      },
      {
        expenses: [],
        habits: [],
        todos: [
          { completed: true, createdAt: '2026-06-01', updatedAt: '2026-06-10' },
          { completed: true, createdAt: '2026-06-05', updatedAt: '2026-06-12' },
          { completed: false, createdAt: '2026-06-08' },
        ],
        now,
      }
    )
    expect(progress.current).toBe(2)
    expect(progress.complete).toBe(true)
  })
})

describe('getWeekStart', () => {
  it('returns Monday for a Thursday', () => {
    const thu = new Date('2026-06-04') // Thursday
    const mon = getWeekStart(thu)
    expect(mon.getDay()).toBe(1)
    expect(mon.getDate()).toBe(1)
  })
})
