'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Menu, PlayCircle, X } from 'lucide-react'
import { Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'

const NAV = [
  { href: '#nega-halolqadam', label: 'Nega HalolQadam' },
  { href: '#qanday-ishlaydi', label: 'Qanday ishlaydi' },
  { href: '#epizodlar', label: 'Epizodlar' },
  { href: '#hamkorlar', label: 'Hamkorlar' },
  { href: '/ochiq-hisobot', label: 'Ochiq hisobot' },
]

export function SiteHeader() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Asosiy navigatsiya">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3.5 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Button
            variant="ghost"
            className="h-10 rounded-full px-4 font-semibold text-foreground"
            render={<Link href="/demo" />}
          >
            <PlayCircle className="size-4 text-primary" aria-hidden="true" />
            Taqdimot
          </Button>
          <Button variant="outline" className="h-10 rounded-full px-4 font-semibold" render={<Link href="/auth" />}>
            Kirish
          </Button>
          <Button className="h-10 rounded-full px-5 font-semibold" render={<Link href="/auth?mode=register" />}>
            Boshlash
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground md:hidden"
          aria-label={open ? 'Menyuni yopish' : 'Menyuni ochish'}
          aria-expanded={open}
          aria-controls="hq-mobile-menu"
          data-voice-menu-toggle
          data-voice={open ? 'menyuni yopish' : 'menyuni ochish'}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div id="hq-mobile-menu" className="border-t border-border bg-background px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobil navigatsiya">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-2xl px-4 py-3 text-base font-semibold text-foreground hover:bg-secondary"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-11 rounded-full font-semibold" render={<Link href="/demo" />}>
              Taqdimot
            </Button>
            <Button className="h-11 rounded-full font-semibold" render={<Link href="/auth" />}>
              Kirish
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}
