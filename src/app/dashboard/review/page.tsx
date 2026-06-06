'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ChevronLeft, ChevronRight, Sparkles, Save, Target, CheckSquare, Wallet,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { formatCurrency } from '@/lib/utils'
import { getWeekStart, startOfDay } from '@/lib/life-metrics'

interface ReviewData {
  weekStart: string
  weekEnd: string
  note: string
  spending: { net: number; regular: number; creditGiven: number; creditReceived: number }
  topCategories: { label: string; icon: string; color: string; total: number }[]
  habitStats: { id: string; title: string; icon: string; color: string; completed: number; pct: number }[]
  todos: { created: number; completed: number }
}

export default function ReviewPage() {
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()))
  const [data, setData] = useState<ReviewData | null>(null)
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await fetch(`/api/review?weekStart=${weekStart.toISOString()}`)
    if (res.ok) {
      const json = await res.json()
      setData(json)
      setNote(json.note ?? '')
    }
    setLoading(false)
  }, [weekStart])

  useEffect(() => { load() }, [load])

  const shiftWeek = (delta: number) => {
    setWeekStart(prev => {
      const d = new Date(prev)
      d.setDate(d.getDate() + delta * 7)
      return startOfDay(getWeekStart(d))
    })
  }

  const saveNote = async () => {
    setSaving(true)
    const res = await fetch('/api/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note, weekStart: weekStart.toISOString() }),
    })
    setSaving(false)
    if (res.ok) toast.success('Reflection saved')
    else toast.error('Could not save')
  }

  const isCurrentWeek = getWeekStart(new Date()).getTime() === weekStart.getTime()

  const formatWeekRange = () => {
    const end = new Date(weekStart)
    end.setDate(end.getDate() + 6)
    const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }
    return `${weekStart.toLocaleDateString('en-IN', opts)} – ${end.toLocaleDateString('en-IN', { ...opts, year: 'numeric' })}`
  }

  if (loading && !data) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-accent" />
          Weekly Review
        </h1>
        <p className="text-text-muted text-sm mt-1">Look back, learn, and plan ahead</p>
      </div>

      {/* Week picker */}
      <div className="flex items-center justify-between card py-3">
        <button type="button" onClick={() => shiftWeek(-1)} className="btn-icon" aria-label="Previous week">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center">
          <p className="font-semibold text-sm">{formatWeekRange()}</p>
          {isCurrentWeek && (
            <p className="text-[10px] text-accent mt-0.5">This week</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => shiftWeek(1)}
          disabled={isCurrentWeek}
          className="btn-icon disabled:opacity-30"
          aria-label="Next week"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Spending summary */}
      <section className="card space-y-4">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-warning" />
          <h2 className="font-semibold">Money</h2>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-surface/60 border border-border p-3">
            <p className="text-[10px] uppercase text-text-muted">Net outflow</p>
            <p className="text-xl font-bold text-warning mt-0.5">
              {formatCurrency(data?.spending.net ?? 0)}
            </p>
          </div>
          <div className="rounded-xl bg-surface/60 border border-border p-3">
            <p className="text-[10px] uppercase text-text-muted">Regular spend</p>
            <p className="text-xl font-bold mt-0.5">{formatCurrency(data?.spending.regular ?? 0)}</p>
          </div>
        </div>
        {data?.topCategories && data.topCategories.length > 0 && (
          <div>
            <p className="text-xs text-text-muted mb-2">Top categories</p>
            <div className="space-y-2">
              {data.topCategories.map(cat => (
                <div key={cat.label} className="flex items-center gap-2 text-sm">
                  <span>{cat.icon}</span>
                  <span className="flex-1 text-text-muted">{cat.label}</span>
                  <span className="font-semibold" style={{ color: cat.color }}>
                    {formatCurrency(cat.total)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        {(data?.spending.net ?? 0) === 0 && (
          <p className="text-sm text-text-dim text-center py-2">No spending recorded this week</p>
        )}
      </section>

      {/* Habits */}
      <section className="card space-y-3">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-success" />
          <h2 className="font-semibold">Habits</h2>
        </div>
        {!data?.habitStats.length ? (
          <p className="text-sm text-text-dim">
            No habits yet.{' '}
            <Link href="/dashboard/habits" className="text-accent">Create habits</Link>
          </p>
        ) : (
          <div className="space-y-3">
            {data.habitStats.map(h => (
              <div key={h.id}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span>{h.icon} {h.title}</span>
                  <span className="font-semibold text-success">{h.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-surface overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${h.pct}%`, backgroundColor: h.color }}
                  />
                </div>
                <p className="text-[10px] text-text-dim mt-0.5">{h.completed}/7 days</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Todos */}
      <section className="card">
        <div className="flex items-center gap-2 mb-3">
          <CheckSquare className="w-4 h-4 text-info" />
          <h2 className="font-semibold">Tasks</h2>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-surface/60 border border-border p-3 text-center">
            <p className="text-2xl font-bold text-info">{data?.todos.completed ?? 0}</p>
            <p className="text-xs text-text-muted">Completed</p>
          </div>
          <div className="rounded-xl bg-surface/60 border border-border p-3 text-center">
            <p className="text-2xl font-bold">{data?.todos.created ?? 0}</p>
            <p className="text-xs text-text-muted">Created</p>
          </div>
        </div>
        {(data?.todos.completed ?? 0) >= (data?.todos.created ?? 1) && (data?.todos.created ?? 0) > 0 && (
          <p className="text-sm text-success text-center mt-3">You closed more than you opened — nice! 🎉</p>
        )}
      </section>

      {/* Journal */}
      <section className="card space-y-3">
        <h2 className="font-semibold">What went well this week?</h2>
        <p className="text-xs text-text-muted">
          Take a moment to reflect — even one sentence helps you stay motivated.
        </p>
        <textarea
          className="input min-h-[100px] resize-y"
          placeholder="I stayed consistent with my morning routine and kept food spending under control…"
          value={note}
          onChange={e => setNote(e.target.value)}
          maxLength={2000}
        />
        <button
          type="button"
          onClick={saveNote}
          disabled={saving}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving…' : 'Save reflection'}
        </button>
      </section>

      <Link href="/dashboard" className="block text-center text-sm text-accent hover:underline">
        ← Back to Today
      </Link>
    </div>
  )
}
