import Link from 'next/link'
import { Footprints } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Logo({ className, href = '/' }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn('inline-flex items-center gap-2.5', className)} aria-label="HalolQadam bosh sahifa">
      <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[0_6px_0_0_var(--color-primary)]/20">
        <Footprints className="size-5" aria-hidden="true" />
      </span>
      <span className="font-display text-xl font-semibold tracking-tight text-ink">
        Halol<span className="text-primary">Qadam</span>
      </span>
    </Link>
  )
}
