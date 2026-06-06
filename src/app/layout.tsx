// src/app/layout.tsx
import type { Metadata, Viewport } from 'next'
import { Providers } from '@/components/layout/Providers'
import './globals.css'

export const metadata: Metadata = {
  title: 'LifeOS — Your Personal Productivity Hub',
  description: 'Track expenses, habits, todos — all in one beautiful app.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0a0a0f',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body className="font-sans antialiased bg-bg text-text">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
