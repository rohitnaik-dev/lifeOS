/* In-memory Prisma mock for API route tests */

let idCounter = 0
const nextId = (prefix: string) => `${prefix}-${++idCounter}`

type User = { id: string; name: string; email: string; password: string; createdAt: Date; updatedAt: Date }
type Expense = {
  id: string
  userId: string
  title: string
  amount: number
  category: string
  type: string
  personName: string | null
  date: Date
  note: string | null
  createdAt: Date
  updatedAt: Date
}
type Habit = {
  id: string
  userId: string
  title: string
  description: string | null
  color: string
  icon: string
  frequency: string
  targetDays: number
  createdAt: Date
  updatedAt: Date
}
type HabitLog = {
  id: string
  userId: string
  habitId: string
  date: Date
  completed: boolean
  createdAt: Date
}
type Todo = {
  id: string
  userId: string
  title: string
  description: string | null
  completed: boolean
  priority: string
  dueDate: Date | null
  category: string | null
  createdAt: Date
  updatedAt: Date
}
type Budget = {
  id: string
  userId: string
  category: string
  amount: number
  month: number
  year: number
  createdAt: Date
  updatedAt: Date
}
type Goal = {
  id: string
  userId: string
  title: string
  type: string
  targetValue: number
  habitId: string | null
  period: string
  month: number | null
  year: number | null
  weekStart: Date | null
  createdAt: Date
  updatedAt: Date
}
type WeeklyReview = {
  id: string
  userId: string
  weekStart: Date
  note: string | null
  createdAt: Date
  updatedAt: Date
}

const store = {
  users: [] as User[],
  expenses: [] as Expense[],
  habits: [] as Habit[],
  habitLogs: [] as HabitLog[],
  todos: [] as Todo[],
  budgets: [] as Budget[],
  goals: [] as Goal[],
  weeklyReviews: [] as WeeklyReview[],
}

export function resetMemoryDb() {
  idCounter = 0
  store.users = []
  store.expenses = []
  store.habits = []
  store.habitLogs = []
  store.todos = []
  store.budgets = []
  store.goals = []
  store.weeklyReviews = []
}

function matchesDateRange(date: Date, filter?: { gte?: Date; lte?: Date; lt?: Date }) {
  if (!filter) return true
  const t = date.getTime()
  if (filter.gte && t < filter.gte.getTime()) return false
  if (filter.lte && t > filter.lte.getTime()) return false
  if (filter.lt && t >= filter.lt.getTime()) return false
  return true
}

function matchesWhere<T extends Record<string, unknown>>(
  item: T,
  where: Record<string, unknown>
): boolean {
  for (const [key, val] of Object.entries(where)) {
    if (key === 'date' && typeof val === 'object' && val !== null) {
      if (!matchesDateRange(item.date as Date, val as { gte?: Date; lte?: Date; lt?: Date })) return false
      continue
    }
    if (key === 'createdAt' && typeof val === 'object' && val !== null) {
      if (!matchesDateRange(item.createdAt as Date, val as { lte?: Date })) return false
      continue
    }
    if (item[key] !== val) return false
  }
  return true
}

