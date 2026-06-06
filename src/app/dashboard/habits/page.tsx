'use client'
// src/app/dashboard/habits/page.tsx
import { useEffect, useState } from 'react'
import { Plus, Flame } from 'lucide-react'
import toast from 'react-hot-toast'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { HABIT_ICONS, HABIT_COLORS } from '@/lib/utils'
import { getRandomHabitMessage } from '@/lib/habit-messages'
import { ChartTooltip } from '@/components/charts/ChartTooltip'

interface HabitLog { id: string; date: string; completed: boolean }
interface Habit { id: string; title: string; description?: string; color: string; icon: string; logs: HabitLog[] }

const REMAINING_SLICE_COLOR = '#6e6e8a'

const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()

export default function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', color: HABIT_COLORS[0], icon: '⭐' })
  const [submitting, setSubmitting] = useState(false)

  const today = new Date()

  const load = async () => {
    setLoading(true)
    const res = await fetch('/api/habits')
    const data = await res.json()
    setHabits(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  // Today first, then previous days (mobile-friendly — no scroll needed to check in)
  const habitDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    return d
  })

  const isCompleted = (habit: Habit, date: Date) =>
    habit.logs?.some(l => new Date(l.date).toDateString() === date.toDateString())

  const getStreak = (habit: Habit) => {
    let streak = 0
    for (let i = 0; i < 30; i++) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      if (isCompleted(habit, d)) streak++
      else break
    }
    return streak
  }

  const toggleHabit = async (habit: Habit, date: Date) => {
    if (!isSameDay(date, today)) return

    const completed = !isCompleted(habit, date)
    const dateStr = new Date(date.getFullYear(), date.getMonth(), date.getDate()).toISOString()

    setHabits(prev => prev.map(h => {
      if (h.id !== habit.id) return h
      if (completed) {
        return { ...h, logs: [...h.logs, { id: 'temp', date: dateStr, completed: true }] }
      }
      return { ...h, logs: h.logs.filter(l => new Date(l.date).toDateString() !== date.toDateString()) }
    }))

    const res = await fetch('/api/habits/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ habitId: habit.id, date: dateStr, completed }),
    })

    if (!res.ok) {
      toast.error('Could not update habit')
      load()
      return
    }

    if (completed) {
      toast.success(getRandomHabitMessage(), { icon: habit.icon })
    }
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const res = await fetch('/api/habits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setSubmitting(false)
    if (res.ok) {
      toast.success('Habit created!')
      setShowForm(false)
      setForm({ title: '', description: '', color: HABIT_COLORS[0], icon: '⭐' })
      load()
    } else {
      toast.error('Failed to create habit')
    }
  }

  const todayCount = habits.filter(h => isCompleted(h, today)).length
  const remainingToday = habits.length - todayCount

  const todayPieData = habits.length > 0
    ? [
        { name: 'Completed', value: todayCount, color: '#34d399' },
        ...(remainingToday > 0 ? [{ name: 'Remaining', value: remainingToday, color: REMAINING_SLICE_COLOR }] : []),
      ]
    : []

  const habitPieData = habits.map(habit => {
    const completedDays = habitDays.filter(d => isCompleted(habit, d)).length
    return {
      name: habit.title,
      value: completedDays,
      color: habit.color,
      icon: habit.icon,
      pct: Math.round((completedDays / 7) * 100),
    }
  }).filter(h => h.value > 0)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Habits</h1>
          <p className="text-text-muted text-sm mt-0.5">{todayCount}/{habits.length} done today</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> New
        </button>
      </div>

      {habits.length > 0 && (
        <div className="card overflow-hidden">
          <div className="scroll-x-soft">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-3">
                <div className="flex-1 min-w-[6rem]">
                  <p className="text-xs text-text-muted">Today is first — tap to check in</p>
                </div>
                {habitDays.map(d => (
                  <div
                    key={d.toDateString()}
                    className={`w-9 text-center text-xs font-medium flex-shrink-0 ${
                      isSameDay(d, today) ? 'text-accent font-semibold' : 'text-text-muted'
                    }`}
                  >
                    {isSameDay(d, today) ? (
                      <>
                        <div className="font-bold">{d.getDate()}</div>
                        <div className="text-[9px] text-accent leading-none">today</div>
                      </>
                    ) : (
                      <>
                        <div>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][d.getDay() === 0 ? 6 : d.getDay() - 1].slice(0,1)}</div>
                        <div>{d.getDate()}</div>
                      </>
                    )}
                  </div>
                ))}
              </div>

              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
                </div>
              ) : (
                <div className="space-y-3">
                  {habits.map(habit => {
                    const streak = getStreak(habit)
                    return (
                      <div key={habit.id} className="rounded-xl p-2 -mx-2 hover:bg-bg-elevated/60 transition-colors">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 flex items-center gap-2 min-w-[6rem]">
                            <span
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-base flex-shrink-0"
                              style={{ backgroundColor: habit.color + '20' }}
                            >
                              {habit.icon}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-medium break-words" title={habit.title}>{habit.title}</p>
                              {streak > 0 && (
                                <div className="flex items-center gap-0.5 text-xs text-orange-400">
                                  <Flame className="w-3 h-3" />
                                  <span>{streak} day streak</span>
                                </div>
                              )}
                            </div>
                          </div>

                          {habitDays.map(d => {
                            const done = isCompleted(habit, d)
                            const isToday = isSameDay(d, today)
                            return (
                              <button
                                key={d.toDateString()}
                                type="button"
                                onClick={() => isToday && toggleHabit(habit, d)}
                                aria-label={
                                  isToday
                                    ? `${done ? 'Uncheck' : 'Check'} ${habit.title} for today`
                                    : `${habit.title} on ${d.toLocaleDateString()} — view only`
                                }
                                aria-pressed={done}
                                className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-all ${
                                  isToday
                                    ? 'cursor-pointer active:scale-90 ring-2 ring-offset-2 ring-offset-bg-card ring-accent/30 hover:ring-accent/60'
                                    : 'cursor-default'
                                } ${
                                  done
                                    ? 'text-white shadow-sm'
                                    : isToday
                                      ? 'bg-surface border-2 border-dashed border-accent/50'
                                      : 'bg-bg-elevated border-2 border-border'
                                }`}
                                style={done ? { backgroundColor: habit.color } : {}}
                              >
                                {done ? (
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 12 12" fill="none" aria-hidden>
                                    <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                  </svg>
                                ) : (
                                  <span className={`rounded-full ${isToday ? 'w-2 h-2 bg-accent' : 'w-2 h-2 bg-text-muted'}`} />
                                )}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {habits.length > 0 && !loading && (
        <div className="card">
          <h3 className="font-semibold mb-1">Habit Analytics</h3>
          <p className="text-text-muted text-sm mb-4">Today&apos;s progress and 7-day performance</p>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-3">Today</p>
              {todayPieData.length === 0 ? (
                <p className="text-text-dim text-sm text-center py-8">Add habits to see analytics</p>
              ) : (
                <div className="flex flex-col items-center gap-4">
                  <div className="relative w-full h-[180px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={todayPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={80}
                          dataKey="value"
                          paddingAngle={3}
                        >
                          {todayPieData.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          content={
                            <ChartTooltip
                              valueFormatter={(v) =>
                                `${v} habit${v === 1 ? '' : 's'}`
                              }
                            />
                          }
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-2xl font-bold text-success">
                        {habits.length > 0 ? Math.round((todayCount / habits.length) * 100) : 0}%
                      </span>
                      <span className="text-[10px] text-text-muted uppercase tracking-wide">today</span>
                    </div>
                  </div>
                  <div className="w-full space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="w-2.5 h-2.5 rounded-full bg-success flex-shrink-0 ring-1 ring-white/10" />
                      <span className="flex-1 text-text">Completed</span>
                      <span className="font-semibold text-success">{todayCount}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0 ring-1 ring-white/10"
                        style={{ backgroundColor: REMAINING_SLICE_COLOR }}
                      />
                      <span className="flex-1 text-text">Remaining</span>
                      <span className="font-semibold text-text">{remainingToday}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-3">Last 7 Days</p>
              {habitPieData.length === 0 ? (
                <p className="text-text-dim text-sm text-center py-8">Complete habits to see breakdown</p>
              ) : (
                <div className="flex flex-col items-center gap-4">
                  <div className="relative w-full h-[180px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={habitPieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={80}
                          dataKey="value"
                          paddingAngle={3}
                        >
                          {habitPieData.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          content={
                            <ChartTooltip
                              valueFormatter={(v, _name, payload) =>
                                `${v}/7 days (${payload?.pct ?? 0}%)`
                              }
                            />
                          }
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-2xl font-bold text-accent">
                        {habits.length > 0
                          ? Math.round(
                              habits.reduce((sum, h) => {
                                const days = habitDays.filter(d => isCompleted(h, d)).length
                                return sum + days
                              }, 0) / (habits.length * 7) * 100
                            )
                          : 0}%
                      </span>
                      <span className="text-[10px] text-text-muted uppercase tracking-wide">7-day avg</span>
                    </div>
                  </div>
                  <div className="w-full space-y-2 max-h-40 overflow-y-auto pr-1">
                    {habits.map(habit => {
                      const completedDays = habitDays.filter(d => isCompleted(habit, d)).length
                      const pct = Math.round((completedDays / 7) * 100)
                      return (
                        <div key={habit.id} className="flex items-center gap-2 text-sm py-0.5">
                          <span className="flex-shrink-0 text-base">{habit.icon}</span>
                          <span className="flex-1 text-text break-words" title={habit.title}>{habit.title}</span>
                          <span className="font-semibold flex-shrink-0" style={{ color: habit.color }}>{pct}%</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {habits.length === 0 && !loading && (
        <div className="card text-center py-12">
          <p className="text-4xl mb-2">🎯</p>
          <p className="font-semibold">No habits yet</p>
          <p className="text-text-muted text-sm mt-1">Build consistent routines one day at a time</p>
          <button onClick={() => setShowForm(true)} className="btn-primary mt-4 inline-flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create your first habit
          </button>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setShowForm(false)}>
          <div className="w-full max-w-md card animate-slide-up" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold text-lg mb-4">New Habit</h2>
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="label">Habit name</label>
                <input className="input" placeholder="e.g. Morning run" value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
              </div>

              <div>
                <label className="label">Icon</label>
                <div className="flex flex-wrap gap-2">
                  {HABIT_ICONS.map(icon => (
                    <button key={icon} type="button"
                      onClick={() => setForm(f => ({ ...f, icon }))}
                      className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all ${
                        form.icon === icon ? 'bg-accent/20 ring-2 ring-accent' : 'bg-surface hover:bg-border'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label">Color</label>
                <div className="flex gap-2">
                  {HABIT_COLORS.map(color => (
                    <button key={color} type="button"
                      onClick={() => setForm(f => ({ ...f, color }))}
                      className={`w-7 h-7 rounded-full transition-all active:scale-90 ${
                        form.color === color ? 'ring-2 ring-white ring-offset-2 ring-offset-bg-card' : ''
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button type="button" onClick={() => setShowForm(false)} className="btn-ghost flex-1">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1">
                  {submitting ? 'Creating...' : 'Create Habit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
