import { AudienceSection } from '@/components/landing/audience-section'
import { CtaBand } from '@/components/landing/cta-band'
import { EpisodesShowcase } from '@/components/landing/episodes-showcase'
import { Hero } from '@/components/landing/hero'
import { HowItWorks } from '@/components/landing/how-it-works'
import { PartnersBlock } from '@/components/landing/partners-block'
import { StatsStrip } from '@/components/landing/stats-strip'
import { WhySection } from '@/components/landing/why-section'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getPublicStats, listEpisodes } from '@/lib/queries'

export const dynamic = 'force-dynamic'

export default function HomePage() {
  const stats = getPublicStats()
  const episodes = listEpisodes(true)

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <Hero />
        <StatsStrip stats={stats} />
        <WhySection />
        <HowItWorks />
        <EpisodesShowcase episodes={episodes} />
        <AudienceSection />
        <PartnersBlock />
        <CtaBand />
      </main>
      <SiteFooter />
    </div>
  )
}