export function createMemoryPrisma() {
  return {
    $seedTestUser(id: string, email: string) {
      const now = new Date()
      store.users.push({
        id,
        name: 'Test User',
        email: email.toLowerCase(),
        password: 'hashed',
        createdAt: now,
        updatedAt: now,
      })
    },

    user: {
      async findUnique({ where }: { where: { email?: string; id?: string } }) {
        if (where.email) return store.users.find(u => u.email === where.email.toLowerCase()) ?? null
        if (where.id) return store.users.find(u => u.id === where.id) ?? null
        return null
      },
      async create({ data, select }: { data: Partial<User>; select?: Record<string, boolean> }) {
        const now = new Date()
        const user: User = {
          id: nextId('user'),
          name: data.name ?? '',
          email: (data.email ?? '').toLowerCase(),
          password: data.password ?? '',
          createdAt: now,
          updatedAt: now,
        }
        store.users.push(user)
        if (select) {
          const out: Record<string, unknown> = {}
          for (const k of Object.keys(select)) if (select[k]) out[k] = user[k as keyof User]
          return out
        }
        return user
      },
    },

    expense: {
      async findMany({ where }: { where?: Record<string, unknown> }) {
        return store.expenses.filter(e => !where || matchesWhere(e, where))
      },
      async create({ data }: { data: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'> }) {
        const now = new Date()
        const expense: Expense = { id: nextId('exp'), ...data, createdAt: now, updatedAt: now }
        store.expenses.push(expense)
        return expense
      },
      async deleteMany({ where }: { where: Record<string, unknown> }) {
        const before = store.expenses.length
        store.expenses = store.expenses.filter(e => !matchesWhere(e, where))
        return { count: before - store.expenses.length }
      },
    },

    habit: {
      async findMany({
        where,
        include,
        orderBy,
      }: {
        where?: Record<string, unknown>
        include?: { logs?: { orderBy?: unknown; take?: number } }
        orderBy?: unknown
      }) {
        let list = store.habits.filter(h => !where || matchesWhere(h, where))
        if (orderBy) list = [...list].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        return list.map(h => {
          const base = { ...h }
          if (include?.logs) {
            let logs = store.habitLogs.filter(l => l.habitId === h.id)
            logs = logs.sort((a, b) => b.date.getTime() - a.date.getTime())
            const take = typeof include.logs === 'object' && include.logs?.take
            if (take) logs = logs.slice(0, take)
            return { ...base, logs }
          }
          return base
        })
      },
      async findFirst({ where }: { where: Record<string, unknown> }) {
        return store.habits.find(h => matchesWhere(h, where)) ?? null
      },
      async create({ data }: { data: Partial<Habit> & { userId: string; title: string } }) {
        const now = new Date()
        const habit: Habit = {
          id: nextId('habit'),
          userId: data.userId,
          title: data.title,
          description: data.description ?? null,
          color: data.color ?? '#6366f1',
          icon: data.icon ?? '⭐',
          frequency: data.frequency ?? 'daily',
          targetDays: data.targetDays ?? 7,
          createdAt: now,
          updatedAt: now,
        }
        store.habits.push(habit)
        return habit
      },
    },

    habitLog: {
      async deleteMany({ where }: { where: Record<string, unknown> }) {
        const before = store.habitLogs.length
        store.habitLogs = store.habitLogs.filter(l => {
          if (where.date && l.date.getTime() !== (where.date as Date).getTime()) return true
          return !matchesWhere(l, { ...where, date: undefined })
        })
        return { count: before - store.habitLogs.length }
      },
      async upsert({
        where,
        create,
        update,
      }: {
        where: { habitId_date: { habitId: string; date: Date } }
        create: Omit<HabitLog, 'id' | 'createdAt'>
        update: Partial<HabitLog>
      }) {
        const existing = store.habitLogs.find(
          l =>
            l.habitId === where.habitId_date.habitId &&
            l.date.getTime() === where.habitId_date.date.getTime()
        )
        if (existing) {
          Object.assign(existing, update)
          return existing
        }
        const log: HabitLog = {
          id: nextId('log'),
          ...create,
          completed: create.completed ?? true,
          createdAt: new Date(),
        }
        store.habitLogs.push(log)
        return log
      },
    },

    todo: {
      async findMany({
        where,
        orderBy,
      }: {
        where?: Record<string, unknown>
        orderBy?: unknown
      }) {
        let list = store.todos.filter(t => !where || matchesWhere(t, where))
        if (orderBy) {
          list = [...list].sort((a, b) => {
            if (a.completed !== b.completed) return a.completed ? 1 : -1
            return b.createdAt.getTime() - a.createdAt.getTime()
          })
        }
        return list
      },
      async create({ data }: { data: Partial<Todo> & { userId: string; title: string } }) {
        const now = new Date()
        const todo: Todo = {
          id: nextId('todo'),
          userId: data.userId,
          title: data.title,
          description: data.description ?? null,
          completed: data.completed ?? false,
          priority: data.priority ?? 'medium',
          dueDate: data.dueDate ?? null,
          category: data.category ?? null,
          createdAt: now,
          updatedAt: now,
        }
        store.todos.push(todo)
        return todo
      },
      async updateMany({ where, data }: { where: Record<string, unknown>; data: Partial<Todo> }) {
        let count = 0
        for (const t of store.todos) {
          if (matchesWhere(t, where)) {
            Object.assign(t, data, { updatedAt: new Date() })
            count++
          }
        }
        return { count }
      },
      async deleteMany({ where }: { where: Record<string, unknown> }) {
        const before = store.todos.length
        store.todos = store.todos.filter(t => !matchesWhere(t, where))
        return { count: before - store.todos.length }
      },
    },

    budget: {
      async findMany({ where }: { where?: Record<string, unknown> }) {
        return store.budgets.filter(b => !where || matchesWhere(b, where))
      },
      async upsert({
        where,
        create,
        update,
      }: {
        where: {
          userId_category_month_year: {
            userId: string
            category: string
            month: number
            year: number
          }
        }
        create: Omit<Budget, 'id' | 'createdAt' | 'updatedAt'>
        update: Partial<Budget>
      }) {
        const w = where.userId_category_month_year
        const existing = store.budgets.find(
          b =>
            b.userId === w.userId &&
            b.category === w.category &&
            b.month === w.month &&
            b.year === w.year
        )
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() })
          return existing
        }
        const now = new Date()
        const budget: Budget = { id: nextId('budget'), ...create, createdAt: now, updatedAt: now }
        store.budgets.push(budget)
        return budget
      },
      async deleteMany({ where }: { where: Record<string, unknown> }) {
        const before = store.budgets.length
        store.budgets = store.budgets.filter(b => !matchesWhere(b, where))
        return { count: before - store.budgets.length }
      },
    },

    goal: {
      async findMany({
        where,
        include,
        orderBy,
      }: {
        where?: Record<string, unknown>
        include?: { habit?: { select: Record<string, boolean> } }
        orderBy?: { createdAt: string }
      }) {
        let list = store.goals.filter(g => !where || matchesWhere(g, where))
        if (orderBy?.createdAt === 'desc') list = [...list].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        return list.map(g => {
          const habit = g.habitId ? store.habits.find(h => h.id === g.habitId) : null
          const habitSelect = include?.habit?.select
          const habitOut = habit && habitSelect
            ? {
                id: habit.id,
                ...(habitSelect.title && { title: habit.title }),
                ...(habitSelect.icon && { icon: habit.icon }),
                ...(habitSelect.color && { color: habit.color }),
              }
            : null
          return { ...g, habit: habitOut }
        })
      },
      async create({
        data,
        include,
      }: {
        data: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>
        include?: { habit?: { select: Record<string, boolean> } }
      }) {
        const now = new Date()
        const goal: Goal = { id: nextId('goal'), ...data, createdAt: now, updatedAt: now }
        store.goals.push(goal)
        const habit = goal.habitId ? store.habits.find(h => h.id === goal.habitId) : null
        const habitSelect = include?.habit?.select
        const habitOut =
          habit && habitSelect
            ? {
                id: habit.id,
                ...(habitSelect.title && { title: habit.title }),
                ...(habitSelect.icon && { icon: habit.icon }),
                ...(habitSelect.color && { color: habit.color }),
              }
            : null
        return { ...goal, habit: habitOut }
      },
      async deleteMany({ where }: { where: Record<string, unknown> }) {
        const before = store.goals.length
        store.goals = store.goals.filter(g => !matchesWhere(g, where))
        return { count: before - store.goals.length }
      },
    },

    weeklyReview: {
      async findUnique({
        where,
      }: {
        where: { userId_weekStart: { userId: string; weekStart: Date } }
      }) {
        const w = where.userId_weekStart
        return (
          store.weeklyReviews.find(
            r =>
              r.userId === w.userId && r.weekStart.getTime() === w.weekStart.getTime()
          ) ?? null
        )
      },
      async upsert({
        where,
        create,
        update,
      }: {
        where: { userId_weekStart: { userId: string; weekStart: Date } }
        create: Omit<WeeklyReview, 'id' | 'createdAt' | 'updatedAt'>
        update: Partial<WeeklyReview>
      }) {
        const w = where.userId_weekStart
        const existing = store.weeklyReviews.find(
          r =>
            r.userId === w.userId && r.weekStart.getTime() === w.weekStart.getTime()
        )
        if (existing) {
          Object.assign(existing, update, { updatedAt: new Date() })
          return existing
        }
        const now = new Date()
        const review: WeeklyReview = {
          id: nextId('review'),
          ...create,
          createdAt: now,
          updatedAt: now,
        }
        store.weeklyReviews.push(review)
        return review
      },
    },
  }
}
