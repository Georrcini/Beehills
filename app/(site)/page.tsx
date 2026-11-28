import { GiftSet } from "@/components/home/gift-set"
import { HiveToHome } from "@/components/home/hive-to-home"
import { HomeFaq } from "@/components/home/home-faq"
import { HomeHero } from "@/components/home/home-hero"
import { HomeIntro } from "@/components/home/home-intro"
import { InstagramSection } from "@/components/home/instagram-section"
import { LightPanel } from "@/components/home/light-panel"
import { RealStories } from "@/components/home/real-stories"
import { SignatureCandles } from "@/components/home/signature-candles"
import { WhyBeeswax } from "@/components/home/why-beeswax"
import { TestimonialCarousel } from "@/components/sections/testimonial-carousel"
import { TrustBand } from "@/components/sections/trust-band"
import { homeContent } from "@/lib/content/home"

/* Homepage — section order follows the homepage PDF exactly. */
export default function HomePage() {
  const { testimonial } = homeContent

  return (
    <div className="pb-[120px]">
      <HomeHero />
      <HomeIntro />
      <SignatureCandles />
      <LightPanel />
      <div className="container-site pt-10">
        <TrustBand items={homeContent.trustBand} />
      </div>
      <HiveToHome />
      <WhyBeeswax />
      <section className="container-site pt-[120px]" aria-label="Customer words">
        <TestimonialCarousel
          quoteLines={testimonial.quoteLines}
          attribution={testimonial.attribution}
          avatars={testimonial.avatars}
        />
      </section>
      <GiftSet />
      <RealStories />
      <HomeFaq />
      <InstagramSection />
    </div>
  )
}
