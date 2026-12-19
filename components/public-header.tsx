import Link from 'next/link'
import { Logo } from '@/components/logo'

const LINKS = [
  { href: '/', label: 'Bosh sahifa' },
  { href: '/ochiq-hisobot', label: 'Ochiq hisobot' },
  { href: '/hamkorlar', label: 'Hamkorlik' },
  { href: '/demo', label: 'Taqdimot' },
]

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1 text-sm font-semibold" aria-label="Asosiy navigatsiya">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hidden rounded-full px-3.5 py-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:inline-flex"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/auth"
            className="rounded-full bg-primary px-4 py-2 text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Kirish
          </Link>
        </nav>
      </div>
    </header>
  )
}
