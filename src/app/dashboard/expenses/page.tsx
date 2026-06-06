'use client'
// src/app/dashboard/expenses/page.tsx
import { useEffect, useState } from 'react'
import { Plus, Trash2, ArrowUpRight, ArrowDownLeft } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  EXPENSE_CATEGORIES,
  EXPENSE_TYPES,
  CREDIT_GIVEN_META,
  CREDIT_RECEIVED_META,
  formatCurrency,
  formatDate,
} from '@/lib/utils'
import { BUDGET_TOTAL } from '@/lib/life-metrics'
import { BudgetBar } from '@/components/ui/BudgetBar'

interface Expense {
  id: string
  title: string
  amount: number
  category: string
  type?: string
  personName?: string | null
  date: string
  note?: string | null
}

type FormMode = 'expense' | 'credit_given' | 'credit_received'

const emptyExpenseForm = {
  title: '',
  amount: '',
  category: 'food',
  date: new Date().toISOString().split('T')[0],
  note: '',
}

const emptyCreditForm = {
  personName: '',
  amount: '',
  date: new Date().toISOString().split('T')[0],
  note: '',
}

function getExpenseType(e: Expense) {
  return e.type ?? EXPENSE_TYPES.expense
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [formMode, setFormMode] = useState<FormMode | null>(null)
  const [expenseForm, setExpenseForm] = useState(emptyExpenseForm)
  const [creditForm, setCreditForm] = useState(emptyCreditForm)
  const [submitting, setSubmitting] = useState(false)
  const [budgets, setBudgets] = useState<any[]>([])
  const [showBudgetForm, setShowBudgetForm] = useState(false)
  const [budgetForm, setBudgetForm] = useState({ category: BUDGET_TOTAL, amount: '' })

  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())

  const load = async () => {
    setLoading(true)
    const [expRes, budRes] = await Promise.all([
      fetch(`/api/expenses?month=${month}&year=${year}`),
      fetch(`/api/budgets?month=${month}&year=${year}`),
    ])
    const [data, budData] = await Promise.all([expRes.json(), budRes.json()])
    setExpenses(Array.isArray(data) ? data : [])
    setBudgets(Array.isArray(budData) ? budData : [])
    setLoading(false)
  }

  useEffect(() => { load() }, [month, year])

  const regularExpenses = expenses.filter(e => getExpenseType(e) === EXPENSE_TYPES.expense)
  const creditGiven = expenses.filter(e => getExpenseType(e) === EXPENSE_TYPES.creditGiven)
  const creditReceived = expenses.filter(e => getExpenseType(e) === EXPENSE_TYPES.creditReceived)

  const totalRegular = regularExpenses.reduce((s, e) => s + e.amount, 0)
  const totalCreditGiven = creditGiven.reduce((s, e) => s + e.amount, 0)
  const totalCreditReceived = creditReceived.reduce((s, e) => s + e.amount, 0)
  const netOutflow = totalRegular + totalCreditGiven - totalCreditReceived

  const byCategory = EXPENSE_CATEGORIES.map(cat => ({
    ...cat,
    total: regularExpenses.filter(e => e.category === cat.value).reduce((s, e) => s + e.amount, 0),
  })).filter(c => c.total > 0).sort((a, b) => b.total - a.total)

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

  const closeForm = () => {
    setFormMode(null)
    setExpenseForm(emptyExpenseForm)
    setCreditForm(emptyCreditForm)
  }

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...expenseForm,
        amount: parseFloat(expenseForm.amount),
        type: EXPENSE_TYPES.expense,
      }),
    })
    setSubmitting(false)
    if (res.ok) {
      toast.success('Expense added')
      closeForm()
      load()
    } else {
      toast.error('Failed to add expense')
    }
  }

  const handleAddCredit = async (e: React.FormEvent, type: 'credit_given' | 'credit_received') => {
    e.preventDefault()
    if (!creditForm.personName.trim()) {
      toast.error('Enter a name')
      return
    }
    setSubmitting(true)
    const person = creditForm.personName.trim()
    const title =
      type === EXPENSE_TYPES.creditGiven
        ? `Given to ${person}`
        : `Received from ${person}`

    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        amount: parseFloat(creditForm.amount),
        type,
        personName: person,
        date: creditForm.date,
        note: creditForm.note || undefined,
      }),
    })
    setSubmitting(false)
    if (res.ok) {
      toast.success(type === EXPENSE_TYPES.creditGiven ? 'Credit given recorded' : 'Payment received recorded')
      closeForm()
      load()
    } else {
      toast.error('Failed to save')
    }
  }

  const handleDelete = async (id: string) => {
    await fetch(`/api/expenses?id=${id}`, { method: 'DELETE' })
    toast.success('Deleted')
    setExpenses(prev => prev.filter(e => e.id !== id))
  }

  const handleSetBudget = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const res = await fetch('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: budgetForm.category,
        amount: parseFloat(budgetForm.amount),
        month,
        year,
      }),
    })
    setSubmitting(false)
    if (res.ok) {
      toast.success('Budget saved')
      setShowBudgetForm(false)
      setBudgetForm({ category: BUDGET_TOTAL, amount: '' })
      load()
    } else toast.error('Failed to save budget')
  }

  const renderExpenseRow = (expense: Expense) => {
    const cat = EXPENSE_CATEGORIES.find(c => c.value === expense.category)
    return (
      <div key={expense.id} className="list-row">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
          style={{ backgroundColor: (cat?.color || '#6b7280') + '20' }}
        >
          {cat?.icon || '💰'}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm break-words" title={expense.title}>{expense.title}</p>
          <p className="text-xs text-text-muted">{formatDate(expense.date)} · {cat?.label}</p>
          {expense.note && (
            <p className="text-xs text-text-muted mt-0.5 break-words" title={expense.note}>{expense.note}</p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="font-bold text-sm whitespace-nowrap" style={{ color: cat?.color }}>
            {formatCurrency(expense.amount)}
          </span>
          <button
            type="button"
            onClick={() => handleDelete(expense.id)}
            className="btn-icon"
            aria-label={`Delete expense: ${expense.title}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    )
  }

  const renderCreditRow = (
    expense: Expense,
    meta: typeof CREDIT_GIVEN_META,
    prefix: string
  ) => (
    <div key={expense.id} className="list-row">
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
        style={{ backgroundColor: meta.color + '20' }}
      >
        {meta.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm break-words">
          {prefix} <span className="text-text">{expense.personName || expense.title}</span>
        </p>
        <p className="text-xs text-text-muted">{formatDate(expense.date)}</p>
        {expense.note && (
          <p className="text-xs text-text-muted mt-0.5 break-words" title={expense.note}>{expense.note}</p>
        )}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <span className="font-bold text-sm whitespace-nowrap" style={{ color: meta.color }}>
          {formatCurrency(expense.amount)}
        </span>
        <button
          type="button"
          onClick={() => handleDelete(expense.id)}
          className="btn-icon"
          aria-label={`Delete: ${expense.title}`}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Expenses</h1>
          <p className="text-text-muted text-sm mt-0.5">Track spending, credit given & received</p>
        </div>
        <button onClick={() => setFormMode('expense')} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add
        </button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
        {months.map((m, i) => (
          <button
            key={m}
            onClick={() => setMonth(i + 1)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
              month === i + 1 ? 'bg-accent text-white' : 'bg-surface text-text-muted hover:bg-border hover:text-text'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Summary */}
      <div className="card space-y-4">
        <div>
          <p className="text-text-muted text-sm">Net outflow this month</p>
          <p className="text-3xl font-bold text-warning mt-0.5">{formatCurrency(netOutflow)}</p>
          <p className="text-xs text-text-muted mt-1">
            {months[month - 1]} {year} · expenses + credit given − credit received
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-surface/60 border border-border p-3">
            <p className="text-[10px] uppercase tracking-wide text-text-muted">Spent</p>
            <p className="text-base font-bold text-warning mt-0.5">{formatCurrency(totalRegular)}</p>
          </div>
          <div className="rounded-xl bg-surface/60 border border-border p-3">
            <p className="text-[10px] uppercase tracking-wide text-text-muted flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3" /> Given
            </p>
            <p className="text-base font-bold mt-0.5" style={{ color: CREDIT_GIVEN_META.color }}>
              {formatCurrency(totalCreditGiven)}
            </p>
          </div>
          <div className="rounded-xl bg-surface/60 border border-border p-3">
            <p className="text-[10px] uppercase tracking-wide text-text-muted flex items-center gap-1">
              <ArrowDownLeft className="w-3 h-3" /> Received
            </p>
            <p className="text-base font-bold mt-0.5" style={{ color: CREDIT_RECEIVED_META.color }}>
              {formatCurrency(totalCreditReceived)}
            </p>
          </div>
        </div>

        {byCategory.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-border">
            <p className="text-xs font-medium text-text-muted uppercase tracking-wide">By category</p>
            {byCategory.map(cat => (
              <div key={cat.value} className="flex items-center gap-3">
                <span className="text-base">{cat.icon}</span>
                <div className="flex-1">
                  <div className="flex justify-between text-xs mb-0.5">
                    <span className="text-text-muted">{cat.label}</span>
                    <span className="font-medium">{formatCurrency(cat.total)}</span>
                  </div>
                  <div className="h-1.5 bg-surface rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${totalRegular > 0 ? (cat.total / totalRegular) * 100 : 0}%`,
                        backgroundColor: cat.color,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Budgets */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Budgets</h2>
            <p className="text-xs text-text-muted mt-0.5">Track limits — alerts at 80% & 100%</p>
          </div>
          <button
            type="button"
            onClick={() => setShowBudgetForm(true)}
            className="text-sm text-accent font-medium hover:text-accent-light"
          >
            + Set budget
          </button>
        </div>
        {budgets.length === 0 ? (
          <p className="text-sm text-text-dim text-center py-3">
            No budgets for {months[month - 1]}. Set a total or per-category limit.
          </p>
        ) : (
          <div className="space-y-4">
            {budgets.map(b => (
              <BudgetBar
                key={b.id}
                label={b.label}
                icon={b.icon}
                spent={b.spent}
                limit={b.amount}
                status={b.status}
              />
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Regular expenses */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-sm uppercase tracking-wide text-text-muted">Expenses</h2>
              <button
                type="button"
                onClick={() => setFormMode('expense')}
                className="text-xs text-accent hover:text-accent-light font-medium"
              >
                + Add expense
              </button>
            </div>
            {regularExpenses.length === 0 ? (
              <div className="card text-center py-8">
                <p className="text-3xl mb-2">💸</p>
                <p className="font-semibold text-sm">No expenses this month</p>
              </div>
            ) : (
              <div className="space-y-2">{regularExpenses.map(renderExpenseRow)}</div>
            )}
          </section>

          {/* Credit given */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lg">{CREDIT_GIVEN_META.icon}</span>
                <div>
                  <h2 className="font-semibold text-sm">Money given on credit</h2>
                  <p className="text-xs text-text-muted">Lent to someone — adds to net outflow</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFormMode('credit_given')}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border border-border hover:bg-surface transition-colors"
                style={{ color: CREDIT_GIVEN_META.color }}
              >
                + Record
              </button>
            </div>
            {creditGiven.length === 0 ? (
              <div className="card text-center py-6">
                <p className="text-sm text-text-muted">No credit given this month</p>
              </div>
            ) : (
              <div className="space-y-2">
                {creditGiven.map(e => renderCreditRow(e, CREDIT_GIVEN_META, 'To'))}
              </div>
            )}
          </section>

          {/* Credit received */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lg">{CREDIT_RECEIVED_META.icon}</span>
                <div>
                  <h2 className="font-semibold text-sm">Money received</h2>
                  <p className="text-xs text-text-muted">Paid back by someone — reduces net outflow</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFormMode('credit_received')}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border border-border hover:bg-surface transition-colors"
                style={{ color: CREDIT_RECEIVED_META.color }}
              >
                + Record
              </button>
            </div>
            {creditReceived.length === 0 ? (
              <div className="card text-center py-6">
                <p className="text-sm text-text-muted">No payments received this month</p>
              </div>
            ) : (
              <div className="space-y-2">
                {creditReceived.map(e => renderCreditRow(e, CREDIT_RECEIVED_META, 'From'))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Expense modal */}
      {formMode === 'expense' && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={closeForm}>
          <div className="w-full max-w-md card animate-slide-up" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold text-lg mb-4">Add Expense</h2>
            <form onSubmit={handleAddExpense} className="space-y-3">
              <div>
                <label className="label">Title</label>
                <input className="input" placeholder="e.g. Lunch at Cafe" value={expenseForm.title}
                  onChange={e => setExpenseForm(f => ({ ...f, title: e.target.value }))} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Amount (₹)</label>
                  <input className="input" type="number" placeholder="0" value={expenseForm.amount}
                    onChange={e => setExpenseForm(f => ({ ...f, amount: e.target.value }))} required min="0" step="0.01" />
                </div>
                <div>
                  <label className="label">Date</label>
                  <input className="input" type="date" value={expenseForm.date}
                    onChange={e => setExpenseForm(f => ({ ...f, date: e.target.value }))} required />
                </div>
              </div>
              <div>
                <label className="label">Category</label>
                <div className="grid grid-cols-4 gap-2">
                  {EXPENSE_CATEGORIES.map(cat => (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setExpenseForm(f => ({ ...f, category: cat.value }))}
                      className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                        expenseForm.category === cat.value ? 'border-accent bg-accent/10 text-accent' : 'border-border bg-surface text-text-muted hover:border-accent/30 hover:text-text'
                      }`}
                    >
                      <span>{cat.icon}</span>
                      <span className="text-center leading-tight">{cat.label.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">Note (optional)</label>
                <input className="input" placeholder="Any notes..." value={expenseForm.note}
                  onChange={e => setExpenseForm(f => ({ ...f, note: e.target.value }))} />
              </div>
              <div className="flex gap-2 pt-1">
                <button type="button" onClick={closeForm} className="btn-ghost flex-1">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1">
                  {submitting ? 'Adding...' : 'Add Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Credit modal */}
      {(formMode === 'credit_given' || formMode === 'credit_received') && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={closeForm}>
          <div className="w-full max-w-md card animate-slide-up" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold text-lg mb-1">
              {formMode === 'credit_given' ? 'Credit given' : 'Money received'}
            </h2>
            <p className="text-sm text-text-muted mb-4">
              {formMode === 'credit_given'
                ? 'Record money you lent to someone'
                : 'Record money someone paid you back'}
            </p>
            <form
              onSubmit={e => handleAddCredit(e, formMode)}
              className="space-y-3"
            >
              <div>
                <label className="label">Person&apos;s name</label>
                <input
                  className="input"
                  placeholder="e.g. Rahul"
                  value={creditForm.personName}
                  onChange={e => setCreditForm(f => ({ ...f, personName: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Amount (₹)</label>
                  <input
                    className="input"
                    type="number"
                    placeholder="0"
                    value={creditForm.amount}
                    onChange={e => setCreditForm(f => ({ ...f, amount: e.target.value }))}
                    required
                    min="0"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="label">Date</label>
                  <input
                    className="input"
                    type="date"
                    value={creditForm.date}
                    onChange={e => setCreditForm(f => ({ ...f, date: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="label">Note (optional)</label>
                <input
                  className="input"
                  placeholder="Reason or reminder..."
                  value={creditForm.note}
                  onChange={e => setCreditForm(f => ({ ...f, note: e.target.value }))}
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button type="button" onClick={closeForm} className="btn-ghost flex-1">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1">
                  {submitting ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Budget modal */}
      {showBudgetForm && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setShowBudgetForm(false)}>
          <div className="w-full max-w-md card animate-slide-up" onClick={e => e.stopPropagation()}>
            <h2 className="font-bold text-lg mb-4">Set monthly budget</h2>
            <form onSubmit={handleSetBudget} className="space-y-4">
              <div>
                <label className="label">Category</label>
                <select
                  className="input"
                  value={budgetForm.category}
                  onChange={e => setBudgetForm(f => ({ ...f, category: e.target.value }))}
                >
                  <option value={BUDGET_TOTAL}>💰 Total spending (all categories)</option>
                  {EXPENSE_CATEGORIES.map(c => (
                    <option key={c.value} value={c.value}>{c.icon} {c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Monthly limit (₹)</label>
                <input
                  type="number"
                  className="input"
                  placeholder="e.g. 15000"
                  min="1"
                  value={budgetForm.amount}
                  onChange={e => setBudgetForm(f => ({ ...f, amount: e.target.value }))}
                  required
                />
              </div>
              <p className="text-xs text-text-dim">
                Applies to {months[month - 1]} {year}. You&apos;ll get warnings at 80% and when exceeded.
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowBudgetForm(false)} className="btn-ghost flex-1">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1">
                  {submitting ? 'Saving…' : 'Save budget'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
