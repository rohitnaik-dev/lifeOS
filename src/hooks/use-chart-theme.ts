'use client'

import { useTheme } from 'next-themes'
import { useMemo } from 'react'

export function useChartTheme() {
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme !== 'light'

  return useMemo(
    () => ({
      tooltipStyle: {
        backgroundColor: isDark ? '#16161f' : '#ffffff',
        border: isDark ? '1px solid #3d3d55' : '1px solid #d4d4de',
        borderRadius: '12px',
        color: isDark ? '#e8e8f0' : '#12121a',
        fontFamily: 'Ranade, system-ui, sans-serif',
        fontSize: '12px',
      },
      tickFill: isDark ? '#8888aa' : '#7a7a8c',
      gridStroke: isDark ? '#2a2a3a' : '#d4d4de',
      itemColor: isDark ? '#e8e8f0' : '#12121a',
      labelColor: isDark ? '#9d9db8' : '#5a5a6e',
    }),
    [isDark]
  )
}
