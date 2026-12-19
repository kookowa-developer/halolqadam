import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, Check } from 'lucide-react'
import { AuthForm } from '@/components/auth/auth-form'
import { Logo } from '@/components/logo'
import { getCurrentUser } from '@/lib/auth'
import { ROLE_HOME } from '@/lib/types'

export const metadata = { title: 'Kirish' }

const POINTS = [
  'Bog‘cha kodi bilan guruhga biriktirish',
  'Farzand profili, yulduzchalar va grafiklar',
  'Tarbiyachi uchun tayyor dars ssenariysi',
]

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const user = await getCurrentUser()
  if (user) redirect(ROLE_HOME[user.role])

  const { mode } = await searchParams
  const initialMode = mode === 'register' ? 'register' : 'login'

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-lilac p-10 lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="blob-1 absolute -left-20 top-24 size-72 bg-primary/20 blur-3xl" />
          <div className="blob-2 absolute -right-16 bottom-10 size-80 bg-sun/40 blur-3xl" />
        </div>
        <div className="relative">
          <Logo />
        </div>
        <div className="relative">
          <Image
            src="/images/hero-kids.png"
            alt="Tarbiyachi va bolalar planshetda epizod tomosha qilmoqda"
            width={1024}
            height={768}
            className="mx-auto w-full max-w-lg rounded-[2.5rem] mix-blend-multiply"
          />
          <h2 className="mt-6 max-w-md text-balance text-3xl font-semibold text-ink">
            Har bir kichik tanlov — katta kelajak uchun qadam
          </h2>
          <ul className="mt-5 flex flex-col gap-2.5">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2.5 text-[15px] font-semibold text-foreground/80">
                <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-3.5" aria-hidden="true" />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-muted-foreground">© {new Date().getFullYear()} HalolQadam</p>
      </aside>

      <main className="flex min-h-screen flex-col px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between lg:hidden">
          <Logo />
        </div>
        <div className="flex flex-1 items-center justify-center py-8">
          <AuthForm initialMode={initialMode} />
        </div>
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <Link href="/" className="inline-flex items-center gap-1.5 font-semibold hover:text-primary">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Bosh sahifa
          </Link>
          <Link href="/demo" className="font-semibold hover:text-primary">
            Taqdimot rejimi
          </Link>
        </div>
      </main>
    </div>
  )
}
