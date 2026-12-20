import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Fredoka, Nunito } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import { FocusVideoProvider } from '@/components/video/focus-video-provider'
import { VoiceAssistant } from '@/components/voice/voice-assistant'
import { VoiceProvider } from '@/components/voice/voice-provider'
import './globals.css'

const nunito = Nunito({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-nunito',
  display: 'swap',
})

const fredoka = Fredoka({
  subsets: ['latin'],
  variable: '--font-fredoka',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'HalolQadam — Halollikni o‘yin orqali o‘rgatamiz',
    template: '%s · HalolQadam',
  },
  description:
    'HalolQadam — 3 yoshdan 7 yoshgacha bolalar uchun interaktiv, korrupsiyaning oldini oluvchi ta’lim platformasi. Halollik, adolat va rostgo‘ylikni o‘yin orqali o‘rgatamiz.',
  generator: 'v0.app',
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#6D4AFF',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="uz" data-scroll-behavior="smooth" className={`${nunito.variable} ${fredoka.variable} bg-background`}>
      <body className="antialiased">
        <VoiceProvider>
          <FocusVideoProvider>
            {children}
            <VoiceAssistant />
          </FocusVideoProvider>
        </VoiceProvider>
        <Toaster position="top-center" richColors />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
