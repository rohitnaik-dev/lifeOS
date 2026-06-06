'use client'
// src/app/dashboard/todos/page.tsx
import { useEffect, useState } from 'react'
import { Plus, Trash2, Check, Calendar } from 'lucide-react'
import toast from 'react-hot-toast'
import { TODO_PRIORITIES, formatDate } from '@/lib/utils'

interface Todo { id: string; title: string; description?: string; completed: boolean; priority: string; dueDate?: string; category?: string }

export default function TodosPage() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [filter, setFilter] = useState<'all' | 'pending' | 'done'>('all')
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', dueDate: '', category: '' })
  const [submitting, setSubmitting] = useState(false)

  const load = async () => {
    setLoading(true)
    const res = await fetch('/api/todos')
    const data = await res.json()
    setTodos(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const res = await fetch('/api/todos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, dueDate: form.dueDate || null }),
    })
    setSubmitting(false)
    if (res.ok) {
      toast.success('Task added')
      setShowForm(false)
      setForm({ title: '', description: '', priority: 'medium', dueDate: '', category: '' })
      load()
    } else {
      toast.error('Failed to add task')
    }
  }

  const toggleComplete = async (todo: Todo) => {
    const updated = { ...todo, completed: !todo.completed }
    setTodos(prev => prev.map(t => t.id === todo.id ? updated : t))
    await fetch('/api/todos', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: todo.id, completed: !todo.completed }),
    })
  }

  const handleDelete = async (id: string) => {
    await fetch(`/api/todos?id=${id}`, { method: 'DELETE' })
    toast.success('Task deleted')
    setTodos(prev => prev.filter(t => t.id !== id))
  }

  const filtered = todos.filter(t => {
    if (filter === 'pending') return !t.completed
    if (filter === 'done') return t.completed
    return true
  })

  const pending = todos.filter(t => !t.completed).length
  const done = todos.filter(t => t.completed).length
  const progress = todos.length > 0 ? Math.round((done / todos.length) * 100) : 0

  const priorityConfig: Record<string, { color: string; bg: string; label: string }> = {
    high: { color: 'text-danger', bg: 'bg-danger/10', label: 'High' },
    medium: { color: 'text-warning', bg: 'bg-warning/10', label: 'Medium' },
    low: { color: 'text-success', bg: 'bg-success/10', label: 'Low' },
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">To-Dos</h1>
          <p className="text-text-muted text-sm">{pending} pending · {done} done</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add
        </button>
      </div>

      {/* Progress bar */}
      {todos.length > 0 && (
        <div className="card">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-text-muted">Progress</span>
            <span className="font-bold text-accent">{progress}%</span>
          </div>
          <div className="h-2 bg-surface rounded-full overflow-hidden">
            <div
              className="h-full bg-accent rounded-full transition-all duration-700"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-2">
        {(['all', 'pending', 'done'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`chip capitalize ${filter === f ? 'chip-active' : 'chip-inactive'}`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Todo list */}
      {loading ? (
        <div className="flex justify-center py-10">
          <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-4xl mb-2">✅</p>
          <p className="font-semibold">{filter === 'done' ? 'No completed tasks' : 'All clear!'}</p>
          <p className="text-text-muted text-sm mt-1">
            {filter === 'pending' ? 'No pending tasks — great job!' : 'Add a task to get started'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(todo => {
            const p = priorityConfig[todo.priority] || priorityConfig.medium
            const isOverdue = todo.dueDate && !todo.completed && new Date(todo.dueDate) < new Date()
            return (
              <div
                key={todo.id}
                className={`list-row items-start ${todo.completed ? 'list-row-muted' : ''}`}
              >
                <button
                  onClick={() => toggleComplete(todo)}
                  className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all active:scale-90 ${
                    todo.completed ? 'bg-success border-success' : 'border-border hover:border-accent'
                  }`}
                >
                  {todo.completed && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                </button>

                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-medium break-words ${todo.completed ? 'line-through text-text-muted' : ''}`}
                    title={todo.title}
                  >
                    {todo.title}
                  </p>
                  {todo.description && (
                    <p className="text-xs text-text-muted mt-0.5 break-words" title={todo.description}>
                      {todo.description}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className={`badge ${p.bg} ${p.color}`}>{p.label}</span>
                    {todo.dueDate && (
                      <span className={`flex items-center gap-1 text-xs ${isOverdue ? 'text-danger' : 'text-text-muted'}`}>
                        <Calendar className="w-3 h-3" />
                        {formatDate(todo.dueDate)}
                      </span>
                    )}
                    {todo.category && (
                      <span className="badge bg-surface text-text-muted">{todo.category}</span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(todo.id)}
                  className="btn-icon"
                  aria-label={`Delete task: ${todo.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setShowForm(false)}>
          <div className="w-full max-w-md card animate-slide-up" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold text-lg mb-4">Add Task</h2>
            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label className="label">Task</label>
                <input className="input" placeholder="What needs to be done?" value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
              </div>
              <div>
                <label className="label">Description (optional)</label>
                <input className="input" placeholder="More details..." value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Priority</label>
                  <select className="input" value={form.priority}
                    onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                    {TODO_PRIORITIES.map(p => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Due date</label>
                  <input className="input" type="date" value={form.dueDate}
                    onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="label">Category (optional)</label>
                <input className="input" placeholder="e.g. Work, Personal" value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value }))} />
              </div>
              <div className="flex gap-2 pt-1">
                <button type="button" onClick={() => setShowForm(false)} className="btn-ghost flex-1">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1">
                  {submitting ? 'Adding...' : 'Add Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
