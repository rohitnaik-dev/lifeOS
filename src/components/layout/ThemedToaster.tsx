'use client'

import { useTheme } from 'next-themes'
import { Toaster } from 'react-hot-toast'
import { useEffect, useState } from 'react'

export function ThemedToaster() {
  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  const isDark = !mounted || resolvedTheme === 'dark'

  return (
    <Toaster
      position="bottom-center"
      containerStyle={{ zIndex: 99999 }}
      toastOptions={{
        style: {
          background: isDark ? '#111118' : '#ffffff',
          color: isDark ? '#e8e8f0' : '#12121a',
          border: isDark ? '1px solid #2a2a3a' : '1px solid #d4d4de',
          borderRadius: '12px',
          fontFamily: 'Ranade, system-ui, sans-serif',
        },
        success: {
          iconTheme: {
            primary: '#34d399',
            secondary: isDark ? '#111118' : '#ffffff',
          },
        },
        error: {
          iconTheme: {
            primary: '#f87171',
            secondary: isDark ? '#111118' : '#ffffff',
          },
        },
      }}
    />
  )
}
