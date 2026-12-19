import { Cloud, Heart, Leaf, Rocket, Star, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'

const AVATAR_MAP = {
  star: { icon: Star, className: 'bg-sun/50 text-sun-foreground' },
  sun: { icon: Sun, className: 'bg-sun/40 text-sun-foreground' },
  leaf: { icon: Leaf, className: 'bg-mint/40 text-mint-foreground' },
  cloud: { icon: Cloud, className: 'bg-sky/40 text-sky-foreground' },
  heart: { icon: Heart, className: 'bg-coral/25 text-coral-foreground' },
  rocket: { icon: Rocket, className: 'bg-lilac text-primary' },
} as const

export function KidAvatar({
  avatarId,
  size = 'md',
  className,
}: {
  avatarId: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const avatar = AVATAR_MAP[avatarId as keyof typeof AVATAR_MAP] ?? AVATAR_MAP.star
  const Icon = avatar.icon
  const sizeClass = size === 'sm' ? 'size-9' : size === 'lg' ? 'size-16' : 'size-12'
  const iconClass = size === 'sm' ? 'size-4' : size === 'lg' ? 'size-8' : 'size-6'

  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full', sizeClass, avatar.className, className)}
      aria-hidden="true"
    >
      <Icon className={iconClass} />
    </span>
  )
}
