// src/lib/utils.ts
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

export const EXPENSE_TYPES = {
  expense: 'expense',
  creditGiven: 'credit_given',
  creditReceived: 'credit_received',
} as const

export type ExpenseType = (typeof EXPENSE_TYPES)[keyof typeof EXPENSE_TYPES]

export const CREDIT_GIVEN_META = { label: 'Credit Given', color: '#f97316', icon: '📤' }
export const CREDIT_RECEIVED_META = { label: 'Credit Received', color: '#22c55e', icon: '📥' }

export function calcExpenseTotals(expenses: { amount: number; type?: string | null }[]) {
  let regular = 0
  let creditGiven = 0
  let creditReceived = 0
  for (const e of expenses) {
    const type = e.type ?? EXPENSE_TYPES.expense
    if (type === EXPENSE_TYPES.creditGiven) creditGiven += e.amount
    else if (type === EXPENSE_TYPES.creditReceived) creditReceived += e.amount
    else regular += e.amount
  }
  return {
    regular,
    creditGiven,
    creditReceived,
    net: regular + creditGiven - creditReceived,
  }
}

export const EXPENSE_CATEGORIES = [
  { label: 'Food & Dining', value: 'food', color: '#f97316', icon: '🍔' },
  { label: 'Transport', value: 'transport', color: '#3b82f6', icon: '🚗' },
  { label: 'Shopping', value: 'shopping', color: '#ec4899', icon: '🛍️' },
  { label: 'Entertainment', value: 'entertainment', color: '#a855f7', icon: '🎬' },
  { label: 'Health', value: 'health', color: '#22c55e', icon: '💊' },
  { label: 'Bills', value: 'bills', color: '#ef4444', icon: '📱' },
  { label: 'Education', value: 'education', color: '#f59e0b', icon: '📚' },
  { label: 'Other', value: 'other', color: '#6b7280', icon: '💰' },
]

export const HABIT_ICONS = ['⭐', '💪', '📚', '🧘', '🏃', '💧', '🥗', '😴', '✍️', '🎯', '🎵', '🌿']
export const HABIT_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444',
  '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#3b82f6', '#06b6d4',
]

export const TODO_PRIORITIES = [
  { label: 'Low', value: 'low', color: '#22c55e' },
  { label: 'Medium', value: 'medium', color: '#f59e0b' },
  { label: 'High', value: 'high', color: '#ef4444' },
]
