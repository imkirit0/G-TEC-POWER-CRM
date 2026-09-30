import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono, Saira_Condensed } from 'next/font/google'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' })
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' })
const saira = Saira_Condensed({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-saira', display: 'swap' })

export const metadata: Metadata = { title: { default: 'G-TEC POWER CRM', template: '%s · G-TEC POWER CRM' }, manifest: '/manifest.webmanifest', icons: { icon: '/icon.png', apple: '/icon.png' } }
export const viewport: Viewport = { themeColor: '#01315f', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${mono.variable} ${saira.variable}`}>
      <body className="min-h-dvh font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:shadow-menu">Skip to content</a>
        {children}
      </body>
    </html>
  )
}
