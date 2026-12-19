import Link from 'next/link'
import { Logo } from '@/components/logo'

const COLUMNS = [
  {
    title: 'Platforma',
    links: [
      { href: '#nega-halolqadam', label: 'Nega HalolQadam' },
      { href: '#qanday-ishlaydi', label: 'Qanday ishlaydi' },
      { href: '#epizodlar', label: 'Epizodlar' },
      { href: '/demo', label: 'Taqdimot rejimi' },
    ],
  },
  {
    title: 'Foydalanuvchilar',
    links: [
      { href: '/auth', label: 'Kirish' },
      { href: '/auth?mode=register', label: 'Ro‘yxatdan o‘tish' },
      { href: '/parent', label: 'Ota-ona paneli' },
      { href: '/teacher', label: 'Tarbiyachi paneli' },
    ],
  },
  {
    title: 'Shaffoflik',
    links: [
      { href: '/ochiq-hisobot', label: 'Ochiq hisobot' },
      { href: '/hamkorlar', label: 'Hamkorlik' },
      { href: '/play', label: 'Bola rejimi' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_2fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Korrupsiyaga qarshi kurash bog‘chadan boshlanadi. HalolQadam 3–7 yoshli bolalarga halollik, adolat va
            rostgo‘ylikni interaktiv o‘yin orqali o‘rgatadi.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-ink">{col.title}</h3>
              <ul className="mt-4 flex flex-col gap-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-muted-foreground transition-colors hover:text-primary">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} HalolQadam. Barcha huquqlar himoyalangan.</p>
          <p>Bolalar ma’lumotlari anonim va xavfsiz saqlanadi.</p>
        </div>
      </div>
    </footer>
  )
}
